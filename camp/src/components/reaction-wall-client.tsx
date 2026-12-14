"use client";

import Link from "next/link";
import { Activity, ArrowLeft, Flame, Users } from "lucide-react";
import { AvatarBadge, CampusPulseLogo, ConnectionBadge } from "@/components/brand";
import {
  FloatingReactionsOverlay,
  ReactionTallyGrid,
} from "@/components/reaction-stage";
import { useAppOrigin } from "@/hooks/use-app-origin";
import { useRoomStream } from "@/hooks/use-room-stream";
import type { RoomSnapshotDTO } from "@/lib/types";
import { formatRelativeTime, formatRoomCode } from "@/lib/utils";

export function ReactionWallClient({
  initialSnapshot,
  initialOrigin = "",
}: {
  initialSnapshot: RoomSnapshotDTO;
  initialOrigin?: string;
}) {
  const { snapshot, connection, floating } = useRoomStream(
    initialSnapshot.room.code,
    initialSnapshot
  );
  const origin = useAppOrigin(initialOrigin);

  const data = snapshot ?? initialSnapshot;
  const { room, reactionCounts, recentReactions, stats } = data;
  const joinUrl = origin ? `${origin}/join?code=${room.code}` : `/join?code=${room.code}`;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFBFD] bg-stage-glow">
      <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <CampusPulseLogo size="sm" showText={false} />
            <div className="min-w-0">
              <h1 className="truncate font-display text-sm font-bold text-slate-900 sm:text-base">
                {room.name} — Reaction Wall
              </h1>
              <p className="text-xs text-slate-500 font-mono">
                Code {formatRoomCode(room.code)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <ConnectionBadge state={connection} />
            <Link
              href={`/host/${room.code}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Top Metrics */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="card-elevated rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Flame className="h-4 w-4 text-rose-500" />
              Reactions
            </div>
            <div className="mt-1.5 font-mono text-2xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
              {stats.totalReactions}
            </div>
          </div>
          <div className="card-elevated rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Activity className="h-4 w-4 text-indigo-500" />
              Total Activity
            </div>
            <div className="mt-1.5 font-mono text-2xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
              {stats.totalActivity}
            </div>
          </div>
          <div className="card-elevated rounded-2xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Users className="h-4 w-4 text-emerald-500" />
              Online
            </div>
            <div className="mt-1.5 font-mono text-2xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
              {stats.onlineCount}
            </div>
          </div>
        </div>

        {/* Full Stage Canvas */}
        <section className="card-stage relative flex min-h-[340px] flex-1 flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-b from-indigo-50/50 via-white to-rose-50/40 p-6 sm:min-h-[420px]">
          <FloatingReactionsOverlay items={floating} tall showNames />

          <div className="relative z-10 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-white/90 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-600 shadow-2xs">
              <Flame className="h-3.5 w-3.5" />
              Live Crowd Energy
            </span>
            <p className="mt-2 text-sm text-slate-500">
              Tap any emoji on your phone at{" "}
              <span className="break-all font-mono font-semibold text-slate-800">
                {joinUrl}
              </span>
            </p>
          </div>

          <div className="relative z-10 mt-auto pt-8">
            <ReactionTallyGrid counts={reactionCounts} size="lg" />
          </div>
        </section>

        {/* Recent Ticker */}
        <section className="card-elevated rounded-2xl p-4 sm:p-5">
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
            Recent Reactions
          </h2>
          {recentReactions.length === 0 ? (
            <p className="mt-3 text-sm text-slate-400">
              No reactions yet — invite participants to tap an emoji!
            </p>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {recentReactions.slice(0, 12).map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pr-3 pl-1.5 text-xs text-slate-700"
                >
                  <AvatarBadge name={r.participantName} color={r.avatarColor} size="xs" />
                  <span className="font-semibold">{r.participantName}</span>
                  <span className="text-base leading-none">{r.emoji}</span>
                  <span className="text-[10px] text-slate-400">
                    {formatRelativeTime(r.createdAt)}
                  </span>
                </span>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
