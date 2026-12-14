import { NextResponse } from "next/server";
import { db } from "@/db";
import { roomReactions } from "@/db/schema";
import { checkReactionRateLimit, publishRoomEvent } from "@/lib/realtime";
import {
  findRoomByCode,
  getReactionSummary,
  getViewerAuth,
} from "@/lib/room-service";
import type { ReactionItemDTO } from "@/lib/types";
import { roomCodeSchema, sendReactionSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const parsedCode = roomCodeSchema.safeParse(code);
  if (!parsedCode.success) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = sendReactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Unsupported emoji reaction." }, { status: 400 });
  }

  try {
    const room = await findRoomByCode(parsedCode.data);
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    if (room.status !== "ACTIVE") {
      return NextResponse.json({ error: "This room is closed." }, { status: 410 });
    }

    const auth = await getViewerAuth(room);
    if (!auth.participant) {
      return NextResponse.json(
        { error: "Please join the room to send reactions." },
        { status: 401 }
      );
    }

    if (!checkReactionRateLimit(auth.participant.id)) {
      return NextResponse.json(
        { error: "Slow down a tiny bit! Too many reactions at once." },
        { status: 429 }
      );
    }

    const [created] = await db
      .insert(roomReactions)
      .values({
        roomId: room.id,
        participantId: auth.participant.id,
        emoji: parsed.data.emoji,
      })
      .returning();

    const summary = await getReactionSummary(room.id);

    const reactionItem: ReactionItemDTO = {
      id: created.id,
      emoji: parsed.data.emoji,
      participantId: auth.participant.id,
      participantName: auth.participant.displayName,
      avatarColor: auth.participant.avatarColor,
      createdAt: created.createdAt.toISOString(),
    };

    await publishRoomEvent(room.code, "reaction_added", {
      reaction: reactionItem,
      counts: summary.counts,
      totalReactions: summary.total,
    });

    return NextResponse.json(
      {
        reaction: reactionItem,
        counts: summary.counts,
        totalReactions: summary.total,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/rooms/[code]/reactions failed:", err);
    return NextResponse.json({ error: "Failed to send reaction." }, { status: 500 });
  }
}
