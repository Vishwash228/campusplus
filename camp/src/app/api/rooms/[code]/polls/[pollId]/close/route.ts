import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { polls } from "@/db/schema";
import { publishRoomEvent } from "@/lib/realtime";
import {
  findRoomByCode,
  getSinglePollDTO,
  getViewerAuth,
} from "@/lib/room-service";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

const uuidSchema = z.string().uuid();

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ code: string; pollId: string }> }
) {
  const { code, pollId } = await context.params;
  if (!roomCodeSchema.safeParse(code).success || !uuidSchema.safeParse(pollId).success) {
    return NextResponse.json({ error: "Invalid request parameters." }, { status: 400 });
  }

  try {
    const room = await findRoomByCode(code);
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const auth = await getViewerAuth(room);
    if (!auth.isHost) {
      return NextResponse.json(
        { error: "Only the room host can close a poll." },
        { status: 403 }
      );
    }

    const [existing] = await db
      .select()
      .from(polls)
      .where(and(eq(polls.id, pollId), eq(polls.roomId, room.id)))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Poll not found in this room." }, { status: 404 });
    }

    if (existing.status !== "CLOSED") {
      await db
        .update(polls)
        .set({ status: "CLOSED", closedAt: new Date() })
        .where(eq(polls.id, pollId));
    }

    const pollDto = await getSinglePollDTO(pollId);
    if (!pollDto) {
      return NextResponse.json({ error: "Failed to load poll." }, { status: 500 });
    }

    await publishRoomEvent(room.code, "poll_closed", { poll: pollDto });

    return NextResponse.json({ poll: pollDto });
  } catch (err) {
    console.error("PATCH /api/rooms/[code]/polls/[pollId]/close failed:", err);
    return NextResponse.json({ error: "Failed to close poll." }, { status: 500 });
  }
}
