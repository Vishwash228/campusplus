import { EventEmitter } from "node:events";
import crypto from "node:crypto";
import { Client } from "pg";
import { getPool, resolveDirectDatabaseUrl, withExplicitSslMode } from "@/db";
import type { RoomEventEnvelope, RoomEventType } from "./types";

const PG_CHANNEL = "campuspulse_room_events";
const MAX_PG_NOTIFY_BYTES = 7500;

interface RealtimeGlobal {
  emitter: EventEmitter;
  instanceId: string;
  pgListenerStarted: boolean;
  pgClient: Client | null;
  disconnectTimers: Map<string, NodeJS.Timeout>;
  activeConnections: Map<string, number>; // participantId -> open SSE count
  reactionBuckets: Map<string, number[]>; // participantId -> timestamps
}

const g = globalThis as typeof globalThis & {
  __campusPulseRealtime?: RealtimeGlobal;
};

function getState(): RealtimeGlobal {
  if (!g.__campusPulseRealtime) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(1000);
    g.__campusPulseRealtime = {
      emitter,
      instanceId: crypto.randomUUID(),
      pgListenerStarted: false,
      pgClient: null,
      disconnectTimers: new Map(),
      activeConnections: new Map(),
      reactionBuckets: new Map(),
    };
  }
  return g.__campusPulseRealtime;
}

async function ensurePgListener(): Promise<void> {
  const state = getState();
  if (state.pgListenerStarted) return;
  const databaseUrl = resolveDirectDatabaseUrl();
  if (!databaseUrl) return;

  state.pgListenerStarted = true;
  const client = new Client({ connectionString: withExplicitSslMode(databaseUrl) });
  try {
    client.on("error", () => {
      state.pgListenerStarted = false;
      state.pgClient = null;
      client.end().catch(() => {});
    });
    client.on("notification", (msg) => {
      if (msg.channel !== PG_CHANNEL || !msg.payload) return;
      try {
        const parsed = JSON.parse(msg.payload) as {
          origin?: string;
          envelope?: RoomEventEnvelope;
        };
        // Skip duplicate delivery for events originating from this same Node process
        if (parsed.origin === state.instanceId) return;
        if (parsed.envelope?.roomCode) {
          state.emitter.emit(`room:${parsed.envelope.roomCode}`, parsed.envelope);
        }
      } catch {
        // Ignore malformed payloads
      }
    });
    await client.connect();
    await client.query(`LISTEN ${PG_CHANNEL}`);
    state.pgClient = client;
  } catch {
    state.pgListenerStarted = false;
    state.pgClient = null;
    client.end().catch(() => {});
  }
}

export function subscribeToRoom(
  roomCode: string,
  listener: (envelope: RoomEventEnvelope) => void
): () => void {
  const state = getState();
  void ensurePgListener();
  const channel = `room:${roomCode}`;
  state.emitter.on(channel, listener);
  return () => {
    state.emitter.off(channel, listener);
  };
}

export async function publishRoomEvent<T>(
  roomCode: string,
  type: RoomEventType,
  data: T
): Promise<void> {
  const state = getState();
  const envelope: RoomEventEnvelope<T> = {
    type,
    roomCode,
    timestamp: new Date().toISOString(),
    data,
  };

  // Instant in-process delivery
  state.emitter.emit(`room:${roomCode}`, envelope);

  // Cross-process delivery via PostgreSQL NOTIFY (best-effort)
  try {
    const activePool = getPool();
    const wire = JSON.stringify({ origin: state.instanceId, envelope });
    if (Buffer.byteLength(wire, "utf8") <= MAX_PG_NOTIFY_BYTES) {
      await activePool.query("SELECT pg_notify($1, $2)", [PG_CHANNEL, wire]);
    } else {
      // Payload exceeds NOTIFY limit; notify remote workers to refresh snapshot
      const slim = JSON.stringify({
        origin: state.instanceId,
        envelope: {
          type: "snapshot",
          roomCode,
          timestamp: envelope.timestamp,
          data: { refresh: true },
        },
      });
      await activePool.query("SELECT pg_notify($1, $2)", [PG_CHANNEL, slim]);
    }
  } catch {
    // In-process delivery already succeeded; don't fail the HTTP mutation
  }
}

export function markParticipantStreamOpen(participantId: string): void {
  const state = getState();
  const pending = state.disconnectTimers.get(participantId);
  if (pending) {
    clearTimeout(pending);
    state.disconnectTimers.delete(participantId);
  }
  const current = state.activeConnections.get(participantId) ?? 0;
  state.activeConnections.set(participantId, current + 1);
}

export function scheduleParticipantDisconnect(
  participantId: string,
  onDisconnect: () => Promise<void>,
  graceMs = 4000
): void {
  const state = getState();
  const current = Math.max(0, (state.activeConnections.get(participantId) ?? 1) - 1);
  if (current > 0) {
    state.activeConnections.set(participantId, current);
    return;
  }
  state.activeConnections.delete(participantId);

  const existing = state.disconnectTimers.get(participantId);
  if (existing) clearTimeout(existing);

  const timer = setTimeout(() => {
    state.disconnectTimers.delete(participantId);
    if ((state.activeConnections.get(participantId) ?? 0) === 0) {
      void onDisconnect();
    }
  }, graceMs);
  state.disconnectTimers.set(participantId, timer);
}

export function checkReactionRateLimit(
  participantId: string,
  maxEvents = 12,
  windowMs = 4000
): boolean {
  const state = getState();
  const now = Date.now();
  const timestamps = (state.reactionBuckets.get(participantId) ?? []).filter(
    (t) => now - t < windowMs
  );
  if (timestamps.length >= maxEvents) {
    state.reactionBuckets.set(participantId, timestamps);
    return false;
  }
  timestamps.push(now);
  state.reactionBuckets.set(participantId, timestamps);
  return true;
}
