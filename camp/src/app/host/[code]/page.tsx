import { notFound } from "next/navigation";
import { HostDashboardClient } from "@/components/host-dashboard-client";
import { getRequestOrigin } from "@/lib/origin";
import { findRoomByCode, getRoomSnapshot } from "@/lib/room-service";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function HostRoomPage({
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

  const [snapshot, initialOrigin] = await Promise.all([
    getRoomSnapshot(room),
    getRequestOrigin(),
  ]);
  return <HostDashboardClient initialSnapshot={snapshot} initialOrigin={initialOrigin} />;
}
