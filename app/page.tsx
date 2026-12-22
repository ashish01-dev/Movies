import { ContinueWatching } from "@/components/cards/continue-watching";
import { FilmRow } from "@/components/cards/film-row";
import { LandscapeCard } from "@/components/cards/landscape-card";
import { LiveHero } from "@/components/cards/live-hero";
import { LiveNewReleases } from "@/components/cards/live-new-releases";
import { MyListRow } from "@/components/cards/my-list-row";
import { OrderedSections } from "@/components/media/ordered-sections";
import { RankedRow } from "@/components/cards/ranked-row";
import { ScrollRow } from "@/components/cards/scroll-row";
import { getFilms, getHeroFilms, getNewReleases, getTopRated } from "@/lib/server/catalog";

const UPCOMING_PILLS = ["In 2 days", "In 3 days", "Next week", "In 5 days", "Coming soon", "In 1 week"];

export default async function HomePage() {
  const [films, heroFilms, newlyReleased] = await Promise.all([getFilms(), getHeroFilms(), getNewReleases()]);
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
      id: "trending-movies",
      node: <FilmRow title="Trending movies this week" films={trending} href="/movies" priorityCount={5} />,
    },
    {
      id: "top10",
      node: <RankedRow title="Top 10 movies on Amovies" films={topMovies} />,
    },
    {
      id: "trending-series",
      node: <FilmRow title="Trending series this week" films={series} href="/series" />,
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
