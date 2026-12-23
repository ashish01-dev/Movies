"use client";

import { useEffect, useState } from "react";
import { TabbedFilmRow } from "@/components/cards/tabbed-row";
import { loadReleases } from "@/lib/releases-client";
import type { Film } from "@/lib/types";

/** Trending movies/series with Today / This week tabs, refreshed on load. */
export function LiveTrendingRow({
  kind,
  title,
  initialToday,
  initialWeek,
  href,
  priorityCount = 0,
}: {
  kind: "movie" | "series";
  title: string;
  initialToday: Film[];
  initialWeek: Film[];
  href?: string;
  priorityCount?: number;
}) {
  const [sets, setSets] = useState({ today: initialToday, week: initialWeek });

  useEffect(() => {
    let alive = true;
    void loadReleases().then((data) => {
      if (!alive) return;
      const next = kind === "movie" ? data.trendingMovies : data.trendingSeries;
      if (next.today.length > 0 || next.week.length > 0) setSets(next);
    });
    return () => {
      alive = false;
    };
  }, [kind]);

  const tabs = [
    { id: "today", label: "Today", films: sets.today },
    { id: "week", label: "This week", films: sets.week },
  ];
  const defaultTabId = sets.week.length > 0 ? "week" : "today";

  return (
    <TabbedFilmRow
      title={title}
      tabs={tabs}
      defaultTabId={defaultTabId}
      href={href}
      priorityCount={priorityCount}
    />
  );
}
