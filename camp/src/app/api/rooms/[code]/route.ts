import { NextResponse } from "next/server";
import { findRoomByCode, getRoomSnapshot } from "@/lib/room-service";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const parsedCode = roomCodeSchema.safeParse(code);
  if (!parsedCode.success) {
    return NextResponse.json({ error: "Room code must be 6 digits." }, { status: 400 });
  }

  try {
    const room = await findRoomByCode(parsedCode.data);
    if (!room) {
      return NextResponse.json({ error: "Room not found. Check the 6-digit code." }, { status: 404 });
    }
    const snapshot = await getRoomSnapshot(room);
    return NextResponse.json(snapshot);
  } catch (err) {
    console.error("GET /api/rooms/[code] failed:", err);
    return NextResponse.json({ error: "Failed to load room." }, { status: 500 });
  }
}
