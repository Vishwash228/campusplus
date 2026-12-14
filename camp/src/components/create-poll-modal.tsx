"use client";

import { useState } from "react";
import { Loader2, Plus, Sparkles, Trash2, X } from "lucide-react";

const PRESETS = [
  {
    label: "Pace check",
    question: "How is the pace of this session right now?",
    options: ["Too slow", "Just right!", "A bit fast — slow down"],
  },
  {
    label: "Understanding",
    question: "Did that concept make sense?",
    options: ["Crystal clear!", "Mostly, one more example", "Need a quick recap"],
  },
  {
    label: "Next topic",
    question: "What should we explore next?",
    options: ["Live coding demo", "Architecture deep dive", "Open Q&A"],
  },
];

export function CreatePollModal({
  roomCode,
  open,
  onClose,
  hasActivePoll,
}: {
  roomCode: string;
  open: boolean;
  onClose: () => void;
  hasActivePoll: boolean;
}) {
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState<string[]>(["", ""]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const updateOption = (idx: number, val: string) => {
    setOptions((prev) => prev.map((o, i) => (i === idx ? val : o)));
  };

  const addOption = () => {
    if (options.length < 6) setOptions((prev) => [...prev, ""]);
  };

  const removeOption = (idx: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanQ = question.trim();
    const cleanOpts = options.map((o) => o.trim()).filter(Boolean);

    if (cleanQ.length < 3) {
      setError("Question must be at least 3 characters.");
      return;
    }
    if (cleanOpts.length < 2) {
      setError("Please provide at least 2 non-empty options.");
      return;
    }
    if (new Set(cleanOpts.map((o) => o.toLowerCase())).size !== cleanOpts.length) {
      setError("Each option must be unique.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/rooms/${roomCode}/polls`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: cleanQ, options: cleanOpts }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to create poll.");
        setSubmitting(false);
        return;
      }
      setQuestion("");
      setOptions(["", ""]);
      setSubmitting(false);
      onClose();
    } catch {
      setError("Network error while launching poll.");
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-poll-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-pop-in max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="create-poll-title"
              className="font-display text-xl font-extrabold text-slate-900"
            >
              Launch a live poll
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {hasActivePoll
                ? "Launching this poll will automatically close the currently open poll."
                : "Appears instantly on every connected participant’s screen."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Presets */}
        <div className="mt-4">
          <p className="mb-1.5 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            <Sparkles className="h-3 w-3 text-indigo-500" />
            Quick presets
          </p>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setQuestion(p.question);
                  setOptions([...p.options]);
                  setError(null);
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="poll-question"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Question
            </label>
            <textarea
              id="poll-question"
              rows={2}
              required
              maxLength={280}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask your audience something…"
              className="w-full resize-none rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-sm font-semibold text-slate-800">
                Options ({options.length}/6)
              </label>
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={addOption}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add option
                </button>
              )}
            </div>

            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold text-slate-600">
                  {String.fromCharCode(65 + idx)}
                </span>
                <input
                  type="text"
                  maxLength={160}
                  value={opt}
                  onChange={(e) => updateOption(idx, e.target.value)}
                  placeholder={`Option ${idx + 1}`}
                  className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeOption(idx)}
                    aria-label={`Remove option ${idx + 1}`}
                    className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Launch Poll
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
