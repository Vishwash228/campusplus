"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Radio, Sparkles } from "lucide-react";
import { CampusPulseLogo } from "@/components/brand";

const TEMPLATES = [
  {
    label: "Classroom Lecture",
    name: "CS201: Distributed Systems Live",
    description: "Interactive lecture with quick pulse checks, live polls, and real-time reactions.",
  },
  {
    label: "Hackathon Pitch",
    name: "CampusPulse — Live Demo Stage",
    description: "Join our 3-minute hackathon demo! Vote on the live poll and light up the reaction wall.",
  },
  {
    label: "Workshop / Seminar",
    name: "Build Your First Real-Time App",
    description: "Hands-on campus workshop. Follow along and share feedback in real time.",
  },
];

export default function CreateRoomPage() {
  const router = useRouter();
  const [hostName, setHostName] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError("Please enter an event name (at least 2 characters).");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          hostName: hostName.trim() || "Host",
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        room?: { code: string };
        error?: string;
      };
      if (!res.ok || !data.room?.code) {
        setError(data.error ?? "Could not create room.");
        setSubmitting(false);
        return;
      }
      router.push(`/host/${data.room.code}`);
    } catch {
      setError("Network error while creating room. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] bg-stage-glow">
      <header className="border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <CampusPulseLogo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-10 sm:py-16">
        <div className="card-stage animate-pop-in rounded-3xl p-6 sm:p-9">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/25">
            <Radio className="h-6 w-6" />
          </div>

          <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Create a live room
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            We’ll generate a unique 6-digit joining code and a scannable QR code for your
            audience right away.
          </p>

          {/* Quick templates */}
          <div className="mt-5">
            <p className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Quick fill template
            </p>
            <div className="flex flex-wrap gap-2">
              {TEMPLATES.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    setName(t.name);
                    setDescription(t.description);
                    setError(null);
                  }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="event-name"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                Event or class name <span className="text-rose-500">*</span>
              </label>
              <input
                id="event-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. CS101: Intro to Real-Time Systems"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="host-name"
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                Your display name (host)
              </label>
              <input
                id="host-name"
                type="text"
                maxLength={80}
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                placeholder="e.g. Prof. Meera Nair"
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="event-desc"
                  className="text-sm font-semibold text-slate-800"
                >
                  Short description
                </label>
                <span className="text-xs text-slate-400 tabular-nums">
                  {description.length}/400
                </span>
              </div>
              <textarea
                id="event-desc"
                rows={3}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Welcome message or session topic shown to participants…"
                className="w-full resize-none rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Creating room…
                </>
              ) : (
                <>
                  Launch Live Room
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Joining someone else’s session?{" "}
            <Link href="/join" className="font-semibold text-indigo-600 hover:underline">
              Enter a room code
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
