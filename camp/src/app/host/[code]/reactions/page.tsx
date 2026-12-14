import { notFound } from "next/navigation";
import { ReactionWallClient } from "@/components/reaction-wall-client";
import { getRequestOrigin } from "@/lib/origin";
import { findRoomByCode, getRoomSnapshot } from "@/lib/room-service";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function HostReactionsPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!roomCodeSchema.safeParse(code).success) notFound();
  const room = await findRoomByCode(code);
  if (!room) notFound();
  const [snapshot, initialOrigin] = await Promise.all([
    getRoomSnapshot(room),
    getRequestOrigin(),
  ]);
  return <ReactionWallClient initialSnapshot={snapshot} initialOrigin={initialOrigin} />;
}
