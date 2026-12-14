import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { pollOptions, polls, pollVotes } from "@/db/schema";
import { publishRoomEvent } from "@/lib/realtime";
import {
  findRoomByCode,
  getSinglePollDTO,
  getViewerAuth,
} from "@/lib/room-service";
import { roomCodeSchema, votePollSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

function isPgUniqueViolation(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code === "23505" || e.cause?.code === "23505";
}

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string; pollId: string }> }
) {
  const { code, pollId } = await context.params;
  if (!roomCodeSchema.safeParse(code).success || !uuidSchema.safeParse(pollId).success) {
    return NextResponse.json({ error: "Invalid request parameters." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = votePollSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid vote option." },
      { status: 400 }
    );
  }

  try {
    const room = await findRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    if (room.status !== "ACTIVE") {
      return NextResponse.json({ error: "This room is closed." }, { status: 410 });
    }

    const auth = await getViewerAuth(room);
    if (!auth.participant) {
      return NextResponse.json(
        { error: "Please join the room before voting." },
        { status: 401 }
      );
    }

    const [poll] = await db
      .select()
      .from(polls)
      .where(and(eq(polls.id, pollId), eq(polls.roomId, room.id)))
      .limit(1);

    if (!poll) {
      return NextResponse.json({ error: "Poll not found." }, { status: 404 });
    }

    if (poll.status !== "OPEN") {
      return NextResponse.json(
        { error: "This poll has already been closed." },
        { status: 409 }
      );
    }

    const [option] = await db
      .select()
      .from(pollOptions)
      .where(
        and(
          eq(pollOptions.id, parsed.data.optionId),
          eq(pollOptions.pollId, poll.id)
        )
      )
      .limit(1);

    if (!option) {
      return NextResponse.json(
        { error: "Selected option does not belong to this poll." },
        { status: 400 }
      );
    }

    // Check existing vote first for friendly message (DB unique index also strictly enforces this)
    const [existingVote] = await db
      .select({ id: pollVotes.id, optionId: pollVotes.optionId })
      .from(pollVotes)
      .where(
        and(
          eq(pollVotes.pollId, poll.id),
          eq(pollVotes.participantId, auth.participant.id)
        )
      )
      .limit(1);

    if (existingVote) {
      return NextResponse.json(
        {
          error: "You have already voted on this poll.",
          existingOptionId: existingVote.optionId,
        },
        { status: 409 }
      );
    }

    try {
      await db.insert(pollVotes).values({
        pollId: poll.id,
        optionId: option.id,
        participantId: auth.participant.id,
      });
    } catch (insertErr) {
      if (isPgUniqueViolation(insertErr)) {
        return NextResponse.json(
          { error: "You have already voted on this poll." },
          { status: 409 }
        );
      }
      throw insertErr;
    }

    const updatedPoll = await getSinglePollDTO(poll.id);
    if (!updatedPoll) {
      return NextResponse.json({ error: "Failed to load updated results." }, { status: 500 });
    }

    await publishRoomEvent(room.code, "vote_updated", { poll: updatedPoll });

    return NextResponse.json({
      poll: updatedPoll,
      selectedOptionId: option.id,
    });
  } catch (err) {
    console.error("POST /api/rooms/[code]/polls/[pollId]/vote failed:", err);
    return NextResponse.json({ error: "Failed to record vote." }, { status: 500 });
  }
}
