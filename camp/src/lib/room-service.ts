import crypto from "node:crypto";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  liveRooms,
  pollOptions,
  polls,
  pollVotes,
  roomParticipants,
  roomReactions,
  type LiveRoomRow,
  type RoomParticipantRow,
} from "@/db/schema";
import {
  getHostTokenFromCookies,
  getParticipantTokenFromCookies,
  hashToken,
  verifyTokenHash,
} from "./auth";
import { ALLOWED_EMOJIS, type AllowedEmoji } from "./constants";
import type {
  ParticipantDTO,
  PollDTO,
  PollOptionDTO,
  PollStatus,
  PublicRoomCardDTO,
  ReactionCounts,
  ReactionItemDTO,
  RoomDTO,
  RoomSnapshotDTO,
  RoomStatsDTO,
  RoomStatus,
} from "./types";

export function emptyReactionCounts(): ReactionCounts {
  return {
    "🔥": 0,
    "👏": 0,
    "❤️": 0,
    "💡": 0,
    "🎉": 0,
    "🤯": 0,
  };
}

export function toRoomDTO(row: LiveRoomRow): RoomDTO {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    hostName: row.hostName,
    status: row.status as RoomStatus,
    isDemo: row.isDemo,
    createdAt: row.createdAt.toISOString(),
    closedAt: row.closedAt ? row.closedAt.toISOString() : null,
  };
}

export function toParticipantDTO(row: RoomParticipantRow): ParticipantDTO {
  return {
    id: row.id,
    displayName: row.displayName,
    avatarColor: row.avatarColor,
    isConnected: row.isConnected,
    lastSeenAt: row.lastSeenAt.toISOString(),
    joinedAt: row.joinedAt.toISOString(),
  };
}

export async function generateUniqueRoomCode(): Promise<string> {
  for (let attempt = 0; attempt < 20; attempt++) {
    const num = crypto.randomInt(100000, 1000000);
    const code = String(num);
    const existing = await db
      .select({ id: liveRooms.id })
      .from(liveRooms)
      .where(eq(liveRooms.code, code))
      .limit(1);
    if (existing.length === 0) return code;
  }
  throw new Error("Unable to generate a unique room code. Please try again.");
}

export async function findRoomByCode(code: string): Promise<LiveRoomRow | null> {
  const rows = await db.select().from(liveRooms).where(eq(liveRooms.code, code)).limit(1);
  return rows[0] ?? null;
}

export async function getViewerAuth(room: LiveRoomRow): Promise<{
  isHost: boolean;
  participant: RoomParticipantRow | null;
}> {
  const [hostToken, partToken] = await Promise.all([
    getHostTokenFromCookies(room.code),
    getParticipantTokenFromCookies(room.code),
  ]);

  const isHost = verifyTokenHash(hostToken, room.hostTokenHash);

  let participant: RoomParticipantRow | null = null;
  if (partToken) {
    const tokenHash = hashToken(partToken);
    const rows = await db
      .select()
      .from(roomParticipants)
      .where(
        and(
          eq(roomParticipants.roomId, room.id),
          eq(roomParticipants.sessionTokenHash, tokenHash)
        )
      )
      .limit(1);
    participant = rows[0] ?? null;
  }

  return { isHost, participant };
}

export async function getRoomPolls(roomId: string): Promise<PollDTO[]> {
  const pollRows = await db
    .select()
    .from(polls)
    .where(eq(polls.roomId, roomId))
    .orderBy(desc(polls.createdAt));

  if (pollRows.length === 0) return [];

  const pollIds = pollRows.map((p) => p.id);
  const [optionRows, voteCounts] = await Promise.all([
    db
      .select()
      .from(pollOptions)
      .where(inArray(pollOptions.pollId, pollIds))
      .orderBy(asc(pollOptions.sortOrder)),
    db
      .select({
        pollId: pollVotes.pollId,
        optionId: pollVotes.optionId,
        count: sql<number>`count(*)::int`,
      })
      .from(pollVotes)
      .where(inArray(pollVotes.pollId, pollIds))
      .groupBy(pollVotes.pollId, pollVotes.optionId),
  ]);

  const countMap = new Map<string, number>();
  for (const vc of voteCounts) {
    countMap.set(vc.optionId, Number(vc.count));
  }

  const optionsByPoll = new Map<string, typeof optionRows>();
  for (const opt of optionRows) {
    const list = optionsByPoll.get(opt.pollId) ?? [];
    list.push(opt);
    optionsByPoll.set(opt.pollId, list);
  }

  return pollRows.map((p) => {
    const rawOpts = optionsByPoll.get(p.id) ?? [];
    const totalVotes = rawOpts.reduce((sum, o) => sum + (countMap.get(o.id) ?? 0), 0);
    const options: PollOptionDTO[] = rawOpts.map((o) => {
      const voteCount = countMap.get(o.id) ?? 0;
      const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 1000) / 10 : 0;
      return {
        id: o.id,
        label: o.label,
        sortOrder: o.sortOrder,
        voteCount,
        percentage,
      };
    });
    return {
      id: p.id,
      roomId: p.roomId,
      question: p.question,
      status: p.status as PollStatus,
      createdAt: p.createdAt.toISOString(),
      closedAt: p.closedAt ? p.closedAt.toISOString() : null,
      totalVotes,
      options,
    };
  });
}

