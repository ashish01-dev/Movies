"use client";

import { useEffect, useState } from "react";

/** Completed titles (reached the end), used by Hide Watched in browse grids. */
const KEY = "nocturne:watched:v1";
export const WATCHED_EVENT = "nocturne:watched";

export function getWatchedSlugs(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function markWatched(slug: string) {
  if (typeof window === "undefined") return;
  const current = getWatchedSlugs();
  if (current.includes(slug)) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...current, slug].slice(-300)));
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(WATCHED_EVENT));
}

export function useWatchedSlugs(): string[] {
  const [slugs, setSlugs] = useState<string[]>([]);
  useEffect(() => {
    const sync = () => setSlugs(getWatchedSlugs());
    sync();
    window.addEventListener(WATCHED_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(WATCHED_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return slugs;
}
