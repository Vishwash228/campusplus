"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ConnectionState,
  ParticipantDTO,
  PollDTO,
  ReactionCounts,
  ReactionItemDTO,
  RoomDTO,
  RoomSnapshotDTO,
} from "@/lib/types";

export interface FloatingReaction {
  key: string;
  emoji: string;
  leftPct: number;
  driftX: number;
  participantName?: string;
}

function recomputeStats(snap: RoomSnapshotDTO): RoomSnapshotDTO {
  const onlineCount = snap.participants.filter((p) => p.isConnected).length;
  const totalVotes = snap.polls.reduce((sum, p) => sum + p.totalVotes, 0);
  const totalReactions = Object.values(snap.reactionCounts).reduce((a, b) => a + b, 0);
  const activePoll = snap.polls.find((p) => p.status === "OPEN") ?? null;
  return {
    ...snap,
    activePoll,
    stats: {
      onlineCount,
      totalParticipants: snap.participants.length,
      totalPolls: snap.polls.length,
      totalVotes,
      totalReactions,
      totalActivity: totalVotes + totalReactions,
    },
  };
}

export function useRoomStream(
  code: string,
  initialSnapshot?: RoomSnapshotDTO | null
) {
  const [snapshot, setSnapshot] = useState<RoomSnapshotDTO | null>(
    initialSnapshot ?? null
  );
  const [connection, setConnection] = useState<ConnectionState>("connecting");
  const [error, setError] = useState<string | null>(null);
  const [floating, setFloating] = useState<FloatingReaction[]>([]);
  const seenReactionIds = useRef<Set<string>>(new Set());

  const spawnFloating = useCallback((emoji: string, id?: string, participantName?: string) => {
    if (id) {
      if (seenReactionIds.current.has(id)) return;
      seenReactionIds.current.add(id);
      if (seenReactionIds.current.size > 200) {
        const first = seenReactionIds.current.values().next().value;
        if (first) seenReactionIds.current.delete(first);
      }
    }
    const key = `${id ?? Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const leftPct = 10 + Math.random() * 80;
    const driftX = Math.round((Math.random() - 0.5) * 60);
    setFloating((prev) => [...prev.slice(-28), { key, emoji, leftPct, driftX, participantName }]);
    setTimeout(() => {
      setFloating((prev) => prev.filter((item) => item.key !== key));
    }, 3600);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "Unable to load room.");
        return;
      }
      const data = (await res.json()) as RoomSnapshotDTO;
      setSnapshot(data);
      setError(null);
    } catch {
      setError("Network error while refreshing room.");
    }
  }, [code]);

  const recordLocalVote = useCallback((pollId: string, optionId: string, updatedPoll?: PollDTO) => {
    setSnapshot((prev) => {
      if (!prev) return prev;
      const polls = updatedPoll
        ? prev.polls.map((p) => (p.id === updatedPoll.id ? updatedPoll : p))
        : prev.polls;
      return recomputeStats({
        ...prev,
        polls,
        viewer: {
          ...prev.viewer,
          myVotes: { ...prev.viewer.myVotes, [pollId]: optionId },
        },
      });
    });
  }, []);

  useEffect(() => {
    if (!code || !/^\d{6}$/.test(code)) return;

    let es: EventSource | null = null;
    let disposed = false;
    let hadConnected = false;

    const connect = () => {
      if (disposed) return;
      setConnection(hadConnected ? "reconnecting" : "connecting");

      es = new EventSource(`/api/rooms/${code}/stream`);

      es.onopen = () => {
        if (disposed) return;
        hadConnected = true;
        setConnection("connected");
        setError(null);
      };

      es.onerror = () => {
        if (disposed) return;
        if (es?.readyState === EventSource.CLOSED) {
          setConnection("disconnected");
        } else {
          setConnection("reconnecting");
        }
      };

      es.addEventListener("snapshot", (ev) => {
        try {
          const data = JSON.parse((ev as MessageEvent).data) as RoomSnapshotDTO;
          if (data?.room) {
            setSnapshot(data);
            setError(null);
          }
        } catch {
          // ignore
        }
      });

      es.addEventListener("participant_joined", (ev) => {
        const { participant } = JSON.parse((ev as MessageEvent).data) as {
          participant: ParticipantDTO;
        };
        setSnapshot((prev) => {
          if (!prev) return prev;
          const exists = prev.participants.some((p) => p.id === participant.id);
          const participants = exists
            ? prev.participants.map((p) => (p.id === participant.id ? participant : p))
            : [participant, ...prev.participants];
          return recomputeStats({ ...prev, participants });
        });
      });

      es.addEventListener("participant_updated", (ev) => {
        const { participant } = JSON.parse((ev as MessageEvent).data) as {
          participant: ParticipantDTO;
        };
        setSnapshot((prev) => {
          if (!prev) return prev;
          const exists = prev.participants.some((p) => p.id === participant.id);
          const participants = exists
            ? prev.participants.map((p) => (p.id === participant.id ? participant : p))
            : [participant, ...prev.participants];
          const viewerParticipant =
            prev.viewer.participant?.id === participant.id
              ? participant
              : prev.viewer.participant;
          return recomputeStats({
            ...prev,
            participants,
            viewer: { ...prev.viewer, participant: viewerParticipant },
          });
        });
      });

      es.addEventListener("participant_left", (ev) => {
        const { participantId } = JSON.parse((ev as MessageEvent).data) as {
          participantId: string;
        };
        setSnapshot((prev) => {
          if (!prev) return prev;
          const participants = prev.participants.map((p) =>
            p.id === participantId ? { ...p, isConnected: false } : p
          );
          return recomputeStats({ ...prev, participants });
        });
      });

      es.addEventListener("poll_created", (ev) => {
        const { poll } = JSON.parse((ev as MessageEvent).data) as { poll: PollDTO };
        setSnapshot((prev) => {
          if (!prev) return prev;
          const closedPrev = prev.polls
            .filter((p) => p.id !== poll.id)
            .map((p) => (p.status === "OPEN" ? { ...p, status: "CLOSED" as const } : p));
          return recomputeStats({ ...prev, polls: [poll, ...closedPrev] });
        });
      });

      es.addEventListener("vote_updated", (ev) => {
        const { poll } = JSON.parse((ev as MessageEvent).data) as { poll: PollDTO };
        setSnapshot((prev) => {
          if (!prev) return prev;
          const exists = prev.polls.some((p) => p.id === poll.id);
          const polls = exists
            ? prev.polls.map((p) => (p.id === poll.id ? poll : p))
            : [poll, ...prev.polls];
          return recomputeStats({ ...prev, polls });
        });
      });

      es.addEventListener("poll_closed", (ev) => {
        const { poll } = JSON.parse((ev as MessageEvent).data) as { poll: PollDTO };
        setSnapshot((prev) => {
          if (!prev) return prev;
          const polls = prev.polls.map((p) => (p.id === poll.id ? poll : p));
          return recomputeStats({ ...prev, polls });
        });
      });

      es.addEventListener("reaction_added", (ev) => {
        const payload = JSON.parse((ev as MessageEvent).data) as {
          reaction: ReactionItemDTO;
          counts: ReactionCounts;
          totalReactions: number;
        };
        spawnFloating(
          payload.reaction.emoji,
          payload.reaction.id,
          payload.reaction.participantName
        );
        setSnapshot((prev) => {
          if (!prev) return prev;
          const deduped = prev.recentReactions.filter((r) => r.id !== payload.reaction.id);
          return recomputeStats({
            ...prev,
            reactionCounts: payload.counts,
            recentReactions: [payload.reaction, ...deduped].slice(0, 20),
          });
        });
      });

      es.addEventListener("room_closed", (ev) => {
        const { room } = JSON.parse((ev as MessageEvent).data) as { room: RoomDTO };
        setSnapshot((prev) => {
          if (!prev) return prev;
          const polls = prev.polls.map((p) =>
            p.status === "OPEN"
              ? { ...p, status: "CLOSED" as const, closedAt: room.closedAt }
              : p
          );
          return recomputeStats({ ...prev, room, polls });
        });
      });
    };

    connect();

    return () => {
      disposed = true;
      es?.close();
    };
  }, [code, spawnFloating]);

  return {
    snapshot,
    setSnapshot,
    connection,
    error,
    floating,
    spawnFloating,
    refresh,
    recordLocalVote,
  };
}
