import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { roomParticipants } from "@/db/schema";
import {
  generateOpaqueToken,
  hashToken,
  setParticipantCookie,
} from "@/lib/auth";
import { AVATAR_COLORS } from "@/lib/constants";
import { publishRoomEvent } from "@/lib/realtime";
import {
  findRoomByCode,
  getViewerAuth,
  toParticipantDTO,
  toRoomDTO,
} from "@/lib/room-service";
import { joinRoomSchema, roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const parsedCode = roomCodeSchema.safeParse(code);
  if (!parsedCode.success) {
    return NextResponse.json({ error: "Room code must be 6 digits." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = joinRoomSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Please enter a valid display name.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const room = await findRoomByCode(parsedCode.data);
    if (!room) {
      return NextResponse.json(
        { error: "Room not found. Double-check the 6-digit code." },
        { status: 404 }
      );
    }

    if (room.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "This room has been closed by the host.", status: "CLOSED" },
        { status: 410 }
      );
    }

    const auth = await getViewerAuth(room);
    const chosenColor =
      parsed.data.avatarColor ??
      AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

    if (auth.participant) {
      const [updated] = await db
        .update(roomParticipants)
        .set({
          displayName: parsed.data.displayName,
          avatarColor: parsed.data.avatarColor ?? auth.participant.avatarColor,
          isConnected: true,
          lastSeenAt: new Date(),
        })
        .where(eq(roomParticipants.id, auth.participant.id))
        .returning();

      const dto = toParticipantDTO(updated);
      await publishRoomEvent(room.code, "participant_updated", { participant: dto });

      return NextResponse.json({
        room: toRoomDTO(room),
        participant: dto,
        rejoined: true,
      });
    }

    const rawToken = generateOpaqueToken();
    const tokenHash = hashToken(rawToken);

    const [created] = await db
      .insert(roomParticipants)
      .values({
        roomId: room.id,
        displayName: parsed.data.displayName,
        avatarColor: chosenColor,
        sessionTokenHash: tokenHash,
        isConnected: true,
        lastSeenAt: new Date(),
      })
      .returning();

    const dto = toParticipantDTO(created);
    await publishRoomEvent(room.code, "participant_joined", { participant: dto });

    const res = NextResponse.json(
      { room: toRoomDTO(room), participant: dto, rejoined: false },
      { status: 201 }
    );
    setParticipantCookie(res, room.code, rawToken);
    return res;
  } catch (err) {
    console.error("POST /api/rooms/[code]/join failed:", err);
    return NextResponse.json({ error: "Could not join room." }, { status: 500 });
  }
}
