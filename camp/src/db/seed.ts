import "dotenv/config";
import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { closePool, db } from "./index";
import {
  liveRooms,
  pollOptions,
  polls,
  pollVotes,
  roomParticipants,
  roomReactions,
} from "./schema";
import { deriveDemoHostToken, hashToken } from "../lib/auth";
import {
  AVATAR_COLORS,
  DEMO_ACTIVE_CODE,
  DEMO_CLOSED_CODE,
} from "../lib/constants";

function makeSeedTokenHash(label: string): string {
  return crypto.createHash("sha256").update(`campuspulse-seed:${label}`).digest("hex");
}

async function seedActiveRoom() {
  const existing = await db
    .select({ id: liveRooms.id })
    .from(liveRooms)
    .where(eq(liveRooms.code, DEMO_ACTIVE_CODE))
    .limit(1);

  if (existing.length > 0) {
    console.log(`Active demo room ${DEMO_ACTIVE_CODE} already exists — skipping.`);
    return;
  }

  const now = Date.now();
  const hostToken = deriveDemoHostToken(DEMO_ACTIVE_CODE);

  const [room] = await db
    .insert(liveRooms)
    .values({
      code: DEMO_ACTIVE_CODE,
      name: "CS101: Intro to Real-Time Systems",
      description:
        "Interactive lecture exploring live event streams, WebSockets, SSE, and shared in-room experiences. Vote on the live poll and drop reactions!",
      hostName: "Prof. Meera Nair",
      hostTokenHash: hashToken(hostToken),
      status: "ACTIVE",
      isDemo: true,
      createdAt: new Date(now - 24 * 60_000),
    })
    .returning();

  const names = [
    "Aarav Sharma",
    "Priya Patel",
    "Rohan Verma",
    "Ananya Iyer",
    "Kabir Mehta",
    "Diya Kulkarni",
    "Vikram Joshi",
    "Sneha Reddy",
  ];

  const insertedParticipants = await db
    .insert(roomParticipants)
    .values(
      names.map((displayName, idx) => ({
        roomId: room.id,
        displayName,
        avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
        sessionTokenHash: makeSeedTokenHash(`active-part-${idx}`),
        isConnected: idx < 6,
        joinedAt: new Date(now - (22 - idx * 2) * 60_000),
        lastSeenAt: new Date(now - (idx < 6 ? 15_000 : 8 * 60_000)),
      }))
    )
    .returning();

  // Closed warm-up poll
  const [closedPoll] = await db
    .insert(polls)
    .values({
      roomId: room.id,
      question: "How confident are you with real-time backend streaming?",
      status: "CLOSED",
      createdAt: new Date(now - 18 * 60_000),
      closedAt: new Date(now - 12 * 60_000),
    })
    .returning();

  const closedOpts = await db
    .insert(pollOptions)
    .values([
      { pollId: closedPoll.id, label: "Total beginner — excited to learn!", sortOrder: 0 },
      { pollId: closedPoll.id, label: "Built a small chat or live app", sortOrder: 1 },
      { pollId: closedPoll.id, label: "Comfortable with WebSockets / SSE", sortOrder: 2 },
    ])
    .returning();

  const closedVotePattern = [0, 0, 1, 0, 2, 1, 0, 1];
  await db.insert(pollVotes).values(
    insertedParticipants.map((p, idx) => ({
      pollId: closedPoll.id,
      optionId: closedOpts[closedVotePattern[idx]].id,
      participantId: p.id,
      createdAt: new Date(now - (17 - idx) * 60_000),
    }))
  );

  // Currently OPEN live poll
  const [openPoll] = await db
    .insert(polls)
    .values({
      roomId: room.id,
      question: "Which feature makes a live classroom feel most engaging?",
      status: "OPEN",
      createdAt: new Date(now - 6 * 60_000),
    })
    .returning();

  const openOpts = await db
    .insert(pollOptions)
    .values([
      { pollId: openPoll.id, label: "Instant live polls & results", sortOrder: 0 },
      { pollId: openPoll.id, label: "Floating emoji reaction wall", sortOrder: 1 },
      { pollId: openPoll.id, label: "One-scan QR code joining", sortOrder: 2 },
      { pollId: openPoll.id, label: "Anonymous live Q&A board", sortOrder: 3 },
    ])
    .returning();

  const openVotePattern = [0, 1, 0, 2, 0, 1, 3]; // 7 of 8 voted
  await db.insert(pollVotes).values(
    openVotePattern.map((optIdx, idx) => ({
      pollId: openPoll.id,
      optionId: openOpts[optIdx].id,
      participantId: insertedParticipants[idx].id,
      createdAt: new Date(now - (5 * 60_000 - idx * 35_000)),
    }))
  );

  // Seeded reactions
  const emojiSequence = [
    "🔥", "👏", "💡", "🔥", "❤️", "🎉", "🔥", "👏", "💡", "🤯",
    "🔥", "❤️", "👏", "🔥", "💡", "🎉", "👏", "🔥", "❤️", "💡",
    "🤯", "🔥", "👏", "🎉", "🔥", "💡", "❤️", "👏", "🔥", "🎉",
    "💡", "🔥", "👏", "❤️",
  ];
  await db.insert(roomReactions).values(
    emojiSequence.map((emoji, idx) => ({
      roomId: room.id,
      participantId: insertedParticipants[idx % insertedParticipants.length].id,
      emoji,
      createdAt: new Date(now - (emojiSequence.length - idx) * 20_000),
    }))
  );

  console.log(`Seeded active demo room ${DEMO_ACTIVE_CODE} (${room.name}).`);
}

