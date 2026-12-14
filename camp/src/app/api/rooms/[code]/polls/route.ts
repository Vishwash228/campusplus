import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { pollOptions, polls } from "@/db/schema";
import { publishRoomEvent } from "@/lib/realtime";
import {
  findRoomByCode,
  getSinglePollDTO,
  getViewerAuth,
} from "@/lib/room-service";
import { createPollSchema, roomCodeSchema } from "@/lib/validation";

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

  const parsed = createPollSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Invalid poll payload.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  try {
    const room = await findRoomByCode(parsedCode.data);
    if (!room) {
      return NextResponse.json({ error: "Room not found." }, { status: 404 });
    }

    const auth = await getViewerAuth(room);
    if (!auth.isHost) {
      return NextResponse.json(
        { error: "Only the room host can create polls." },
        { status: 403 }
      );
    }

    if (room.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Cannot create a poll in a closed room." },
        { status: 410 }
      );
    }

    const createdPollId = await db.transaction(async (tx) => {
      // Automatically close any currently open poll so participants always see one clear live poll
      await tx
        .update(polls)
        .set({ status: "CLOSED", closedAt: new Date() })
        .where(and(eq(polls.roomId, room.id), eq(polls.status, "OPEN")));

      const [created] = await tx
        .insert(polls)
        .values({
          roomId: room.id,
          question: parsed.data.question,
          status: "OPEN",
        })
        .returning();

      await tx.insert(pollOptions).values(
        parsed.data.options.map((label, sortOrder) => ({
          pollId: created.id,
          label,
          sortOrder,
        }))
      );

      return created.id;
    });

    const pollDto = await getSinglePollDTO(createdPollId);
    if (!pollDto) {
      return NextResponse.json({ error: "Failed to load created poll." }, { status: 500 });
    }

    await publishRoomEvent(room.code, "poll_created", { poll: pollDto });

    return NextResponse.json({ poll: pollDto }, { status: 201 });
  } catch (err) {
    console.error("POST /api/rooms/[code]/polls failed:", err);
    return NextResponse.json({ error: "Failed to create poll." }, { status: 500 });
  }
}