export async function getSinglePollDTO(pollId: string): Promise<PollDTO | null> {
  const [pollRow] = await db.select().from(polls).where(eq(polls.id, pollId)).limit(1);
  if (!pollRow) return null;

  const [optionRows, voteCounts] = await Promise.all([
    db
      .select()
      .from(pollOptions)
      .where(eq(pollOptions.pollId, pollId))
      .orderBy(asc(pollOptions.sortOrder)),
    db
      .select({
        optionId: pollVotes.optionId,
        count: sql<number>`count(*)::int`,
      })
      .from(pollVotes)
      .where(eq(pollVotes.pollId, pollId))
      .groupBy(pollVotes.optionId),
  ]);

  const countMap = new Map<string, number>();
  for (const vc of voteCounts) countMap.set(vc.optionId, Number(vc.count));

  const totalVotes = optionRows.reduce((sum, o) => sum + (countMap.get(o.id) ?? 0), 0);
  const options: PollOptionDTO[] = optionRows.map((o) => {
    const voteCount = countMap.get(o.id) ?? 0;
    const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 1000) / 10 : 0;
    return {
      id: o.id,
      label: o.label,
      sortOrder: o.sortOrder,
      voteCount,
      percentage,
    };
  });

  return {
    id: pollRow.id,
    roomId: pollRow.roomId,
    question: pollRow.question,
    status: pollRow.status as PollStatus,
    createdAt: pollRow.createdAt.toISOString(),
    closedAt: pollRow.closedAt ? pollRow.closedAt.toISOString() : null,
    totalVotes,
    options,
  };
}

export async function getReactionSummary(roomId: string): Promise<{
  counts: ReactionCounts;
  recent: ReactionItemDTO[];
  total: number;
}> {
  const [grouped, recentRows] = await Promise.all([
    db
      .select({
        emoji: roomReactions.emoji,
        count: sql<number>`count(*)::int`,
      })
      .from(roomReactions)
      .where(eq(roomReactions.roomId, roomId))
      .groupBy(roomReactions.emoji),
    db
      .select({
        id: roomReactions.id,
        emoji: roomReactions.emoji,
        participantId: roomReactions.participantId,
        participantName: roomParticipants.displayName,
        avatarColor: roomParticipants.avatarColor,
        createdAt: roomReactions.createdAt,
      })
      .from(roomReactions)
      .innerJoin(roomParticipants, eq(roomReactions.participantId, roomParticipants.id))
      .where(eq(roomReactions.roomId, roomId))
      .orderBy(desc(roomReactions.createdAt))
      .limit(20),
  ]);

  const counts = emptyReactionCounts();
  let total = 0;
  for (const row of grouped) {
    if ((ALLOWED_EMOJIS as readonly string[]).includes(row.emoji)) {
      const c = Number(row.count);
      counts[row.emoji as AllowedEmoji] = c;
      total += c;
    }
  }

  const recent: ReactionItemDTO[] = recentRows
    .filter((r) => (ALLOWED_EMOJIS as readonly string[]).includes(r.emoji))
    .map((r) => ({
      id: r.id,
      emoji: r.emoji as AllowedEmoji,
      participantId: r.participantId,
      participantName: r.participantName,
      avatarColor: r.avatarColor,
      createdAt: r.createdAt.toISOString(),
    }));

  return { counts, recent, total };
}

