import { headers } from "next/headers";

export function normalizeOrigin(raw: string | undefined | null): string {
  if (!raw) return "";
  return raw.trim().replace(/\/+$/, "");
}

export async function getRequestOrigin(): Promise<string> {
  const configured = normalizeOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (configured) return configured;

  const h = await headers();
  const forwardedHost = h.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || h.get("host")?.trim();
  if (!host) return "";

  const forwardedProto = h.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const proto = forwardedProto || (isLocal ? "http" : "https");
  return `${proto}://${host}`;
}
