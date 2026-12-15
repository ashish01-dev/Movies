"use client";

import { useEffect, useState } from "react";
import { LandscapeCard } from "@/components/cards/landscape-card";
import { ScrollRow } from "@/components/cards/scroll-row";
import { useContinueWatching } from "@/lib/use-progress";
import { clearProgress } from "@/lib/progress";
import { formatClock } from "@/lib/format";
import type { Film } from "@/lib/types";

export function ContinueWatching({ films }: { films: Film[] }) {
  const { mounted, entries } = useContinueWatching();
  const [extra, setExtra] = useState<Record<string, Film>>({});

  // Titles watched via live search aren't in the cached catalog — fetch
  // their details on demand so they still appear here.
  useEffect(() => {
    const missing = entries
      .map(([slug]) => slug)
      .filter((slug) => slug.startsWith("tmdb-") && !films.some((f) => f.slug === slug) && !extra[slug])
      .slice(0, 6);
    if (missing.length === 0) return;
    let alive = true;
    Promise.all(
      missing.map((slug) =>
        fetch(`/api/title/${slug}`)
          .then((r) => (r.ok ? (r.json() as Promise<Film>) : null))
          .catch(() => null),
      ),
    ).then((results) => {
      if (!alive) return;
      setExtra((prev) => {
        const next = { ...prev };
        for (const film of results) if (film) next[film.slug] = film;
        return next;
      });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-seps
  }, [entries, films]);

  if (!mounted || entries.length === 0) return null;

  const lookup = (slug: string) => films.find((f) => f.slug === slug) ?? extra[slug];

  const items = entries
    .map(([slug, entry]) => {
      const film = lookup(slug);
      if (!film) return null;
      return { film, entry, progress: Math.round((entry.t / entry.d) * 100) };
    })
    .filter((item): item is { film: Film; entry: (typeof entries)[number][1]; progress: number } => item !== null);

  if (items.length === 0) return null;

  return (
    <ScrollRow title="Continue watching">
      {items.map(({ film, entry, progress }) => (
        <LandscapeCard
          key={film.slug}
          film={film}
          href={`/watch/${film.slug}`}
          season={entry.season}
          episode={entry.episode}
          sub={`${entry.episode ? `S${entry.season ?? 1} E${entry.episode} · ` : ""}${formatClock(Math.max(0, entry.d - entry.t))} left`}
          progress={progress}
          onDismiss={() => clearProgress(film.slug)}
        />
      ))}
    </ScrollRow>
  );
}
