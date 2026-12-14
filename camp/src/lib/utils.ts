import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRoomCode(code: string): string {
  const clean = code.replace(/\D/g, "").slice(0, 6);
  if (clean.length <= 3) return clean;
  return `${clean.slice(0, 3)} ${clean.slice(3)}`;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatDuration(startIso: string, endIso: string | null): string {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  const diffSec = Math.max(0, Math.floor((end - start) / 1000));
  const mins = Math.floor(diffSec / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) {
    const rem = mins % 60;
    return rem > 0 ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
  if (mins > 0) return `${mins}m`;
  return `${diffSec}s`;
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return new Date(iso).toLocaleDateString();
}

export function extractRoomCodeFromText(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{6}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const codeParam = url.searchParams.get("code");
    if (codeParam && /^\d{6}$/.test(codeParam)) return codeParam;
    const match = url.pathname.match(/\/(?:join|room|host)\/(\d{6})/);
    if (match) return match[1];
  } catch {
    const inline = trimmed.match(/\b(\d{6})\b/);
    if (inline) return inline[1];
  }
  return null;
}
