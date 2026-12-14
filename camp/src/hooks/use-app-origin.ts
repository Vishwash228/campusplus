"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function normalize(raw: string | undefined | null): string {
  if (!raw) return "";
  return raw.trim().replace(/\/+$/, "");
}

export function useAppOrigin(initialOrigin = ""): string {
  const configured = normalize(process.env.NEXT_PUBLIC_APP_URL);
  return useSyncExternalStore(
    emptySubscribe,
    () => configured || window.location.origin,
    () => configured || normalize(initialOrigin)
  );
}
