"use client";

import { useEffect, useState } from "react";
import { getAllProgress, PROGRESS_EVENT, type ProgressEntry } from "@/lib/progress";

export function useContinueWatching() {
  const [entries, setEntries] = useState<Record<string, ProgressEntry>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const sync = () => setEntries(getAllProgress());
    sync();
    setMounted(true);

    window.addEventListener(PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    mounted,
    entries: Object.entries(entries)
      .filter(([, entry]) => entry.d > 0 && entry.t / entry.d > 0.02 && entry.t / entry.d < 0.95 && Date.now() - entry.at < 90 * 24 * 60 * 60 * 1000)
      .sort((a, b) => b[1].at - a[1].at),
  };
}
