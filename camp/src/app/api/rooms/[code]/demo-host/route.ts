import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { liveRooms } from "@/db/schema";
import { deriveDemoHostToken, hashToken, setHostCookie } from "@/lib/auth";
import { findRoomByCode } from "@/lib/room-service";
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
    if (!room || !room.isDemo) {
      return NextResponse.json(
        { error: "Demo host access is only available for official demo rooms." },
        { status: 403 }
      );
    }

    const rawToken = deriveDemoHostToken(room.code);
    const expectedHash = hashToken(rawToken);
    if (room.hostTokenHash !== expectedHash) {
      await db
        .update(liveRooms)
        .set({ hostTokenHash: expectedHash })
        .where(eq(liveRooms.id, room.id));
    }

    const res = NextResponse.json({ ok: true, code: room.code });
    setHostCookie(res, room.code, rawToken);
    return res;
  } catch (err) {
    console.error("POST /api/rooms/[code]/demo-host failed:", err);
    return NextResponse.json({ error: "Failed to start demo host session." }, { status: 500 });
  }
}
