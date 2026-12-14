"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Hash,
  Loader2,
  Lock,
  QrCode,
  Users,
} from "lucide-react";
import { AvatarBadge, CampusPulseLogo } from "@/components/brand";
import { CodeInput } from "@/components/code-input";
import { QrScanner } from "@/components/qr-scanner";
import { AVATAR_COLORS } from "@/lib/constants";
import type { RoomSnapshotDTO } from "@/lib/types";
import { cn, formatRoomCode } from "@/lib/utils";

export function JoinRoomClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialCode = (searchParams.get("code") ?? "").replace(/\D/g, "").slice(0, 6);

  const [tab, setTab] = useState<"code" | "qr">("code");
  const [code, setCode] = useState(initialCode);
  const [displayName, setDisplayName] = useState("");
  const [avatarColor, setAvatarColor] = useState<string>(AVATAR_COLORS[0]);

  const [preview, setPreview] = useState<RoomSnapshotDTO | null>(null);
  const [previewLoading, setPreviewLoading] = useState(initialCode.length === 6);
  const [previewError, setPreviewError] = useState<string | null>(null);

  const [joining, setJoining] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleCodeChange = (next: string) => {
    setCode(next);
    setSubmitError(null);
    if (next.length !== 6) {
      setPreview(null);
      setPreviewError(null);
      setPreviewLoading(false);
    } else {
      setPreviewError(null);
      setPreviewLoading(true);
    }
  };

  // Live validate/preview room whenever 6 digits are entered
  useEffect(() => {
    if (code.length !== 6) return;

    let cancelled = false;
    const controller = new AbortController();

    fetch(`/api/rooms/${code}`, { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as RoomSnapshotDTO & {
          error?: string;
        };
        if (cancelled) return;
        if (!res.ok) {
          setPreview(null);
          setPreviewError(body.error ?? "Room not found.");
        } else {
          setPreview(body);
          if (body.viewer?.participant?.displayName && !displayName) {
            setDisplayName(body.viewer.participant.displayName);
            setAvatarColor(body.viewer.participant.avatarColor);
          }
        }
      })
      .catch((err) => {
        if (cancelled || err?.name === "AbortError") return;
        setPreview(null);
        setPreviewError("Could not verify room code. Check your connection.");
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (code.length !== 6) {
      setSubmitError("Please enter a valid 6-digit room code.");
      return;
    }
    if (!displayName.trim()) {
      setSubmitError("Please enter your display name.");
      return;
    }

    setJoining(true);
    try {
      const res = await fetch(`/api/rooms/${code}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          avatarColor,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        status?: string;
      };
      if (!res.ok) {
        setSubmitError(data.error ?? "Unable to join room.");
        setJoining(false);
        return;
      }
      router.push(`/room/${code}`);
    } catch {
      setSubmitError("Network error while joining room.");
      setJoining(false);
    }
  };

  const isClosed = preview?.room.status === "CLOSED";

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

      <main className="mx-auto max-w-lg px-4 py-8 sm:py-14">
        <div className="card-stage animate-pop-in rounded-3xl p-6 sm:p-8">
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Join a live room
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Enter the 6-digit code shown on stage or scan the QR code with your camera.
          </p>

          {/* Mode Toggle */}
          <div className="mt-5 grid grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setTab("code")}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition",
                tab === "code"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <Hash className="h-4 w-4" />
              Enter Code
            </button>
            <button
              type="button"
              onClick={() => setTab("qr")}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition",
                tab === "qr"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              <QrCode className="h-4 w-4" />
              Scan QR
            </button>
          </div>

          <form onSubmit={handleJoin} className="mt-6 space-y-5">
            {tab === "code" ? (
              <div>
                <label className="mb-2.5 block text-center text-xs font-bold uppercase tracking-[0.14em] text-slate-500">
                  6-Digit Room Code
                </label>
                <CodeInput
                  value={code}
                  onChange={handleCodeChange}
                  autoFocus={!initialCode}
                  hasError={Boolean(previewError)}
                  disabled={joining}
                />
                {!initialCode && code.length === 0 && (
                  <p className="mt-2.5 text-center text-xs text-slate-400">
                    Tip: try demo room{" "}
                    <button
                      type="button"
                      onClick={() => handleCodeChange("482910")}
                      className="font-mono font-semibold text-indigo-600 hover:underline"
                    >
                      482 910
                    </button>
                  </p>
                )}
              </div>
            ) : (
              <QrScanner
                onDetected={(detected) => {
                  handleCodeChange(detected);
                  setTab("code");
                }}
              />
            )}

            {/* Live Room Lookup Status */}
            {previewLoading && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 py-3 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
                Checking room {formatRoomCode(code)}…
              </div>
            )}

            {previewError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{previewError}</span>
              </div>
            )}

            {preview && !previewLoading && (
              <div
                className={cn(
                  "rounded-2xl border p-4",
                  isClosed
                    ? "border-amber-200 bg-amber-50/70"
                    : "border-emerald-200 bg-emerald-50/60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider",
                      isClosed ? "text-amber-700" : "text-emerald-700"
                    )}
                  >
                    {isClosed ? (
                      <>
                        <Lock className="h-3.5 w-3.5" />
                        Room Closed
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Room Found · Live
                      </>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 tabular-nums">
                    <Users className="h-3.5 w-3.5" />
                    {preview.stats.onlineCount} online · {preview.stats.totalParticipants} joined
                  </span>
                </div>
                <p className="mt-1.5 font-display text-base font-bold text-slate-900">
                  {preview.room.name}
                </p>
                <p className="text-xs text-slate-600">Hosted by {preview.room.hostName}</p>
                {isClosed && (
                  <Link
                    href={`/room/${preview.room.code}/summary`}
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 hover:underline"
                  >
                    View final room summary
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            )}

            {/* Display Name + Avatar Color */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="display-name"
                  className="mb-1.5 block text-sm font-semibold text-slate-800"
                >
                  Your display name <span className="text-rose-500">*</span>
                </label>
                <div className="flex items-center gap-3">
                  <AvatarBadge
                    name={displayName || "?"}
                    color={avatarColor}
                    size="lg"
                  />
                  <input
                    id="display-name"
                    type="text"
                    required
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    disabled={joining || isClosed}
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:opacity-60"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pl-1">
                <span className="text-xs font-medium text-slate-500">Badge color:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAvatarColor(c)}
                      aria-label={`Select color ${c}`}
                      className={cn(
                        "h-6 w-6 rounded-full transition",
                        avatarColor === c
                          ? "ring-2 ring-slate-900 ring-offset-2 scale-110"
                          : "opacity-80 hover:opacity-100"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {submitError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              >
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={joining || isClosed || code.length !== 6 || Boolean(previewError)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3.5 text-base font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-55"
            >
              {joining ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Joining room…
                </>
              ) : (
                <>
                  {preview?.viewer?.participant ? "Rejoin Live Room" : "Join Live Room"}
                  <ArrowRight className="h-5 w-5" />
                </>
              )}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            Running an event?{" "}
            <Link href="/create" className="font-semibold text-indigo-600 hover:underline">
              Create your own live room
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
