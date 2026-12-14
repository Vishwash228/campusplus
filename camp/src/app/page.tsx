import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Flame,
  QrCode,
  Radio,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { CampusPulseLogo } from "@/components/brand";
import { SplashOverlay } from "@/components/splash-overlay";
import { DemoHostButton, QuickJoinBar } from "@/components/welcome-actions";
import { getShowcaseRooms } from "@/lib/room-service";
import type { PublicRoomCardDTO } from "@/lib/types";
import { formatRoomCode } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function WelcomePage() {
  let showcaseRooms: PublicRoomCardDTO[] = [];
  try {
    showcaseRooms = await getShowcaseRooms();
  } catch {
    showcaseRooms = [];
  }

  const features = [
    {
      icon: Radio,
      title: "Create Live Room",
      desc: "Spin up a classroom or event room in seconds with a unique 6-digit code and instant QR.",
      accent: "bg-indigo-50 text-indigo-600",
    },
    {
      icon: QrCode,
      title: "Scan or Enter Code",
      desc: "Participants join from any phone or laptop — no app download or signup wall required.",
      accent: "bg-emerald-50 text-emerald-600",
    },
    {
      icon: BarChart3,
      title: "Real-Time Live Polling",
      desc: "Launch multiple-choice questions with server-enforced single voting and instant result bars.",
      accent: "bg-sky-50 text-sky-600",
    },
    {
      icon: Flame,
      title: "Live Reaction Wall",
      desc: "Tap emoji reactions to send floating bursts onto the host stage and track crowd energy.",
      accent: "bg-rose-50 text-rose-600",
    },
  ];

  const steps = [
    {
      num: "01",
      title: "Host opens a room",
      desc: "On Device 1 (laptop or projector), create an event and display the fullscreen QR screen.",
    },
    {
      num: "02",
      title: "Audience scans & joins",
      desc: "On Device 2 (any phone), scan the QR code or enter the 6-digit code with a display name.",
    },
    {
      num: "03",
      title: "Everything syncs live",
      desc: "Votes, percentages, presence, and emoji reactions stream instantly via PostgreSQL + SSE.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBFD] bg-stage-glow">
      <SplashOverlay />

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <CampusPulseLogo />
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/guide"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4" />
              Demo Guide
            </Link>
            <Link
              href="/join"
              className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap"
            >
              Join Room
            </Link>
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 whitespace-nowrap"
            >
              Host a Room
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 pt-10 pb-14 sm:px-6 sm:pt-16 sm:pb-20">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                HackBriven × Here, Together Track
              </div>

              <h1 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
                Bring every room{" "}
                <span className="text-indigo-600">to life,</span> together.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Connect classrooms, seminars, workshops, and conferences in real time.
                Create a live room, share a QR or 6-digit code, and watch polls and
                emoji reactions update across every device in the room.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/create"
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99]"
                >
                  Create Live Room
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/join"
                  className="inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-base font-semibold text-slate-800 transition hover:bg-slate-50"
                >
                  <QrCode className="h-4 w-4 text-indigo-600" />
                  Join with QR / Code
                </Link>
              </div>

              <div className="pt-2">
                <QuickJoinBar />
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs font-medium text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Instant multi-device SSE sync
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  PostgreSQL-backed votes
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  No duplicate voting
                </span>
              </div>
            </div>

            {/* Hero Visual */}
            <div className="lg:col-span-6">
              <div className="relative mx-auto max-w-xl">
                <div className="card-stage relative overflow-hidden rounded-3xl p-2.5">
                  <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-slate-100">
                    <Image
                      src="/images/hero-campus.png"
                      alt="Students participating together in a live interactive campus seminar"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 560px"
                      className="object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-900/55 via-slate-900/10 to-transparent" />

                    {/* Top-left live pill */}
                    <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-900 shadow-sm backdrop-blur-sm">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                      </span>
                      <span>LIVE ROOM</span>
                      <span className="font-mono text-indigo-600">482 910</span>
                    </div>

                    {/* Bottom overlay live pulse bar */}
                    <div className="absolute inset-x-3.5 bottom-3.5 rounded-2xl bg-white/95 p-3.5 shadow-lg backdrop-blur-md">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                        <span className="inline-flex items-center gap-1.5 text-indigo-600">
                          <Zap className="h-3.5 w-3.5" />
                          Real-time Poll Sync
                        </span>
                        <span className="tabular-nums">Instant across devices</span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900">
                        Which feature makes a live classroom feel most engaging?
                      </p>
                      <div className="mt-2.5 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full w-[58%] rounded-full bg-indigo-600" />
                          </div>
                          <span className="w-24 truncate font-medium text-slate-700">Live polls</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full w-[34%] rounded-full bg-emerald-500" />
                          </div>
                          <span className="w-24 truncate font-medium text-slate-700">Reaction wall</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating reaction badge */}
                <div className="hidden sm:flex absolute -top-3 -right-3 items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 shadow-lg">
                  <span>🔥</span>
                  <span>👏</span>
                  <span>💡</span>
                  <span className="ml-1 font-mono text-xs text-rose-600">LIVE</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Demo Rooms from PostgreSQL */}
        {showcaseRooms.length > 0 && (
          <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                  Try it right now
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Interactive demo rooms
                </h2>
              </div>
              <p className="text-sm text-slate-500">
                Open the host stage on one device and join as a participant on another.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {showcaseRooms.map((room) => {
                const isActive = room.status === "ACTIVE";
                return (
                  <div
                    key={room.code}
                    className="card-elevated flex flex-col justify-between rounded-3xl p-6 transition hover:border-indigo-200"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={
                            isActive
                              ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200"
                              : "inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 border border-slate-200"
                          }
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {isActive ? "ACTIVE ROOM" : "SESSION ENDED"}
                        </span>
                        <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-slate-800">
                          {formatRoomCode(room.code)}
                        </span>
                      </div>

                      <h3 className="mt-3.5 font-display text-xl font-bold text-slate-900">
                        {room.name}
                      </h3>
                      <p className="mt-1 text-xs font-medium text-slate-500">
                        Hosted by {room.hostName}
                      </p>
                      <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                        {room.description}
                      </p>
                    </div>

                    <div className="mt-5 space-y-4">
                      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs font-semibold text-slate-600 tabular-nums">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-indigo-500" />
                          {room.participantCount} joined
                          {isActive && ` (${room.onlineCount} online)`}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <BarChart3 className="h-3.5 w-3.5 text-sky-500" />
                          {room.pollCount} polls · {room.voteCount} votes
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Flame className="h-3.5 w-3.5 text-rose-500" />
                          {room.reactionCount} reactions
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {isActive ? (
                          <>
                            <Link
                              href={`/join?code=${room.code}`}
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 whitespace-nowrap"
                            >
                              Join as Participant
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                            <DemoHostButton code={room.code} />
                          </>
                        ) : (
                          <Link
                            href={`/room/${room.code}/summary`}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 whitespace-nowrap"
                          >
                            View Room Summary
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 4 Core MVP Features */}
        <section className="border-y border-slate-200/80 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                Core MVP Features
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                Everything a live room needs — nothing extra.
              </h2>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {features.map((f) => (
                <div
                  key={f.title}
                  className="rounded-2xl border border-slate-200 bg-[#FAFBFD] p-6 transition hover:border-indigo-200 hover:bg-white"
                >
                  <div
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${f.accent}`}
                  >
                    <f.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
                    {f.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How Two Devices Communicate */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="card-elevated rounded-3xl p-8 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-600">
                  Built for two+ devices
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  How the live experience works
                </h2>
              </div>
              <Link
                href="/guide"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Read the 3-min demo script & architecture
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {steps.map((s) => (
                <div key={s.num} className="rounded-2xl bg-slate-50 p-5 border border-slate-100">
                  <span className="font-mono text-xs font-bold text-indigo-600">
                    STEP {s.num}
                  </span>
                  <h3 className="mt-2 font-display text-lg font-bold text-slate-900">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:px-6">
          <div className="flex items-center gap-2.5">
            <CampusPulseLogo size="sm" />
            <span>· Here, Together Hackathon MVP</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/create" className="hover:text-slate-900">
              Create Room
            </Link>
            <Link href="/join" className="hover:text-slate-900">
              Join Room
            </Link>
            <Link href="/guide" className="hover:text-slate-900">
              Mentor & Demo Guide
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
