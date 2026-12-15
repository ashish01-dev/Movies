"use client";

import { FilmRow } from "@/components/film-row";
import { useMyList } from "@/components/my-list-provider";
import type { Film } from "@/lib/types";

export function MyListRow({ films }: { films: Film[] }) {
  const { ids, hydrated } = useMyList();

  if (!hydrated || ids.length === 0) return null;

  const saved = ids
    .map((slug) => films.find((film) => film.slug === slug))
    .filter((film): film is Film => film !== undefined);

  if (saved.length === 0) return null;

  return <FilmRow eyebrow="Saved for later" title="My list" films={saved} href="/films" />;
}
