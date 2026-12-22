"use client";

import { useEffect, useState } from "react";
import { FilmRow } from "@/components/cards/film-row";
import { loadReleases } from "@/lib/releases-client";
import type { Film } from "@/lib/types";

/**
 * "Newly released" row with a live TMDB refresh: renders whatever the
 * server had at build/request time, then swaps in the newest now-playing /
 * on-the-air titles once the shared /api/releases request answers.
 */
export function LiveNewReleases({
  initial,
  title,
  href,
}: {
  initial: Film[];
  title: string;
  href?: string;
}) {
  const [films, setFilms] = useState(initial);

  useEffect(() => {
    let alive = true;
    void loadReleases().then((data) => {
      if (alive && data.newReleases.length > 0) setFilms(data.newReleases);
    });
    return () => {
      alive = false;
    };
  }, []);

  return <FilmRow title={title} films={films} href={href} />;
}
