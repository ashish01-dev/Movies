import Link from "next/link";
import { FilmRow } from "@/components/cards/film-row";
import { Hero } from "@/components/cards/hero";
import { LandscapeCard } from "@/components/cards/landscape-card";
import { RankedRow } from "@/components/cards/ranked-row";
import { ScrollRow } from "@/components/cards/scroll-row";
import { getFilms } from "@/lib/server/catalog";
import { withoutDetailPayloads } from "@/lib/film-projection";
import { rankScore } from "@/lib/ratings";
import type { Film } from "@/lib/types";

const UPCOMING_PILLS = ["In 2 days", "In 3 days", "Next week", "In 5 days", "Coming soon", "In 1 week"];

/**
 * Movies / Series landing pages, Shuttle-style: filtered hero rotation,
 * genre pill rail, then the usual poster rows for that kind of title.
 */
export async function CatalogLanding({ kind }: { kind: "movie" | "series" }) {
  const films = withoutDetailPayloads(await getFilms());
  const isSeries = kind === "series";
  const pool = films.filter((f) => (f.contentKind === "series") === isSeries && f.collection !== "Open Cinema");
  const byTmdb = [...pool].sort((a, b) => (b.ratings?.tmdb ?? 0) - (a.ratings?.tmdb ?? 0));
  const byImdb = [...pool].sort((a, b) => rankScore(b) - rankScore(a));
  const heroFilms = pool.filter((f) => f.featured).length ? pool.filter((f) => f.featured) : byTmdb.slice(0, 5);
  const genres = [...new Set(pool.flatMap((f) => f.genres))].sort();
  const shorts = films.filter((f) => f.collection === "Open Cinema");
  const certified = pool.filter((f) => (f.ratings?.rottenTomatoes ?? 0) >= 93 && f.contentKind !== "series");
  const awardWinners = pool.filter((f) => f.collection === "Award Winners");

  const genrePills = (
    <div className="shell" aria-label="Browse by genre">
      <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
        {genres.map((genre) => (
          <Link
            key={genre}
            href={`/discover?type=${kind}&genre=${encodeURIComponent(genre)}`}
            className="shrink-0 rounded-[10px] border border-white/10 bg-white/[0.04] px-4 py-2 text-[13px] font-medium text-neutral-300 transition duration-200 hover:border-white/30 hover:text-white"
          >
            {genre}
          </Link>
        ))}
      </div>
    </div>
  );

  if (isSeries) {
    return (
      <>
        <Hero films={heroFilms} />
        <div className="relative z-10 space-y-14 pb-20 pt-8 sm:space-y-16">
          {genrePills}
          <FilmRow title="Trending series this week" films={byTmdb.slice(0, 10)} href="/discover?type=series" />
          <ScrollRow title="Upcoming seasons" href="/series">
            {pool.map((film: Film, index: number) => (
              <LandscapeCard
                key={film.slug}
                film={film}
                pillLeft={UPCOMING_PILLS[index % UPCOMING_PILLS.length]}
                pillRight={`Season ${film.seasons ?? 1}`}
                sub={`${film.episodes ?? "—"} episodes`}
                corner={film.studio}
              />
            ))}
          </ScrollRow>
          <RankedRow title="Top series on Amovies" films={byImdb.slice(0, 10)} />
          <FilmRow title="Popular series" films={byImdb.slice(0, 12)} href="/discover?type=series" />
          <FilmRow title="Free to watch · Open Cinema shorts" films={shorts} href="/films" />
        </div>
      </>
    );
  }

  return (
    <>
      <Hero films={heroFilms} />
      <div className="relative z-10 space-y-14 pb-20 pt-8 sm:space-y-16">
        {genrePills}
        <FilmRow title="Trending movies this week" films={byTmdb.slice(0, 12)} href="/discover?type=movie" />
        <RankedRow title="Top 10 movies on Amovies" films={byImdb.slice(0, 10)} />
        {certified.length >= 2 ? <FilmRow title="Certified fresh" films={certified} href="/discover?type=movie" /> : null}
        <FilmRow title="Popular movies" films={byTmdb.slice(0, 12)} href="/discover?type=movie" />
        {awardWinners.length >= 2 ? <FilmRow title="Award winners" films={awardWinners} href="/discover?type=movie" /> : null}
        <FilmRow title="Free to watch · Open Cinema shorts" films={shorts} href="/films" />
      </div>
    </>
  );
}
