import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscoverClient } from "@/components/pages/discover-client";
import { getFilms } from "@/lib/server/catalog";
import { discoverTitles, hasTmdbCredentials } from "@/lib/server/tmdb";

export const metadata: Metadata = {
  title: "Discover",
  description: "Discover trending movies and TV shows. Filter by genre, year, rating, language, length, streaming service, and more.",
};

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const params = await searchParams;
  const initialKind = params.type === "series" ? "series" : "movie";
  const initial = hasTmdbCredentials()
    ? await discoverTitles({ kind: initialKind, sort: "popular", page: 1 }).catch(() => undefined)
    : undefined;
  const fallback = initial
    ? undefined
    : (await getFilms().catch(() => [])).filter((film) => (film.contentKind === "series") === (initialKind === "series"));
  const data = initial
    ? { films: initial.films, page: initial.page, totalPages: initial.totalPages, totalResults: initial.totalResults }
    : {
        films: (fallback ?? []).slice(0, 20),
        page: 1,
        totalPages: Math.max(1, Math.ceil((fallback?.length ?? 0) / 20)),
        totalResults: fallback?.length ?? 0,
      };
  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <Suspense fallback={<div className="shell"><div className="skeleton h-[520px] rounded-2xl" aria-hidden /></div>}>
        <DiscoverClient initial={data} initialKind={initialKind} />
      </Suspense>
    </main>
  );
}
