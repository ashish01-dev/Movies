import { ContinueWatching } from "@/components/cards/continue-watching";
import { FilmRow } from "@/components/cards/film-row";
import { LandscapeCard } from "@/components/cards/landscape-card";
import { LiveHero } from "@/components/cards/live-hero";
import { LiveNewEpisodes } from "@/components/cards/live-new-episodes";
import { LiveNewReleases } from "@/components/cards/live-new-releases";
import { LiveProviderRow } from "@/components/cards/live-provider-row";
import { LiveTrendingRow } from "@/components/cards/live-trending-row";
import { MyListRow } from "@/components/cards/my-list-row";
import { OrderedSections } from "@/components/media/ordered-sections";
import { RankedRow } from "@/components/cards/ranked-row";
import { ScrollRow } from "@/components/cards/scroll-row";
import { withoutDetailPayload, withoutDetailPayloads } from "@/lib/film-projection";
import { getFilms, getHeroFilms, getNewReleases, getTopRated } from "@/lib/server/catalog";
import { getNewEpisodes, getPlatformRows, getTrendingSets } from "@/lib/server/tmdb";

const UPCOMING_PILLS = ["In 2 days", "In 3 days", "Next week", "In 5 days", "Coming soon", "In 1 week"];

export default async function HomePage() {
  const [
    rawFilms,
    rawHeroFilms,
    rawNewlyReleased,
    rawNewEpisodes,
    rawTrendingMovies,
    rawTrendingSeries,
    rawProviders,
  ] = await Promise.all([
    getFilms(),
    getHeroFilms(),
    getNewReleases(),
    getNewEpisodes(10),
    getTrendingSets("movie", 12),
    getTrendingSets("series", 12),
    getPlatformRows(10),
  ]);
  // Home rows are interactive cards, not detail views. Keep their browser
  // payload focused on card/filter fields instead of full cast/provider/
  // review/video records repeated across several overlapping rows.
  const films = withoutDetailPayloads(rawFilms);
  const heroFilms = withoutDetailPayloads(rawHeroFilms);
  const newlyReleased = withoutDetailPayloads(rawNewlyReleased);
  const newEpisodes = rawNewEpisodes.map((episode) => ({
    ...episode,
    film: withoutDetailPayload(episode.film),
  }));
  const trendingMovies = {
    today: withoutDetailPayloads(rawTrendingMovies.today),
    week: withoutDetailPayloads(rawTrendingMovies.week),
  };
  const trendingSeries = {
    today: withoutDetailPayloads(rawTrendingSeries.today),
    week: withoutDetailPayloads(rawTrendingSeries.week),
  };
  const providers = rawProviders.map((row) => ({
    ...row,
    films: withoutDetailPayloads(row.films),
  }));
  const featured = heroFilms.length > 0 ? heroFilms : films.filter((f) => f.featured).slice(0, 6);
  const trending =
    films.filter((f) => f.collection === "Trending" && f.contentKind !== "series").slice(0, 12).length >= 4
      ? films.filter((f) => f.collection === "Trending" && f.contentKind !== "series").slice(0, 12)
      : [...films]
          .filter((f) => f.contentKind !== "series" && f.collection !== "Open Cinema")
          .sort((a, b) => (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating))
          .slice(0, 12);
  // Candidate pool for the click-ranked Top 10 (RankedRow reorders by
  // this device's click history, falling back to rating order).
  const topMovies = getTopRated(films, 40).filter((f) => f.contentKind !== "series").slice(0, 30);
  const series = films.filter((film) => film.contentKind === "series");
  const certifiedFresh = films
    .filter((film) => (film.ratings?.rottenTomatoes ?? 0) >= 93 && film.contentKind !== "series")
    .sort((a, b) => (b.ratings?.metacritic ?? 0) - (a.ratings?.metacritic ?? 0));
  const popularMovies = [...films]
    .filter((film) => film.contentKind !== "series" && film.collection !== "Open Cinema")
    .sort((a, b) => (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating))
    .slice(0, 12);

  // Live TMDB rows fall back to the catalog snapshot when the build had no
  // TMDB credentials (Cloudflare Workers build); /api/releases fills them in.
  const movieToday = trendingMovies.today.length > 0 ? trendingMovies.today : trending;
  const movieWeek = trendingMovies.week.length > 0 ? trendingMovies.week : trending;
  const seriesBase = series.slice(0, 12);
  const seriesToday = trendingSeries.today.length > 0 ? trendingSeries.today : seriesBase;
  const seriesWeek = trendingSeries.week.length > 0 ? trendingSeries.week : seriesBase;

  const sections = [
    {
      id: "continue",
      node: <ContinueWatching films={films} />,
    },
    {
      id: "newly-released",
      // Always mounted: if the SSR/build snapshot had no releases, the
      // client refresh fills the row as soon as /api/releases answers.
      node: <LiveNewReleases title="Newly released" initial={newlyReleased} href="/discover" />,
    },
    {
      id: "new-episodes",
      node: <LiveNewEpisodes initial={newEpisodes} />,
    },
    {
      id: "trending-movies",
      node: (
        <LiveTrendingRow
          kind="movie"
          title="Trending movies"
          initialToday={movieToday}
          initialWeek={movieWeek}
          href="/movies"
        />
      ),
    },
    {
      id: "top10",
      node: <RankedRow title="Top 10 movies on Amovies" films={topMovies} />,
    },
    {
      id: "platforms",
      node: <LiveProviderRow initial={providers} />,
    },
    {
      id: "trending-series",
      node: (
        <LiveTrendingRow
          kind="series"
          title="Trending series"
          initialToday={seriesToday}
          initialWeek={seriesWeek}
          href="/series"
        />
      ),
    },
    {
      id: "upcoming",
      node: (
        <ScrollRow title="Upcoming seasons" href="/series">
          {series.map((film, index) => (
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
      ),
    },
    {
      id: "certified",
      node: <FilmRow title="Certified fresh" films={certifiedFresh} href="/movies" />,
    },
    {
      id: "popular",
      node: <FilmRow title="Popular movies" films={popularMovies} href="/movies" />,
    },
    {
      id: "mylist",
      node: <MyListRow films={films} />,
    },
  ];

  return (
    <>
      <LiveHero initial={featured} />
      <div className="relative z-10">
        <OrderedSections sections={sections} />
      </div>
    </>
  );
}