async function seedClosedRoom() {
  const existing = await db
    .select({ id: liveRooms.id })
    .from(liveRooms)
    .where(eq(liveRooms.code, DEMO_CLOSED_CODE))
    .limit(1);

  if (existing.length > 0) {
    console.log(`Closed demo room ${DEMO_CLOSED_CODE} already exists — skipping.`);
    return;
  }

  const now = Date.now();
  const hostToken = deriveDemoHostToken(DEMO_CLOSED_CODE);

  const [room] = await db
    .insert(liveRooms)
    .values({
      code: DEMO_CLOSED_CODE,
      name: "HackBriven Opening Keynote",
      description:
        "Kickoff session for the Here, Together track — connecting builders, mentors, and judges in the main auditorium.",
      hostName: "HackBriven Team",
      hostTokenHash: hashToken(hostToken),
      status: "CLOSED",
      isDemo: true,
      createdAt: new Date(now - 3 * 60 * 60_000),
      closedAt: new Date(now - 2 * 60 * 60_000 - 12 * 60_000),
    })
    .returning();

  const names = [
    "Ishaan Kapoor",
    "Neha Gupta",
    "Arjun Desai",
    "Tanvi Rao",
    "Siddharth Bose",
    "Kavya Menon",
    "Dev Malhotra",
    "Riya Chatterjee",
    "Aditya Singh",
    "Maya Krishnan",
  ];

  const insertedParticipants = await db
    .insert(roomParticipants)
    .values(
      names.map((displayName, idx) => ({
        roomId: room.id,
        displayName,
        avatarColor: AVATAR_COLORS[idx % AVATAR_COLORS.length],
        sessionTokenHash: makeSeedTokenHash(`closed-part-${idx}`),
        isConnected: false,
        joinedAt: new Date(now - (175 - idx * 3) * 60_000),
        lastSeenAt: new Date(now - 132 * 60_000),
      }))
    )
    .returning();

  const [poll1] = await db
    .insert(polls)
    .values({
      roomId: room.id,
      question: "What are you building for the Here, Together track?",
      status: "CLOSED",
      createdAt: new Date(now - 165 * 60_000),
      closedAt: new Date(now - 150 * 60_000),
    })
    .returning();

  const poll1Opts = await db
    .insert(pollOptions)
    .values([
      { pollId: poll1.id, label: "Campus & classroom engagement", sortOrder: 0 },
      { pollId: poll1.id, label: "Live multiplayer party game", sortOrder: 1 },
      { pollId: poll1.id, label: "Conference networking tool", sortOrder: 2 },
      { pollId: poll1.id, label: "Collaborative music / art wall", sortOrder: 3 },
    ])
    .returning();

  const p1Votes = [0, 0, 1, 0, 2, 0, 3, 1, 0, 2];
  await db.insert(pollVotes).values(
    insertedParticipants.map((p, idx) => ({
      pollId: poll1.id,
      optionId: poll1Opts[p1Votes[idx]].id,
      participantId: p.id,
      createdAt: new Date(now - (162 - idx) * 60_000),
    }))
  );

  const [poll2] = await db
    .insert(polls)
    .values({
      roomId: room.id,
      question: "Is this your very first hackathon?",
      status: "CLOSED",
      createdAt: new Date(now - 145 * 60_000),
      closedAt: new Date(now - 135 * 60_000),
    })
    .returning();

  const poll2Opts = await db
    .insert(pollOptions)
    .values([
      { pollId: poll2.id, label: "Yes — my first one!", sortOrder: 0 },
      { pollId: poll2.id, label: "2nd or 3rd hackathon", sortOrder: 1 },
      { pollId: poll2.id, label: "Seasoned hackathon veteran", sortOrder: 2 },
    ])
    .returning();

  const p2Votes = [0, 1, 0, 0, 2, 1, 0, 1, 0, 2];
  await db.insert(pollVotes).values(
    insertedParticipants.map((p, idx) => ({
      pollId: poll2.id,
      optionId: poll2Opts[p2Votes[idx]].id,
      participantId: p.id,
      createdAt: new Date(now - (143 - idx) * 60_000),
    }))
  );

  const emojis = ["🎉", "🔥", "👏", "❤️", "💡", "🤯"];
  const reactionRows = Array.from({ length: 48 }, (_, idx) => ({
    roomId: room.id,
    participantId: insertedParticipants[idx % insertedParticipants.length].id,
    emoji: emojis[idx % 3 === 0 ? 0 : idx % emojis.length],
    createdAt: new Date(now - (170 - idx) * 60_000),
  }));
  await db.insert(roomReactions).values(reactionRows);

  console.log(`Seeded closed demo room ${DEMO_CLOSED_CODE} (${room.name}).`);
}

async function main() {
  await seedActiveRoom();
  await seedClosedRoom();
  console.log("CampusPulse seed complete.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
