import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { liveRooms, polls } from "@/db/schema";
import { publishRoomEvent } from "@/lib/realtime";
import { findRoomByCode, getViewerAuth, toRoomDTO } from "@/lib/room-service";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function PATCH(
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
    if (!auth.isHost) {
      return NextResponse.json(
        { error: "Only the room host can close this room." },
        { status: 403 }
      );
    }

    if (room.status === "CLOSED") {
      return NextResponse.json({ room: toRoomDTO(room) });
    }

    const closedAt = new Date();
    const updated = await db.transaction(async (tx) => {
      await tx
        .update(polls)
        .set({ status: "CLOSED", closedAt })
        .where(and(eq(polls.roomId, room.id), eq(polls.status, "OPEN")));

      const [r] = await tx
        .update(liveRooms)
        .set({ status: "CLOSED", closedAt })
        .where(eq(liveRooms.id, room.id))
        .returning();
      return r;
    });

    const dto = toRoomDTO(updated);
    await publishRoomEvent(room.code, "room_closed", { room: dto });

    return NextResponse.json({ room: dto });
  } catch (err) {
    console.error("PATCH /api/rooms/[code]/close failed:", err);
    return NextResponse.json({ error: "Failed to close room." }, { status: 500 });
  }
}
