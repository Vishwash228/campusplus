import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Database,
  HelpCircle,
  Layers,
  Radio,
  ShieldCheck,
} from "lucide-react";
import { CampusPulseLogo } from "@/components/brand";

export default function GuidePage() {
  const demoSteps = [
    {
      time: "0:00 – 0:25",
      title: "The Hook & Problem",
      script:
        "“In classrooms and campus events, 100 people sit in the same room yet stay silent on their phones. CampusPulse turns those devices into one shared live stage — Here, Together.”",
    },
    {
      time: "0:25 – 0:55",
      title: "Host Creates Room (Device 1 — Laptop)",
      script:
        "Click Host a Room, pick the Hackathon Pitch template, launch the room, and tap QR Screen so the projector shows the huge QR code and 6-digit code.",
    },
    {
      time: "0:55 – 1:25",
      title: "Participant Joins (Device 2 — Phone)",
      script:
        "Scan the QR code from your phone (or open /join and type the 6 digits). Enter your display name and join. Point out your avatar popping onto the host screen immediately!",
    },
    {
      time: "1:25 – 2:05",
      title: "Live Poll & Instant Vote Sync",
      script:
        "On the laptop, click New Poll and launch a question. Show it appearing automatically on the phone. Tap an option — watch the percentage bar animate live on the laptop. Mention that voting twice is blocked by a PostgreSQL unique constraint.",
    },
    {
      time: "2:05 – 2:35",
      title: "Live Reaction Wall",
      script:
        "Open the Reaction Wall on the laptop and tap 🔥 👏 💡 rapidly on the phone. Floating emojis burst upward with your name while total crowd activity increments in real time.",
    },
    {
      time: "2:35 – 3:00",
      title: "Close Room & Summary",
      script:
        "Click Close Room on the laptop. Both devices smoothly land on the Room Summary recap with final poll winners, crowd-favorite emoji, and total activity.",
    },
  ];

  const models = [
    ["live_rooms", "Unique 6-digit code, event name/description, host_token_hash, ACTIVE/CLOSED status, timestamps."],
    ["room_participants", "Display name, avatar color, hashed session token, is_connected presence, last_seen_at."],
    ["polls", "Question text, OPEN/CLOSED status, linked to room_id with cascade delete."],
    ["poll_options", "Ordered answer choices (2–6 per poll) linked to poll_id."],
    ["poll_votes", "One row per vote with UNIQUE(poll_id, participant_id) enforced in PostgreSQL."],
    ["room_reactions", "Allowlisted emoji (🔥 👏 ❤️ 💡 🎉 🤯), participant_id, room_id, created_at."],
  ];

  const stackMap = [
    ["UI & Screens (11 screens)", "Next.js App Router + Tailwind CSS", "Flutter widgets (campuspulse_flutter)"],
    ["Client State", "React hooks + useRoomStream()", "Riverpod AsyncNotifier / StreamProvider"],
    ["Backend Endpoints", "Next.js Route Handlers (/api/rooms/**)", "Serverpod 4 Endpoints (campuspulse_server)"],
    ["Real-Time Streaming", "Server-Sent Events + PG LISTEN/NOTIFY", "Serverpod Streaming (Stream<T> endpoints)"],
    ["Database & ORM", "PostgreSQL + Drizzle ORM", "PostgreSQL + Serverpod ORM & migrations"],
    ["Auth & Permissions", "HttpOnly SHA-256 hashed room tokens", "Serverpod session / signed host token"],
  ];

  const qa = [
    {
      q: "How do you prevent a student from voting twice?",
      a: "Two layers: the server verifies the participant’s HttpOnly session token and checks for an existing vote, AND PostgreSQL enforces a UNIQUE(poll_id, participant_id) index so even simultaneous requests return 409 Conflict.",
    },
    {
      q: "Is the real-time update genuinely cross-device or simulated?",
      a: "100% genuine. Every mutation writes to PostgreSQL and publishes a room event over an in-process EventEmitter plus PostgreSQL NOTIFY/LISTEN, streaming instantaneously to every connected browser via Server-Sent Events (SSE).",
    },
    {
      q: "What happens when a participant loses Wi-Fi or closes their tab?",
      a: "The SSE stream detects disconnect, waits a short 4-second grace window (so page refreshes don’t flicker), marks is_connected = false, and broadcasts participant_left. On reconnect, EventSource automatically re-opens and syncs a fresh authoritative snapshot.",
    },
    {
      q: "Can someone else close my room or launch a poll?",
      a: "No. Creating a room mints a 32-byte random host secret stored as a SHA-256 hash in PostgreSQL and placed in an HttpOnly cookie. All host endpoints verify it with crypto.timingSafeEqual and return 403 Forbidden otherwise.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAFBFD] bg-stage-glow">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <CampusPulseLogo />
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
            <Link
              href="/create"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Try Live
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-700">
            Hackathon Mentor & Demo Guide
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            CampusPulse — Architecture & 3-Minute Demo
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Everything you need to explain, demo, and defend CampusPulse to hackathon
            judges — written in simple, beginner-friendly language.{" "}
            <span className="text-slate-500">
              (Seedha baat: laptop pe Host kholo, phone pe QR scan karo, aur live magic
              dikhao!)
            </span>
          </p>
        </div>

        {/* 3-Minute Demo Script */}
        <section className="card-elevated rounded-3xl p-6 sm:p-8">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <Clock className="h-5 w-5 text-indigo-600" />
            3-Minute Live Demo Script
          </h2>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {demoSteps.map((s) => (
              <div
                key={s.time}
                className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <span className="font-mono text-xs font-bold text-indigo-600">
                  {s.time}
                </span>
                <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                  {s.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.script}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How Real-Time Works */}
        <section className="card-elevated rounded-3xl p-6 sm:p-8">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <Radio className="h-5 w-5 text-emerald-600" />
            How Two Devices Communicate in Real Time
          </h2>
          <div className="mt-4 rounded-2xl bg-slate-900 p-5 font-mono text-xs leading-relaxed text-slate-100 overflow-x-auto">
            <pre>{`Phone (Participant)                 Server + PostgreSQL                Laptop (Host)
───────────────────                 ───────────────────                ─────────────
1. POST /api/rooms/482910/join  ──► INSERT room_participants
                                    pg_notify('campuspulse_room_events') ──► SSE: participant_joined
2. Opens EventSource /stream    ◄── Initial snapshot (room, polls, counts)
                                ◄── POST /polls (host creates poll)  ◄── Clicks "Launch Poll"
3. SSE: poll_created (instant!) ◄── Broadcast to room:482910
4. POST /polls/:id/vote         ──► INSERT poll_votes (UNIQUE check)
                                    Recompute counts & %             ──► SSE: vote_updated
5. POST /reactions { emoji:"🔥" }──► INSERT room_reactions            ──► SSE: reaction_added`}</pre>
          </div>
        </section>

        {/* Database Schema */}
        <section className="card-elevated rounded-3xl p-6 sm:p-8">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <Database className="h-5 w-5 text-sky-600" />
            PostgreSQL Schema (6 Core Models)
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {models.map(([name, desc]) => (
              <div key={name} className="rounded-2xl border border-slate-200 p-4">
                <code className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
                  {name}
                </code>
                <p className="mt-2 text-sm text-slate-600">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Mapping to Flutter + Serverpod 4 */}
        <section className="card-elevated rounded-3xl p-6 sm:p-8">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <Layers className="h-5 w-5 text-violet-600" />
            1:1 Concept Map to Flutter + Serverpod 4
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            This live web MVP runs directly in any browser using Next.js + PostgreSQL +
            SSE, and mirrors the exact architecture you can port into{" "}
            <code className="font-mono text-xs">campuspulse_server / _client / _flutter</code>.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Layer</th>
                  <th className="py-2.5 pr-4">This Live Web App</th>
                  <th className="py-2.5">Flutter + Serverpod 4</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stackMap.map(([layer, web, sp]) => (
                  <tr key={layer}>
                    <td className="py-3 pr-4 font-semibold text-slate-900">{layer}</td>
                    <td className="py-3 pr-4 text-slate-600">{web}</td>
                    <td className="py-3 text-slate-600">{sp}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Security & Judge Q&A */}
        <section className="card-elevated rounded-3xl p-6 sm:p-8">
          <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <HelpCircle className="h-5 w-5 text-amber-600" />
            Likely Hackathon Judge Q&A
          </h2>
          <div className="mt-4 space-y-3">
            {qa.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4"
              >
                <p className="inline-flex items-start gap-2 text-sm font-bold text-slate-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  {item.q}
                </p>
                <p className="mt-1.5 pl-6 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
