"use client";

import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Smartphone, Users } from "lucide-react";
import { AvatarBadge, CampusPulseLogo, ConnectionBadge } from "@/components/brand";
import { CopyButton } from "@/components/copy-button";
import { useAppOrigin } from "@/hooks/use-app-origin";
import { useRoomStream } from "@/hooks/use-room-stream";
import type { RoomSnapshotDTO } from "@/lib/types";
import { formatRoomCode } from "@/lib/utils";

export function QrScreenClient({
  initialSnapshot,
  initialOrigin = "",
}: {
  initialSnapshot: RoomSnapshotDTO;
  initialOrigin?: string;
}) {
  const { snapshot, connection } = useRoomStream(
    initialSnapshot.room.code,
    initialSnapshot
  );
  const origin = useAppOrigin(initialOrigin);

  const data = snapshot ?? initialSnapshot;
  const { room, participants, stats } = data;
  const joinUrl = origin ? `${origin}/join?code=${room.code}` : `/join?code=${room.code}`;
  const visibleParticipants = participants.slice(0, 14);

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] bg-stage-glow">
      <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <CampusPulseLogo />
          <div className="flex items-center gap-2.5">
            <ConnectionBadge state={connection} />
            <Link
              href={`/host/${room.code}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-4 py-10">
        <div className="card-stage w-full rounded-[2rem] p-6 sm:p-12">
          <div className="grid items-center gap-8 md:grid-cols-12 md:gap-12">
            {/* QR Block */}
            <div className="flex flex-col items-center md:col-span-5">
              <div className="rounded-3xl border-2 border-indigo-100 bg-white p-5 shadow-md">
                <QRCodeSVG
                  value={joinUrl}
                  size={248}
                  level="M"
                  fgColor="#0F172A"
                  bgColor="#FFFFFF"
                  className="h-52 w-52 sm:h-64 sm:w-64"
                />
              </div>
              <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Smartphone className="h-4 w-4 text-indigo-600" />
                Point your phone camera to join instantly
              </p>
            </div>

            {/* Code + Live Joiners */}
            <div className="text-center md:col-span-7 md:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">
                Join Live Session
              </p>
              <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                {room.name}
              </h1>
              {room.description && (
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {room.description}
                </p>
              )}

              <div className="mt-6 rounded-2xl border border-indigo-200 bg-indigo-50/60 px-6 py-5">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
                  6-Digit Room Code
                </p>
                <p className="mt-1 font-mono text-5xl font-extrabold tracking-[0.16em] text-slate-900 sm:text-6xl">
                  {formatRoomCode(room.code)}
                </p>
                {origin && (
                  <p className="mt-2 break-all font-mono text-xs text-slate-600">
                    {joinUrl}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 md:justify-start">
                  <CopyButton text={room.code} label="Copy Code" />
                  <CopyButton text={joinUrl} label="Copy Join Link" />
                </div>
              </div>

              <div className="mt-6">
                <div className="flex items-center justify-center gap-2 text-sm font-semibold text-slate-700 md:justify-start tabular-nums">
                  <Users className="h-4 w-4 text-emerald-500" />
                  <span>
                    {stats.onlineCount} online · {stats.totalParticipants} joined
                  </span>
                </div>

                {visibleParticipants.length > 0 ? (
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 md:justify-start">
                    {visibleParticipants.map((p) => (
                      <span
                        key={p.id}
                        className="animate-pop-in inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1 pr-3 pl-1 text-xs font-semibold text-slate-700 shadow-2xs"
                      >
                        <AvatarBadge
                          name={p.displayName}
                          color={p.avatarColor}
                          size="xs"
                          showOnline
                          isOnline={p.isConnected}
                        />
                        {p.displayName}
                      </span>
                    ))}
                    {participants.length > visibleParticipants.length && (
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                        +{participants.length - visibleParticipants.length} more
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-slate-400">
                    Waiting for participants to join…
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
