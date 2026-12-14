"use client";

import { CheckCircle2, Trophy } from "lucide-react";
import { POLL_BAR_COLORS } from "@/lib/constants";
import type { PollDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

export function PollResultsBars({
  poll,
  selectedOptionId,
  variant = "default",
  showWinner = false,
}: {
  poll: PollDTO;
  selectedOptionId?: string | null;
  variant?: "default" | "stage" | "compact";
  showWinner?: boolean;
}) {
  const maxVotes = Math.max(0, ...poll.options.map((o) => o.voteCount));
  const hasVotes = poll.totalVotes > 0;

  return (
    <div className={cn("space-y-3", variant === "compact" && "space-y-2")}>
      {poll.options.map((opt, idx) => {
        const isLeading = hasVotes && opt.voteCount === maxVotes && maxVotes > 0;
        const isSelected = selectedOptionId === opt.id;
        const barColor = POLL_BAR_COLORS[idx % POLL_BAR_COLORS.length];

        return (
          <div
            key={opt.id}
            className={cn(
              "relative overflow-hidden rounded-2xl border transition-colors",
              isSelected
                ? "border-indigo-400 bg-indigo-50/40"
                : isLeading && showWinner
                ? "border-indigo-300 bg-indigo-50/30"
                : "border-slate-200 bg-slate-50/60",
              variant === "stage" ? "px-5 py-4" : variant === "compact" ? "px-3.5 py-2.5" : "px-4 py-3.5"
            )}
          >
            {/* Animated horizontal fill bar */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 rounded-r-xl transition-all duration-500 ease-out"
              style={{
                width: `${Math.max(opt.percentage, hasVotes && opt.voteCount > 0 ? 2 : 0)}%`,
                backgroundColor: barColor,
                opacity: isLeading || isSelected ? 0.16 : 0.1,
              }}
            />
            <div
              className="pointer-events-none absolute bottom-0 left-0 h-1 transition-all duration-500 ease-out"
              style={{
                width: `${opt.percentage}%`,
                backgroundColor: barColor,
              }}
            />

            <div className="relative flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold text-white",
                    variant === "stage" ? "h-7 w-7" : "h-6 w-6"
                  )}
                  style={{ backgroundColor: barColor }}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span
                  className={cn(
                    "min-w-0 break-words font-medium text-slate-900",
                    variant === "stage" ? "text-base sm:text-lg" : "text-sm sm:text-base",
                    (isLeading || isSelected) && "font-semibold"
                  )}
                >
                  {opt.label}
                </span>
                {isSelected && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    Your vote
                  </span>
                )}
                {!isSelected && showWinner && isLeading && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                    <Trophy className="h-3 w-3" />
                    Top
                  </span>
                )}
              </div>

              <div className="flex shrink-0 items-baseline gap-2.5 text-right tabular-nums">
                <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
                  {opt.voteCount} {opt.voteCount === 1 ? "vote" : "votes"}
                </span>
                <span
                  className={cn(
                    "font-mono font-bold text-slate-900",
                    variant === "stage" ? "text-lg sm:text-xl min-w-[4rem]" : "text-sm sm:text-base min-w-[3.25rem]"
                  )}
                >
                  {opt.percentage.toFixed(opt.percentage % 1 === 0 ? 0 : 1)}%
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
