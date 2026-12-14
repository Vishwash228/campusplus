import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  Trophy,
  Users,
} from "lucide-react";
import { AvatarBadge, CampusPulseLogo } from "@/components/brand";
import { PollResultsBars } from "@/components/poll-results";
import { ReactionTallyGrid } from "@/components/reaction-stage";
import { ALLOWED_EMOJIS, EMOJI_LABELS, type AllowedEmoji } from "@/lib/constants";
import { findRoomByCode, getRoomSnapshot } from "@/lib/room-service";
import { formatDuration, formatRoomCode } from "@/lib/utils";
import { roomCodeSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function RoomSummaryPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  if (!roomCodeSchema.safeParse(code).success) notFound();

  const room = await findRoomByCode(code);
  if (!room) notFound();

  const snapshot = await getRoomSnapshot(room);
  const { stats, polls, reactionCounts, participants, viewer } = snapshot;
  const isClosed = room.status === "CLOSED";

  const topEmoji: AllowedEmoji | null =
    stats.totalReactions > 0
      ? ALLOWED_EMOJIS.reduce((best, cur) =>
          (reactionCounts[cur] ?? 0) > (reactionCounts[best] ?? 0) ? cur : best
        )
      : null;

  return (
    <div className="min-h-screen bg-[#FAFBFD] bg-stage-glow">
      <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <CampusPulseLogo />
          <div className="flex items-center gap-2">
            {!isClosed && viewer.isHost && (
              <Link
                href={`/host/${room.code}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Host
              </Link>
            )}
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              New Room
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-12">
        {/* Hero Recap */}
        <section className="card-stage rounded-3xl p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={
                isClosed
                  ? "inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700 border border-indigo-200"
                  : "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700 border border-emerald-200"
              }
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isClosed ? "Session Summary" : "Live Snapshot"}
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-700">
              {formatRoomCode(room.code)}
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              Duration: {formatDuration(snapshot.room.createdAt, snapshot.room.closedAt)}
            </span>
          </div>

          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            {room.name}
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Hosted by {room.hostName}
          </p>
          {room.description && (
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
              {room.description}
            </p>
          )}

          {/* KPI Grid */}
          <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Users className="h-4 w-4 text-emerald-500" />
                Participants
              </div>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                {stats.totalParticipants}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <BarChart3 className="h-4 w-4 text-indigo-500" />
                Polls Run
              </div>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                {stats.totalPolls}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-sky-500" />
                Total Votes
              </div>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                {stats.totalVotes}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Activity className="h-4 w-4 text-rose-500" />
                Total Activity
              </div>
              <p className="mt-1.5 font-mono text-3xl font-extrabold text-slate-900 tabular-nums">
                {stats.totalActivity}
              </p>
            </div>
          </div>
        </section>

        {/* Reaction Breakdown */}
        <section className="card-elevated rounded-3xl p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
                <Flame className="h-5 w-5 text-rose-500" />
                Reaction Wall Recap
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {stats.totalReactions} total emoji reactions sent during the session
              </p>
            </div>
            {topEmoji && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
                <Trophy className="h-4 w-4 text-amber-600" />
                Crowd favorite: <span className="text-lg leading-none">{topEmoji}</span>{" "}
                {EMOJI_LABELS[topEmoji]} ({reactionCounts[topEmoji]})
              </div>
            )}
          </div>
          <div className="mt-5">
            <ReactionTallyGrid counts={reactionCounts} size="lg" />
          </div>
        </section>

        {/* Final Poll Results */}
        <section className="card-elevated rounded-3xl p-6 sm:p-7">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Poll Results ({polls.length})
          </h2>
          {polls.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-slate-50 py-8 text-center text-sm text-slate-500">
              No polls were launched during this session.
            </p>
          ) : (
            <div className="mt-5 space-y-5">
              {polls.map((poll, idx) => (
                <div
                  key={poll.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold uppercase text-indigo-600">
                      Poll #{polls.length - idx}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
                      {poll.totalVotes} {poll.totalVotes === 1 ? "vote" : "votes"}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                    {poll.question}
                  </h3>
                  <div className="mt-4">
                    <PollResultsBars
                      poll={poll}
                      selectedOptionId={viewer.myVotes[poll.id]}
                      showWinner
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Attendees */}
        <section className="card-elevated rounded-3xl p-6 sm:p-7">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Participants ({participants.length})
          </h2>
          {participants.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No participants joined.</p>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              {participants.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pr-3.5 pl-1.5 text-xs font-semibold text-slate-700"
                >
                  <AvatarBadge name={p.displayName} color={p.avatarColor} size="xs" />
                  {p.displayName}
                </span>
              ))}
            </div>
          )}
        </section>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <Link
            href="/create"
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Host Another Room
          </Link>
        </div>
      </main>
    </div>
  );
}
