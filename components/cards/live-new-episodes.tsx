"use client";

import { useEffect, useState } from "react";
import { NewEpisodesRow } from "@/components/cards/new-episodes-row";
import { loadReleases } from "@/lib/releases-client";
import type { NewEpisodeRelease } from "@/lib/types";

/** "New episodes" row: server snapshot first, live TMDB refresh on load. */
export function LiveNewEpisodes({ initial }: { initial: NewEpisodeRelease[] }) {
  const [episodes, setEpisodes] = useState(initial);

  useEffect(() => {
    let alive = true;
    void loadReleases().then((data) => {
      if (alive && data.newEpisodes.length > 0) setEpisodes(data.newEpisodes);
    });
    return () => {
      alive = false;
    };
  }, []);

  return <NewEpisodesRow episodes={episodes} />;
}
