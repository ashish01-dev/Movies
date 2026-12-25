import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PlayerShell } from "@/components/player/player-shell";
import { VidriftPlayer } from "@/components/player/vidrift-player";
import { getFilm, getFilms, getNextFilm } from "@/lib/server/catalog";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const film = await getFilm(slug);
  if (!film) return { title: "Not found" };
  return {
    title: `Watch ${film.title}`,
    description: film.synopsis,
    robots: { index: false },
  };
}

export default async function WatchPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ s?: string; e?: string; src?: string }>;
}) {
  const { slug } = await params;
  const { s, e, src } = await searchParams;
  const isTmdbTitle = /^tmdb-(movie|series)-\d+$/.test(slug);
  const [films, film] = await Promise.all([
    isTmdbTitle ? Promise.resolve([]) : getFilms(),
    getFilm(slug),
  ]);
  if (!film) notFound();

  const nextFilm = getNextFilm(films, film.slug);
  const next = nextFilm
    ? { slug: nextFilm.slug, title: nextFilm.title, poster: nextFilm.poster, year: nextFilm.year }
    : null;

  const season = Math.max(1, Number(s) || 1);
  const episode = Math.max(1, Number(e) || 1);

  // TMDB titles stream through VidRift; everything else (open-cinema
  // shorts with real files) keeps the built-in player shell.
  if (/^tmdb-(movie|series)-\d+$/.test(film.slug)) {
    return <VidriftPlayer film={film} next={next} season={season} episode={episode} initialSource={src} />;
  }

  return <PlayerShell film={film} next={next} />;
}
