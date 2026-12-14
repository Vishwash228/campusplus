"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Flame,
  Loader2,
  Lock,
  Maximize2,
  Plus,
  Power,
  QrCode,
  ShieldAlert,
  Square,
  Users,
} from "lucide-react";
import { AvatarBadge, CampusPulseLogo, ConnectionBadge } from "@/components/brand";
import { CopyButton } from "@/components/copy-button";
import { CreatePollModal } from "@/components/create-poll-modal";
import { PollResultsBars } from "@/components/poll-results";
import {
  FloatingReactionsOverlay,
  ReactionTallyGrid,
} from "@/components/reaction-stage";
import { DemoHostButton } from "@/components/welcome-actions";
import { useAppOrigin } from "@/hooks/use-app-origin";
import { useRoomStream } from "@/hooks/use-room-stream";
import type { RoomSnapshotDTO } from "@/lib/types";
import { formatRelativeTime, formatRoomCode } from "@/lib/utils";

export function HostDashboardClient({
  initialSnapshot,
  initialOrigin = "",
}: {
  initialSnapshot: RoomSnapshotDTO;
  initialOrigin?: string;
}) {
  const router = useRouter();
  const code = initialSnapshot.room.code;
  const { snapshot, connection, floating } = useRoomStream(code, initialSnapshot);

  const origin = useAppOrigin(initialOrigin);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [closingPollId, setClosingPollId] = useState<string | null>(null);
  const [confirmCloseRoom, setConfirmCloseRoom] = useState(false);
  const [closingRoom, setClosingRoom] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const data = snapshot ?? initialSnapshot;
  const { room, participants, polls, activePoll, reactionCounts, recentReactions, stats, viewer } =
    data;
  const joinUrl = origin ? `${origin}/join?code=${room.code}` : `/join?code=${room.code}`;
  const isClosed = room.status === "CLOSED";
  const pastPolls = polls.filter((p) => p.status === "CLOSED");

  // Unauthorized host gate
  if (!viewer.isHost) {
    return (
      <div className="flex min-h-screen flex-col bg-[#FAFBFD] bg-stage-glow">
        <header className="border-b border-slate-200 bg-white/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
            <CampusPulseLogo />
            <Link
              href="/"
              className="text-sm font-semibold text-slate-600 hover:text-slate-900"
            >
              Home
            </Link>
          </div>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-12">
          <div className="card-stage w-full max-w-md rounded-3xl p-8 text-center">
            <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
              Host access required
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Only the device that created{" "}
              <span className="font-semibold text-slate-900">{room.name}</span> (
              <span className="font-mono">{formatRoomCode(room.code)}</span>) can manage
              this room.
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              {room.isDemo && (
                <DemoHostButton
                  code={room.code}
                  label="Enter Demo Host Stage"
                  className="w-full py-3"
                />
              )}
              <Link
                href={`/join?code=${room.code}`}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Join as Participant instead
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const handleClosePoll = async (pollId: string) => {
    setActionError(null);
    setClosingPollId(pollId);
    try {
      const res = await fetch(`/api/rooms/${room.code}/polls/${pollId}/close`, {
        method: "PATCH",
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setActionError(body.error ?? "Failed to close poll.");
      }
    } catch {
      setActionError("Network error while closing poll.");
    } finally {
      setClosingPollId(null);
    }
  };

  const handleCloseRoom = async () => {
    setActionError(null);
    setClosingRoom(true);
    try {
      const res = await fetch(`/api/rooms/${room.code}/close`, { method: "PATCH" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setActionError(body.error ?? "Failed to close room.");
        setClosingRoom(false);
        return;
      }
      setConfirmCloseRoom(false);
      setClosingRoom(false);
      router.push(`/room/${room.code}/summary`);
    } catch {
      setActionError("Network error while closing room.");
      setClosingRoom(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD]">
      {/* Sticky Host Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <CampusPulseLogo size="sm" showText={false} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate font-display text-sm font-bold text-slate-900 sm:text-base">
                  {room.name}
                </h1>
                <span className="hidden md:inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold tracking-wider text-indigo-700 border border-indigo-200 shrink-0">
                  {formatRoomCode(room.code)}
                </span>
              </div>
              <p className="hidden sm:block truncate text-xs text-slate-500">
                Host Dashboard · {room.hostName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isClosed ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                <Lock className="h-3 w-3" />
                Closed
              </span>
            ) : (
              <ConnectionBadge state={connection} />
            )}

            <Link
              href={`/host/${room.code}/qr`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap"
            >
              <QrCode className="h-3.5 w-3.5 text-indigo-600" />
              QR Screen
            </Link>

            <Link
              href={`/host/${room.code}/reactions`}
              className="hidden md:inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap"
            >
              <Flame className="h-3.5 w-3.5 text-rose-500" />
              Reaction Wall
            </Link>

            {isClosed ? (
              <Link
                href={`/room/${room.code}/summary`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700 whitespace-nowrap"
              >
                Summary
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCloseRoom(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 whitespace-nowrap"
              >
                <Power className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Close Room</span>
                <span className="sm:hidden">End</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {actionError && (
          <div
            role="alert"
            className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {actionError}
          </div>
        )}

        {isClosed && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-amber-900">
              <CheckCircle2 className="h-5 w-5 text-amber-600 shrink-0" />
              This room is closed. Participants can no longer join, vote, or react.
            </div>
            <Link
              href={`/room/${room.code}/summary`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Open Room Summary
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* KPI Strip */}
        <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <div className="card-elevated rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Online Now</span>
              <Users className="h-4 w-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                {stats.onlineCount}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                / {stats.totalParticipants} joined
              </span>
            </div>
          </div>

          <div className="card-elevated rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Polls Run</span>
              <BarChart3 className="h-4 w-4 text-indigo-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                {stats.totalPolls}
              </span>
              <span className="text-xs text-slate-400">
                {activePoll ? "1 live" : "none active"}
              </span>
            </div>
          </div>

          <div className="card-elevated rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total Votes</span>
              <CheckCircle2 className="h-4 w-4 text-sky-500" />
            </div>
            <div className="mt-2 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
              {stats.totalVotes}
            </div>
          </div>

          <div className="card-elevated rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Total Activity</span>
              <Activity className="h-4 w-4 text-rose-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                {stats.totalActivity}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                {stats.totalReactions} reactions
              </span>
            </div>
          </div>
        </div>

        {/* Main 12-col Grid */}
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Stage: Active Poll + History */}
          <div className="space-y-6 lg:col-span-8">
            <section className="card-stage rounded-3xl p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {activePoll ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 border border-emerald-200">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                      Live Poll
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-slate-600">
                      Poll Stage
                    </span>
                  )}
                  {activePoll && (
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      {activePoll.totalVotes}{" "}
                      {activePoll.totalVotes === 1 ? "vote" : "votes"} received
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {activePoll && !isClosed && (
                    <button
                      type="button"
                      disabled={closingPollId === activePoll.id}
                      onClick={() => handleClosePoll(activePoll.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
                    >
                      {closingPollId === activePoll.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Square className="h-3.5 w-3.5 fill-current text-rose-500" />
                      )}
                      Close Poll
                    </button>
                  )}
                  {!isClosed && (
                    <button
                      type="button"
                      onClick={() => setPollModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      New Poll
                    </button>
                  )}
                </div>
              </div>

              {activePoll ? (
                <div className="mt-5">
                  <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                    {activePoll.question}
                  </h2>
                  <p className="mt-1.5 text-xs text-slate-500">
                    Results update instantaneously as participants vote on their devices.
                  </p>
                  <div className="mt-6">
                    <PollResultsBars poll={activePoll} variant="stage" showWinner />
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600">
                    <BarChart3 className="h-6 w-6" />
                  </div>
                  <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
                    No active poll right now
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-slate-500">
                    {isClosed
                      ? "This session has ended. Review past poll results below."
                      : "Launch a question and every connected participant’s screen will switch to it instantly."}
                  </p>
                  {!isClosed && (
                    <button
                      type="button"
                      onClick={() => setPollModalOpen(true)}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
                    >
                      <Plus className="h-4 w-4" />
                      Create First Poll
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Past Polls */}
            <section className="card-elevated rounded-3xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Poll history
                </h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  {pastPolls.length}
                </span>
              </div>

              {pastPolls.length === 0 ? (
                <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
                  Closed polls and their final results will appear here.
                </p>
              ) : (
                <div className="mt-4 space-y-5">
                  {pastPolls.map((poll) => (
                    <div
                      key={poll.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="font-display text-base font-bold text-slate-900">
                          {poll.question}
                        </h4>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                          Closed · {poll.totalVotes}{" "}
                          {poll.totalVotes === 1 ? "vote" : "votes"}
                        </span>
                      </div>
                      <div className="mt-3.5">
                        <PollResultsBars poll={poll} variant="compact" showWinner />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Sidebar: QR, Reaction Wall, Participants */}
          <div className="space-y-6 lg:col-span-4">
            {/* Join QR Card */}
            <section className="card-elevated rounded-3xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Invite audience
                </h3>
                <Link
                  href={`/host/${room.code}/qr`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Fullscreen
                </Link>
              </div>

              <div className="mt-4 flex items-center gap-4">
                <div className="shrink-0 rounded-2xl border border-slate-200 bg-white p-2.5">
                  <QRCodeSVG
                    value={joinUrl}
                    size={104}
                    level="M"
                    fgColor="#0F172A"
                    bgColor="#FFFFFF"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                    Room Code
                  </p>
                  <p className="mt-0.5 font-mono text-2xl font-extrabold tracking-wider text-indigo-600">
                    {formatRoomCode(room.code)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Scan QR or visit <span className="font-mono">/join</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <CopyButton text={room.code} label="Code" />
                    <CopyButton text={joinUrl} label="Link" />
                  </div>
                </div>
              </div>
            </section>

            {/* Live Reaction Wall Mini-Stage */}
            <section className="card-elevated relative overflow-hidden rounded-3xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 font-display text-base font-bold text-slate-900">
                  <Flame className="h-4 w-4 text-rose-500" />
                  Live Reaction Wall
                </h3>
                <Link
                  href={`/host/${room.code}/reactions`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Expand
                </Link>
              </div>

              <div className="relative mt-3 h-36 overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-b from-indigo-50/40 via-white to-rose-50/40">
                <FloatingReactionsOverlay items={floating} showNames />
                {floating.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center px-4 text-center">
                    <p className="text-2xl">🔥 👏 💡</p>
                    <p className="mt-1 text-xs font-medium text-slate-400">
                      Reactions float up here in real time
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3">
                <ReactionTallyGrid counts={reactionCounts} size="sm" />
              </div>

              {recentReactions.length > 0 && (
                <div className="mt-3 flex items-center gap-2 overflow-hidden rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <span className="text-base leading-none">{recentReactions[0].emoji}</span>
                  <span className="truncate">
                    <strong className="font-semibold text-slate-800">
                      {recentReactions[0].participantName}
                    </strong>{" "}
                    reacted {formatRelativeTime(recentReactions[0].createdAt)}
                  </span>
                </div>
              )}
            </section>

            {/* Participants Roster */}
            <section className="card-elevated rounded-3xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-slate-900">
                  Participants
                </h3>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200 tabular-nums">
                  {stats.onlineCount} online
                </span>
              </div>

              {participants.length === 0 ? (
                <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
                  Waiting for the first participant to scan the QR or enter{" "}
                  <span className="font-mono font-bold text-slate-700">
                    {formatRoomCode(room.code)}
                  </span>
                  .
                </p>
              ) : (
                <ul className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
                  {participants.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-slate-50"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <AvatarBadge
                          name={p.displayName}
                          color={p.avatarColor}
                          size="sm"
                          showOnline
                          isOnline={p.isConnected}
                        />
                        <span className="truncate text-sm font-medium text-slate-800">
                          {p.displayName}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] font-medium text-slate-400">
                        {p.isConnected ? "Online" : "Away"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </main>

      <CreatePollModal
        roomCode={room.code}
        open={pollModalOpen}
        onClose={() => setPollModalOpen(false)}
        hasActivePoll={Boolean(activePoll)}
      />

      {/* Close Room Confirmation Modal */}
      {confirmCloseRoom && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="animate-pop-in w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <Power className="h-5 w-5" />
            </div>
            <h2 className="mt-3 font-display text-xl font-bold text-slate-900">
              Close this live room?
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Any open poll will close immediately and all connected participants will be
              taken to the Room Summary screen.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={closingRoom}
                onClick={() => setConfirmCloseRoom(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Keep Open
              </button>
              <button
                type="button"
                disabled={closingRoom}
                onClick={handleCloseRoom}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {closingRoom && <Loader2 className="h-4 w-4 animate-spin" />}
                Close Room
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
