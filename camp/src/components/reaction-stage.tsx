"use client";

import type { CSSProperties } from "react";
import type { FloatingReaction } from "@/hooks/use-room-stream";
import { ALLOWED_EMOJIS, EMOJI_LABELS } from "@/lib/constants";
import type { ReactionCounts } from "@/lib/types";
import { cn } from "@/lib/utils";

export function FloatingReactionsOverlay({
  items,
  tall = false,
  showNames = false,
  className,
}: {
  items: FloatingReaction[];
  tall?: boolean;
  showNames?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
      aria-hidden="true"
    >
      {items.map((item) => (
        <div
          key={item.key}
          className={cn(
            "absolute bottom-2 flex flex-col items-center",
            tall ? "animate-float-up-tall" : "animate-float-up"
          )}
          style={
            {
              left: `${item.leftPct}%`,
              "--drift-x": `${item.driftX}px`,
            } as CSSProperties
          }
        >
          <span
            className={cn(
              "drop-shadow-sm select-none",
              tall ? "text-5xl sm:text-6xl" : "text-3xl"
            )}
          >
            {item.emoji}
          </span>
          {showNames && item.participantName && (
            <span className="mt-1 rounded-full bg-slate-900/75 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm whitespace-nowrap">
              {item.participantName.split(" ")[0]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

export function ReactionTallyGrid({
  counts,
  size = "md",
}: {
  counts: ReactionCounts;
  size?: "sm" | "md" | "lg";
}) {
  const max = Math.max(1, ...Object.values(counts));

  return (
    <div
      className={cn(
        "grid gap-2",
        size === "lg"
          ? "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
          : "grid-cols-3"
      )}
    >
      {ALLOWED_EMOJIS.map((emoji) => {
        const count = counts[emoji] ?? 0;
        const pct = Math.round((count / max) * 100);
        return (
          <div
            key={emoji}
            className={cn(
              "relative overflow-hidden rounded-xl border border-slate-200 bg-white transition-transform",
              size === "lg" ? "p-4 text-center" : "px-2.5 py-2 flex items-center justify-between gap-1.5"
            )}
          >
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-indigo-500/8 transition-all duration-500"
              style={{ height: `${count > 0 ? Math.max(pct, 12) : 0}%` }}
            />
            {size === "lg" ? (
              <div className="relative">
                <div className="text-3xl sm:text-4xl">{emoji}</div>
                <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                  {count}
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-500">
                  {EMOJI_LABELS[emoji]}
                </div>
              </div>
            ) : (
              <>
                <span className="relative text-lg leading-none">{emoji}</span>
                <span className="relative font-mono text-sm font-bold text-slate-800 tabular-nums">
                  {count}
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
