"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Presentation } from "lucide-react";

export function QuickJoinBar() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.replace(/\D/g, "");
    if (clean.length !== 6) {
      setError("Enter a 6-digit room code.");
      return;
    }
    setError(null);
    router.push(`/join?code=${clean}`);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md">
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs focus-within:border-indigo-400 focus-within:ring-4 focus-within:ring-indigo-100">
        <span className="pl-3 font-mono text-sm font-semibold text-slate-400">#</span>
        <input
          type="text"
          inputMode="numeric"
          maxLength={7}
          value={code}
          onChange={(e) => {
            setError(null);
            setCode(e.target.value.replace(/[^\d\s]/g, "").slice(0, 7));
          }}
          placeholder="Enter 6-digit code (e.g. 482910)"
          aria-label="6-digit room code"
          className="min-w-0 flex-1 bg-transparent py-2 font-mono text-sm font-semibold tracking-wider text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 whitespace-nowrap"
        >
          Join
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      {error && <p className="mt-1.5 pl-2 text-xs font-medium text-rose-600">{error}</p>}
    </form>
  );
}

export function DemoHostButton({
  code,
  label = "Open Host Stage",
  className = "",
}: {
  code: string;
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enterDemo = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${code}/demo-host`, { method: "POST" });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "Could not open demo host view.");
        setLoading(false);
        return;
      }
      router.push(`/host/${code}`);
      router.refresh();
    } catch {
      setError("Network error.");
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={enterDemo}
        disabled={loading}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-60 whitespace-nowrap ${className}`}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Presentation className="h-4 w-4" />
        )}
        {label}
      </button>
      {error && <p className="mt-1 text-xs text-rose-600">{error}</p>}
    </div>
  );
}
