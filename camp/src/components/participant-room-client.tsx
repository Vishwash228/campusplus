"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Flame,
  Loader2,
  LogOut,
  Radio,
  Users,
} from "lucide-react";
import { AvatarBadge, CampusPulseLogo, ConnectionBadge } from "@/components/brand";
import { PollResultsBars } from "@/components/poll-results";
import { FloatingReactionsOverlay } from "@/components/reaction-stage";
import { useRoomStream } from "@/hooks/use-room-stream";
import { ALLOWED_EMOJIS, EMOJI_LABELS, type AllowedEmoji } from "@/lib/constants";
import type { PollDTO, RoomSnapshotDTO } from "@/lib/types";
import { cn, formatRoomCode } from "@/lib/utils";

type TabKey = "live" | "results" | "people";

export function ParticipantRoomClient({
  initialSnapshot,
}: {
  initialSnapshot: RoomSnapshotDTO;
}) {
  const router = useRouter();
  const code = initialSnapshot.room.code;
  const {
    snapshot,
    connection,
    floating,
    spawnFloating,
    recordLocalVote,
  } = useRoomStream(code, initialSnapshot);

  const [tab, setTab] = useState<TabKey>("live");
  const [votingOptionId, setVotingOptionId] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);
  const [reactionError, setReactionError] = useState<string | null>(null);
  const [pressedEmoji, setPressedEmoji] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  const data = snapshot ?? initialSnapshot;
  const { room, participants, polls, activePoll, reactionCounts, stats, viewer } = data;
  const isClosed = room.status === "CLOSED";

  // Redirect to summary when host closes the room in real time
  useEffect(() => {
    if (isClosed) {
      const t = setTimeout(() => {
        router.push(`/room/${room.code}/summary`);
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [isClosed, room.code, router]);

  // Auto-switch back to Live tab whenever a brand new poll opens
  const activePollId = activePoll?.id ?? null;
  const [seenPollId, setSeenPollId] = useState<string | null>(activePollId);
  if (activePollId !== seenPollId) {
    setSeenPollId(activePollId);
    if (activePollId) {
      setVoteError(null);
      setTab("live");
    }
  }

  const myVoteForActive = activePoll ? viewer.myVotes[activePoll.id] ?? null : null;
  const closedPolls = polls.filter((p) => p.status === "CLOSED");

  const handleVote = async (poll: PollDTO, optionId: string) => {
    if (votingOptionId || viewer.myVotes[poll.id]) return;
    setVoteError(null);
    setVotingOptionId(optionId);
    try {
      const res = await fetch(`/api/rooms/${room.code}/polls/${poll.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        poll?: PollDTO;
        selectedOptionId?: string;
        existingOptionId?: string;
        error?: string;
      };
      if (!res.ok) {
        if (res.status === 409 && body.existingOptionId) {
          recordLocalVote(poll.id, body.existingOptionId);
        }
        setVoteError(body.error ?? "Could not submit vote.");
        return;
      }
      recordLocalVote(poll.id, body.selectedOptionId ?? optionId, body.poll);
    } catch {
      setVoteError("Network error while sending vote. Please try again.");
    } finally {
      setVotingOptionId(null);
    }
  };

  const handleReact = async (emoji: AllowedEmoji) => {
    if (isClosed) return;
    setReactionError(null);
    setPressedEmoji(emoji);
    setTimeout(() => setPressedEmoji((cur) => (cur === emoji ? null : cur)), 180);

    try {
      const res = await fetch(`/api/rooms/${room.code}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ emoji }),
      });
      const body = (await res.json().catch(() => ({}))) as {
        reaction?: { id: string; emoji: string; participantName: string };
        error?: string;
      };
      if (!res.ok) {
        setReactionError(body.error ?? "Could not send reaction.");
        return;
      }
      if (body.reaction) {
        spawnFloating(body.reaction.emoji, body.reaction.id, body.reaction.participantName);
      }
    } catch {
      setReactionError("Connection hiccup — reaction not sent.");
    }
  };

  const handleLeave = async () => {
    setLeaving(true);
    try {
      await fetch(`/api/rooms/${room.code}/leave`, { method: "POST" });
    } finally {
      router.push("/");
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col bg-[#FAFBFD] bg-stage-glow pb-28">
      {/* Floating reaction bursts over viewport */}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-20 mx-auto h-72 max-w-lg">
        <FloatingReactionsOverlay items={floating} />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-xl items-center justify-between gap-2 px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <CampusPulseLogo size="sm" showText={false} />
            <div className="min-w-0">
              <h1 className="truncate font-display text-sm font-bold text-slate-900">
                {room.name}
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="font-mono font-semibold text-indigo-600">
                  {formatRoomCode(room.code)}
                </span>
                <span>·</span>
                <span className="tabular-nums">{stats.onlineCount} online</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ConnectionBadge state={connection} />
            <button
              type="button"
              onClick={handleLeave}
              disabled={leaving}
              title="Leave room"
              aria-label="Leave room"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
            >
              {leaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-4">
        {/* Room Closed Transition Banner */}
        {isClosed && (
          <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
            <p className="font-display text-base font-bold text-amber-900">
              The host has ended this session
            </p>
            <p className="mt-1 text-xs text-amber-700">
              Taking you to the final Room Summary…
            </p>
            <Link
              href={`/room/${room.code}/summary`}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Open Summary Now
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Segmented Switcher */}
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
          {(
            [
              { key: "live", label: "Live", icon: Radio },
              { key: "results", label: `Results (${polls.length})`, icon: BarChart3 },
              { key: "people", label: `People (${stats.totalParticipants})`, icon: Users },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={cn(
                "inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition whitespace-nowrap",
                tab === item.key
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          ))}
        </div>

        {/* LIVE TAB */}
        {tab === "live" && (
          <div className="space-y-4">
            {activePoll ? (
              <section className="card-stage animate-pop-in rounded-3xl p-5 sm:p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    Live Poll
                  </span>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    {activePoll.totalVotes}{" "}
                    {activePoll.totalVotes === 1 ? "vote" : "votes"}
                  </span>
                </div>

                <h2 className="mt-3.5 font-display text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl">
                  {activePoll.question}
                </h2>

                {!myVoteForActive ? (
                  <div className="mt-5 space-y-2.5">
                    <p className="text-xs font-medium text-slate-500">
                      Tap an option to cast your vote (one vote per poll).
                    </p>
                    {activePoll.options.map((opt, idx) => {
                      const isThisVoting = votingOptionId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(votingOptionId) || isClosed}
                          onClick={() => handleVote(activePoll, opt.id)}
                          className="group flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-left transition hover:border-indigo-500 hover:bg-indigo-50/40 active:scale-[0.99] disabled:opacity-60"
                        >
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 font-mono text-xs font-bold text-slate-700 transition group-hover:bg-indigo-600 group-hover:text-white">
                            {isThisVoting ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              String.fromCharCode(65 + idx)
                            )}
                          </span>
                          <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900 sm:text-base">
                            {opt.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-5">
                    <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Vote recorded — watching live results
                    </div>
                    <PollResultsBars
                      poll={activePoll}
                      selectedOptionId={myVoteForActive}
                      showWinner
                    />
                  </div>
                )}

                {voteError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    {voteError}
                  </p>
                )}
              </section>
            ) : (
              /* Participant Waiting Screen */
              <section className="card-stage animate-pop-in rounded-3xl p-6 text-center sm:p-8">
                <div className="relative mx-auto h-44 w-44 overflow-hidden rounded-3xl">
                  <Image
                    src="/images/empty-waiting.png"
                    alt="Waiting for the host to launch a live poll"
                    fill
                    sizes="176px"
                    className="object-contain"
                  />
                </div>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  You’re in, {viewer.participant?.displayName ?? "friend"}!
                </span>
                <h2 className="mt-3 font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
                  Waiting for the next live poll…
                </h2>
                <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-slate-600">
                  Keep this screen open — when{" "}
                  <span className="font-semibold text-slate-800">{room.hostName}</span>{" "}
                  starts a poll, it will pop up right here automatically.
                </p>

                {room.description && (
                  <div className="mt-5 rounded-2xl bg-slate-50 px-4 py-3 text-left text-xs leading-relaxed text-slate-600">
                    <span className="font-semibold text-slate-800">About this room: </span>
                    {room.description}
                  </div>
                )}

                {/* Avatar stack */}
                {participants.length > 0 && (
                  <div className="mt-5 flex items-center justify-center gap-2">
                    <div className="flex -space-x-2">
                      {participants.slice(0, 6).map((p) => (
                        <AvatarBadge
                          key={p.id}
                          name={p.displayName}
                          color={p.avatarColor}
                          size="sm"
                        />
                      ))}
                    </div>
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {stats.onlineCount} here with you
                    </span>
                  </div>
                )}
              </section>
            )}

            {/* Quick Live Activity Card */}
            <div className="card-elevated flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                <Flame className="h-4 w-4 text-rose-500" />
                Room reactions
              </span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">
                {stats.totalReactions} sent · {stats.totalVotes} votes
              </span>
            </div>
          </div>
        )}

        {/* RESULTS TAB */}
        {tab === "results" && (
          <div className="space-y-4">
            {polls.length === 0 ? (
              <div className="card-elevated rounded-3xl p-8 text-center">
                <BarChart3 className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-3 text-sm font-semibold text-slate-700">
                  No polls yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Poll results will appear here once the host launches a question.
                </p>
              </div>
            ) : (
              <>
                {activePoll && (
                  <div className="card-elevated rounded-3xl p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-700 border border-emerald-200">
                        Open Now
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {activePoll.totalVotes} votes
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                      {activePoll.question}
                    </h3>
                    <div className="mt-3">
                      <PollResultsBars
                        poll={activePoll}
                        selectedOptionId={viewer.myVotes[activePoll.id]}
                        variant="compact"
                        showWinner
                      />
                    </div>
                  </div>
                )}

                {closedPolls.map((poll) => (
                  <div key={poll.id} className="card-elevated rounded-3xl p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-600">
                        Closed
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {poll.totalVotes} votes
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-slate-900">
                      {poll.question}
                    </h3>
                    <div className="mt-3">
                      <PollResultsBars
                        poll={poll}
                        selectedOptionId={viewer.myVotes[poll.id]}
                        variant="compact"
                        showWinner
                      />
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}

        {/* PEOPLE TAB */}
        {tab === "people" && (
          <section className="card-elevated rounded-3xl p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                In this room
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200 tabular-nums">
                {stats.onlineCount} online / {stats.totalParticipants} total
              </span>
            </div>

            <div className="mt-3 rounded-2xl bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-900">
              Host: <strong className="font-semibold">{room.hostName}</strong>
            </div>

            <ul className="mt-3 divide-y divide-slate-100">
              {participants.map((p) => {
                const isMe = viewer.participant?.id === p.id;
                return (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-3">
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
                      {isMe && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          You
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">
                      {p.isConnected ? "Online" : "Away"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>

      {/* Persistent Floating Bottom Reaction Dock */}
      <div className="fixed inset-x-0 bottom-0 z-30 px-3 pb-4 pt-2 pointer-events-none">
        <div className="mx-auto max-w-md pointer-events-auto">
          {reactionError && (
            <p className="mb-1.5 rounded-full bg-slate-900/90 px-3 py-1 text-center text-[11px] font-medium text-white">
              {reactionError}
            </p>
          )}
          <div className="flex items-center justify-between gap-1 rounded-full border border-slate-200/90 bg-white/95 px-2.5 py-2 shadow-xl shadow-slate-900/10 backdrop-blur-md">
            {ALLOWED_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                disabled={isClosed}
                onClick={() => handleReact(emoji)}
                aria-label={`Send ${EMOJI_LABELS[emoji]} reaction`}
                className={cn(
                  "relative flex h-12 flex-1 flex-col items-center justify-center rounded-full transition hover:bg-slate-100 active:scale-90 disabled:opacity-40",
                  pressedEmoji === emoji && "scale-125 bg-indigo-50"
                )}
              >
                <span className="text-2xl leading-none">{emoji}</span>
                <span className="mt-0.5 font-mono text-[9px] font-bold text-slate-400 tabular-nums">
                  {reactionCounts[emoji] ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
