"use client";

import Link from "next/link";
import { Wifi, WifiOff } from "lucide-react";
import type { ConnectionState } from "@/lib/types";
import { cn, getInitials } from "@/lib/utils";

export function CampusPulseLogo({
  size = "md",
  showText = true,
  href = "/",
}: {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  href?: string | null;
}) {
  const iconSize = size === "lg" ? 40 : size === "sm" ? 28 : 34;
  const textClass =
    size === "lg"
      ? "text-2xl"
      : size === "sm"
      ? "text-base"
      : "text-lg";

  const content = (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="12" fill="#4F46E5" />
        <circle
          cx="20"
          cy="20"
          r="12"
          stroke="white"
          strokeOpacity="0.32"
          strokeWidth="2.2"
        />
        <circle
          cx="20"
          cy="20"
          r="7.2"
          stroke="white"
          strokeOpacity="0.72"
          strokeWidth="2.2"
        />
        <circle cx="20" cy="20" r="3.4" fill="#34D399" />
      </svg>
      {showText && (
        <span
          className={cn(
            "font-display font-extrabold tracking-tight text-slate-900 whitespace-nowrap",
            textClass
          )}
        >
          Campus<span className="text-indigo-600">Pulse</span>
        </span>
      )}
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
    >
      {content}
    </Link>
  );
}

export function ConnectionBadge({
  state,
  compact = false,
}: {
  state: ConnectionState;
  compact?: boolean;
}) {
  const config: Record<
    ConnectionState,
    { label: string; bg: string; text: string; dot: string; pulse: boolean }
  > = {
    connected: {
      label: "Live",
      bg: "bg-emerald-50 border-emerald-200",
      text: "text-emerald-700",
      dot: "bg-emerald-500",
      pulse: true,
    },
    connecting: {
      label: "Connecting",
      bg: "bg-amber-50 border-amber-200",
      text: "text-amber-700",
      dot: "bg-amber-500",
      pulse: true,
    },
    reconnecting: {
      label: "Reconnecting",
      bg: "bg-amber-50 border-amber-200",
      text: "text-amber-700",
      dot: "bg-amber-500",
      pulse: true,
    },
    disconnected: {
      label: "Offline",
      bg: "bg-rose-50 border-rose-200",
      text: "text-rose-700",
      dot: "bg-rose-500",
      pulse: false,
    },
  };

  const c = config[state];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0",
        c.bg,
        c.text
      )}
      role="status"
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2">
        {c.pulse && (
          <span
            className={cn(
              "absolute inline-flex h-full w-full rounded-full opacity-75 animate-ping",
              c.dot
            )}
          />
        )}
        <span className={cn("relative inline-flex h-2 w-2 rounded-full", c.dot)} />
      </span>
      {!compact && <span>{c.label}</span>}
      {!compact && state === "disconnected" && <WifiOff className="h-3 w-3" />}
      {!compact && state === "connected" && <Wifi className="h-3 w-3 hidden sm:inline" />}
    </span>
  );
}

export function AvatarBadge({
  name,
  color,
  size = "md",
  showOnline,
  isOnline,
  className,
}: {
  name: string;
  color: string;
  size?: "xs" | "sm" | "md" | "lg";
  showOnline?: boolean;
  isOnline?: boolean;
  className?: string;
}) {
  const dims =
    size === "xs"
      ? "h-6 w-6 text-[10px]"
      : size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-12 w-12 text-base"
      : "h-9 w-9 text-xs";

  return (
    <span className={cn("relative inline-flex shrink-0", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full font-semibold text-white ring-2 ring-white",
          dims
        )}
        style={{ backgroundColor: color }}
        title={name}
      >
        {getInitials(name)}
      </span>
      {showOnline && (
        <span
          className={cn(
            "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white",
            isOnline ? "bg-emerald-500" : "bg-slate-300"
          )}
          aria-label={isOnline ? "Online" : "Away"}
        />
      )}
    </span>
  );
}
