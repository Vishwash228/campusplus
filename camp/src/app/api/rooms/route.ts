import { NextResponse } from "next/server";
import { db } from "@/db";
import { liveRooms } from "@/db/schema";
import { generateOpaqueToken, hashToken, setHostCookie } from "@/lib/auth";
import {
  generateUniqueRoomCode,
  getShowcaseRooms,
  toRoomDTO,
} from "@/lib/room-service";
import { createRoomSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rooms = await getShowcaseRooms();
    return NextResponse.json({ rooms });
  } catch (err) {
    console.error("GET /api/rooms failed:", err);
    return NextResponse.json({ error: "Failed to load showcase rooms." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createRoomSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid room details.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const code = await generateUniqueRoomCode();
    const rawHostToken = generateOpaqueToken();
    const hostTokenHash = hashToken(rawHostToken);

    const [created] = await db
      .insert(liveRooms)
      .values({
        code,
        name: parsed.data.name,
        description: parsed.data.description,
        hostName: parsed.data.hostName || "Host",
        hostTokenHash,
        status: "ACTIVE",
        isDemo: false,
      })
      .returning();

    const res = NextResponse.json(
      { room: toRoomDTO(created), isHost: true },
      { status: 201 }
    );
    setHostCookie(res, code, rawHostToken);
    return res;
  } catch (err) {
    console.error("POST /api/rooms failed:", err);
    return NextResponse.json({ error: "Could not create room." }, { status: 500 });
  }
}
