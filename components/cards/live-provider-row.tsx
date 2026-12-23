"use client";

import { useEffect, useState } from "react";
import { TabbedFilmRow } from "@/components/cards/tabbed-row";
import { loadReleases } from "@/lib/releases-client";
import type { PlatformRow } from "@/lib/types";

/**
 * "Top 10 on Disney+" / Netflix / Prime Video / Max / Apple TV+ — one
 * underlined rail with a tab per platform, refreshed from /api/releases.
 */
export function LiveProviderRow({
  initial,
  title = "Top 10 on streaming",
  href = "/discover",
}: {
  initial: PlatformRow[];
  title?: string;
  href?: string;
}) {
  const [rows, setRows] = useState<PlatformRow[]>(initial);

  useEffect(() => {
    let alive = true;
    void loadReleases().then((data) => {
      if (alive && data.providers.length > 0) setRows(data.providers);
    });
    return () => {
      alive = false;
    };
  }, []);

  const tabs = rows.map((row) => ({
    id: String(row.id),
    label: row.name,
    title: `Top 10 on ${row.name}`,
    tint: row.tint,
    films: row.films,
  }));

  return <TabbedFilmRow title={title} tabs={tabs} href={href} defaultTabId={tabs[0]?.id} />;
}
