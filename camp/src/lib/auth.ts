import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { resolveDatabaseUrl } from "@/db";

const HOST_COOKIE_PREFIX = "cp_host_";
const PART_COOKIE_PREFIX = "cp_part_";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function verifyTokenHash(rawToken: string | undefined | null, storedHash: string): boolean {
  if (!rawToken || !storedHash) return false;
  const computed = hashToken(rawToken);
  const a = Buffer.from(computed, "hex");
  const b = Buffer.from(storedHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function deriveDemoHostToken(roomCode: string): string {
  const seed =
    process.env.DEMO_SECRET ?? resolveDatabaseUrl() ?? "campuspulse-local-dev";
  return crypto
    .createHmac("sha256", seed)
    .update(`campuspulse:demo-host:${roomCode}`)
    .digest("base64url");
}

export function hostCookieName(code: string): string {
  return `${HOST_COOKIE_PREFIX}${code}`;
}

export function participantCookieName(code: string): string {
  return `${PART_COOKIE_PREFIX}${code}`;
}

export async function getHostTokenFromCookies(code: string): Promise<string | undefined> {
  const store = await cookies();
  return store.get(hostCookieName(code))?.value;
}

export async function getParticipantTokenFromCookies(code: string): Promise<string | undefined> {
  const store = await cookies();
  return store.get(participantCookieName(code))?.value;
}

function cookieOptions() {
  const isSecure = process.env.COOKIE_SECURE === "true";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isSecure,
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  };
}

export function setHostCookie(res: NextResponse, code: string, rawToken: string): void {
  res.cookies.set(hostCookieName(code), rawToken, cookieOptions());
}

export function setParticipantCookie(res: NextResponse, code: string, rawToken: string): void {
  res.cookies.set(participantCookieName(code), rawToken, cookieOptions());
}

export function clearParticipantCookie(res: NextResponse, code: string): void {
  res.cookies.set(participantCookieName(code), "", {
    ...cookieOptions(),
    maxAge: 0,
  });
}
