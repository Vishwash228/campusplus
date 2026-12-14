import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { roomParticipants } from "@/db/schema";
import { clearParticipantCookie } from "@/lib/auth";
import { publishRoomEvent } from "@/lib/realtime";
import { findRoomByCode, getViewerAuth } from "@/lib/room-service";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const parsedCode = roomCodeSchema.safeParse(code);
  if (!parsedCode.success) {
    return NextResponse.json({ error: "Invalid room code." }, { status: 400 });
  }

  try {
    const room = await findRoomByCode(parsedCode.data);
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const auth = await getViewerAuth(room);
    if (auth.participant) {
      await db
        .update(roomParticipants)
        .set({ isConnected: false, lastSeenAt: new Date() })
        .where(eq(roomParticipants.id, auth.participant.id));

      await publishRoomEvent(room.code, "participant_left", {
        participantId: auth.participant.id,
      });
    }

    const res = NextResponse.json({ ok: true });
    clearParticipantCookie(res, room.code);
    return res;
  } catch (err) {
    console.error("POST /api/rooms/[code]/leave failed:", err);
    return NextResponse.json({ error: "Failed to leave room." }, { status: 500 });
  }
}
