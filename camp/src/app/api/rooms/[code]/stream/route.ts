import { eq } from "drizzle-orm";
import { db } from "@/db";
import { roomParticipants } from "@/db/schema";
import {
  markParticipantStreamOpen,
  publishRoomEvent,
  scheduleParticipantDisconnect,
  subscribeToRoom,
} from "@/lib/realtime";
import {
  findRoomByCode,
  getRoomSnapshot,
  getViewerAuth,
  toParticipantDTO,
} from "@/lib/room-service";
import type { RoomEventEnvelope } from "@/lib/types";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function formatSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const parsedCode = roomCodeSchema.safeParse(code);
  if (!parsedCode.success) {
    return new Response(JSON.stringify({ error: "Invalid room code." }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  let room: Awaited<ReturnType<typeof findRoomByCode>>;
  let auth: Awaited<ReturnType<typeof getViewerAuth>>;
  try {
    room = await findRoomByCode(parsedCode.data);
    if (!room) {
      return new Response(JSON.stringify({ error: "Room not found." }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }
    auth = await getViewerAuth(room);
  } catch (err) {
    console.error("GET /api/rooms/[code]/stream init failed:", err);
    return new Response(JSON.stringify({ error: "Database unavailable." }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
  const participantId = auth.participant?.id ?? null;

  // Mark participant connected if they just opened/reopened the live stream
  if (auth.participant && !auth.participant.isConnected && room.status === "ACTIVE") {
    const [updated] = await db
      .update(roomParticipants)
      .set({ isConnected: true, lastSeenAt: new Date() })
      .where(eq(roomParticipants.id, auth.participant.id))
      .returning();
    auth.participant = updated;
    await publishRoomEvent(room.code, "participant_updated", {
      participant: toParticipantDTO(updated),
    });
  }

  if (participantId) {
    markParticipantStreamOpen(participantId);
  }

  const encoder = new TextEncoder();
  let closed = false;
  let unsubscribe: (() => void) | null = null;
  let heartbeat: NodeJS.Timeout | null = null;

  const cleanup = () => {
    if (closed) return;
    closed = true;
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = null;
    }
    if (participantId) {
      scheduleParticipantDisconnect(participantId, async () => {
        try {
          await db
            .update(roomParticipants)
            .set({ isConnected: false, lastSeenAt: new Date() })
            .where(eq(roomParticipants.id, participantId));
          await publishRoomEvent(room.code, "participant_left", { participantId });
        } catch {
          // Ignore disconnect DB error
        }
      });
    }
  };

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const safeSend = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };

      // Send retry hint + initial full authoritative snapshot
      safeSend("retry: 2000\n\n");
      try {
        const snapshot = await getRoomSnapshot(room, auth);
        safeSend(formatSse("snapshot", snapshot));
      } catch {
        safeSend(formatSse("error", { message: "Failed to load initial snapshot." }));
      }

      unsubscribe = subscribeToRoom(room.code, async (envelope: RoomEventEnvelope) => {
        if (closed) return;
        if (
          envelope.type === "snapshot" &&
          envelope.data &&
          typeof envelope.data === "object" &&
          "refresh" in envelope.data
        ) {
          const freshRoom = await findRoomByCode(room.code);
          if (freshRoom) {
            const fresh = await getRoomSnapshot(freshRoom, auth);
            safeSend(formatSse("snapshot", fresh));
          }
          return;
        }
        safeSend(formatSse(envelope.type, envelope.data));
      });

      heartbeat = setInterval(() => {
        safeSend(`: ping ${Date.now()}\n\n`);
      }, 15_000);

      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      });
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
