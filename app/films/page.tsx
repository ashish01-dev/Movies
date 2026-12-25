import type { Metadata } from "next";
import { Suspense } from "react";
import { BrowseGrid } from "@/components/cards/browse-grid";
import { withoutDetailPayloads } from "@/lib/film-projection";
import { getFilms } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Movies & Series",
  description:
    "Browse blockbusters, prestige series and open cinema — every title with IMDb, Rotten Tomatoes, Metacritic and user scores, cast and reviews.",
};

export default async function FilmsPage() {
  const films = withoutDetailPayloads(await getFilms());
  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <div className="shell">
        <h1 className="text-[34px] font-bold tracking-tight text-white sm:text-[40px]">Movies &amp; Series</h1>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-neutral-400">
          {films.length} titles with IMDb, Rotten Tomatoes, Metacritic and user scores up front —
          so the next thing you watch is never a gamble.
        </p>

        <Suspense fallback={<div className="skeleton mt-10 h-[420px] rounded-2xl" aria-hidden />}>
          <BrowseGrid films={films} />
        </Suspense>
      </div>
    </main>
  );
}
