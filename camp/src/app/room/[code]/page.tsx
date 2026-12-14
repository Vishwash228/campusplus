import { notFound, redirect } from "next/navigation";
import { ParticipantRoomClient } from "@/components/participant-room-client";
import { findRoomByCode, getRoomSnapshot } from "@/lib/room-service";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function ParticipantRoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!roomCodeSchema.safeParse(code).success) {
    notFound();
  }

  const room = await findRoomByCode(code);
  if (!room) {
    notFound();
  }

  const snapshot = await getRoomSnapshot(room);

  if (room.status === "CLOSED") {
    redirect(`/room/${room.code}/summary`);
  }

  if (!snapshot.viewer.participant) {
    redirect(`/join?code=${room.code}`);
  }

  return <ParticipantRoomClient initialSnapshot={snapshot} />;
}
