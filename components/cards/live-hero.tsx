"use client";

import { useEffect, useState } from "react";
import { Hero } from "@/components/cards/hero";
import { loadReleases } from "@/lib/releases-client";
import type { Film } from "@/lib/types";

/**
 * Hero with a live TMDB refresh: paints immediately with server data and
 * swaps in the newest releases once /api/releases answers.
 */
export function LiveHero({ initial }: { initial: Film[] }) {
  const [films, setFilms] = useState(initial);

  useEffect(() => {
    let alive = true;
    void loadReleases().then((data) => {
      if (alive && data.hero.length > 0) setFilms(data.hero);
    });
    return () => {
      alive = false;
    };
  }, []);

  return <Hero films={films} />;
}