export async function getRoomSnapshot(
  room: LiveRoomRow,
  viewerAuth?: { isHost: boolean; participant: RoomParticipantRow | null }
): Promise<RoomSnapshotDTO> {
  const auth = viewerAuth ?? (await getViewerAuth(room));

  const [participantRows, pollList, reactionSummary] = await Promise.all([
    db
      .select()
      .from(roomParticipants)
      .where(eq(roomParticipants.roomId, room.id))
      .orderBy(desc(roomParticipants.isConnected), desc(roomParticipants.joinedAt)),
    getRoomPolls(room.id),
    getReactionSummary(room.id),
  ]);

  const myVotes: Record<string, string> = {};
  if (auth.participant && pollList.length > 0) {
    const voteRows = await db
      .select({
        pollId: pollVotes.pollId,
        optionId: pollVotes.optionId,
      })
      .from(pollVotes)
      .where(
        and(
          eq(pollVotes.participantId, auth.participant.id),
          inArray(
            pollVotes.pollId,
            pollList.map((p) => p.id)
          )
        )
      );
    for (const v of voteRows) {
      myVotes[v.pollId] = v.optionId;
    }
  }

  const participants = participantRows.map(toParticipantDTO);
  const onlineCount = participants.filter((p) => p.isConnected).length;
  const totalVotes = pollList.reduce((sum, p) => sum + p.totalVotes, 0);

  const stats: RoomStatsDTO = {
    onlineCount,
    totalParticipants: participants.length,
    totalPolls: pollList.length,
    totalVotes,
    totalReactions: reactionSummary.total,
    totalActivity: totalVotes + reactionSummary.total,
  };

  const activePoll = pollList.find((p) => p.status === "OPEN") ?? null;

  return {
    room: toRoomDTO(room),
    participants,
    polls: pollList,
    activePoll,
    reactionCounts: reactionSummary.counts,
    recentReactions: reactionSummary.recent,
    stats,
    viewer: {
      isHost: auth.isHost,
      participant: auth.participant ? toParticipantDTO(auth.participant) : null,
      myVotes,
    },
  };
}

export async function getShowcaseRooms(): Promise<PublicRoomCardDTO[]> {
  const demoRooms = await db
    .select()
    .from(liveRooms)
    .where(eq(liveRooms.isDemo, true))
    .orderBy(asc(liveRooms.status), desc(liveRooms.createdAt))
    .limit(4);

  if (demoRooms.length === 0) return [];

  const roomIds = demoRooms.map((r) => r.id);

  const [partAgg, pollAgg, voteAgg, reactAgg] = await Promise.all([
    db
      .select({
        roomId: roomParticipants.roomId,
        total: sql<number>`count(*)::int`,
        online: sql<number>`count(*) filter (where ${roomParticipants.isConnected} = true)::int`,
      })
      .from(roomParticipants)
      .where(inArray(roomParticipants.roomId, roomIds))
      .groupBy(roomParticipants.roomId),
    db
      .select({
        roomId: polls.roomId,
        total: sql<number>`count(*)::int`,
      })
      .from(polls)
      .where(inArray(polls.roomId, roomIds))
      .groupBy(polls.roomId),
    db
      .select({
        roomId: polls.roomId,
        total: sql<number>`count(*)::int`,
      })
      .from(pollVotes)
      .innerJoin(polls, eq(pollVotes.pollId, polls.id))
      .where(inArray(polls.roomId, roomIds))
      .groupBy(polls.roomId),
    db
      .select({
        roomId: roomReactions.roomId,
        total: sql<number>`count(*)::int`,
      })
      .from(roomReactions)
      .where(inArray(roomReactions.roomId, roomIds))
      .groupBy(roomReactions.roomId),
  ]);

  const partMap = new Map(partAgg.map((x) => [x.roomId, x]));
  const pollMap = new Map(pollAgg.map((x) => [x.roomId, Number(x.total)]));
  const voteMap = new Map(voteAgg.map((x) => [x.roomId, Number(x.total)]));
  const reactMap = new Map(reactAgg.map((x) => [x.roomId, Number(x.total)]));

  return demoRooms.map((r) => {
    const p = partMap.get(r.id);
    return {
      code: r.code,
      name: r.name,
      description: r.description,
      hostName: r.hostName,
      status: r.status as RoomStatus,
      isDemo: r.isDemo,
      participantCount: p ? Number(p.total) : 0,
      onlineCount: p ? Number(p.online) : 0,
      pollCount: pollMap.get(r.id) ?? 0,
      voteCount: voteMap.get(r.id) ?? 0,
      reactionCount: reactMap.get(r.id) ?? 0,
      createdAt: r.createdAt.toISOString(),
      closedAt: r.closedAt ? r.closedAt.toISOString() : null,
    };
  });
}
