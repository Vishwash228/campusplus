"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

export function CodeInput({
  value,
  onChange,
  disabled = false,
  autoFocus = false,
  hasError = false,
}: {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  hasError?: boolean;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] ?? "");

  const setDigit = (index: number, char: string) => {
    const clean = char.replace(/\D/g, "");
    if (!clean) {
      const next = digits.map((d, i) => (i === index ? "" : d)).join("");
      onChange(next);
      return;
    }
    if (clean.length > 1) {
      const merged = (value.slice(0, index) + clean).replace(/\D/g, "").slice(0, 6);
      onChange(merged);
      const focusIdx = Math.min(merged.length, 5);
      inputsRef.current[focusIdx]?.focus();
      return;
    }
    const nextArr = [...digits];
    nextArr[index] = clean[0];
    onChange(nextArr.join(""));
    if (index < 5) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  return (
    <div className="flex items-center justify-center gap-2 sm:gap-2.5" role="group" aria-label="6-digit room code">
      {digits.map((digit, idx) => (
        <div key={idx} className="flex items-center gap-2 sm:gap-2.5">
          <input
            ref={(el) => {
              inputsRef.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            autoComplete={idx === 0 ? "one-time-code" : "off"}
            autoFocus={autoFocus && idx === 0}
            disabled={disabled}
            value={digit}
            aria-label={`Digit ${idx + 1}`}
            onChange={(e) => setDigit(idx, e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !digits[idx] && idx > 0) {
                inputsRef.current[idx - 1]?.focus();
              } else if (e.key === "ArrowLeft" && idx > 0) {
                inputsRef.current[idx - 1]?.focus();
              } else if (e.key === "ArrowRight" && idx < 5) {
                inputsRef.current[idx + 1]?.focus();
              }
            }}
            onPaste={(e) => {
              e.preventDefault();
              const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
              if (pasted) {
                onChange(pasted);
                inputsRef.current[Math.min(pasted.length, 5)]?.focus();
              }
            }}
            onFocus={(e) => e.currentTarget.select()}
            className={cn(
              "h-13 w-11 sm:h-15 sm:w-13 rounded-xl border bg-white text-center font-mono text-2xl font-bold text-slate-900 shadow-xs transition-all focus:outline-none focus:ring-4",
              hasError
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100"
                : digit
                ? "border-indigo-400 bg-indigo-50/30 focus:border-indigo-600 focus:ring-indigo-100"
                : "border-slate-300 focus:border-indigo-600 focus:ring-indigo-100",
              disabled && "opacity-60 cursor-not-allowed"
            )}
          />
          {idx === 2 && (
            <span className="h-1 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
          )}
        </div>
      ))}
    </div>
  );
}
