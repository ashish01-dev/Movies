import "server-only";

import { ALL_FILMS, SHORTS } from "@/lib/movies-data";
import { getTitleLogo, getTmdbCatalog, getTmdbFilmBySlug, hasTmdbCredentials, parseTmdbSlug } from "@/lib/tmdb";

/** Attaches official title-logo artwork to featured TMDB titles (hero surfaces). */
export async function withLogos(films: Film[]): Promise<Film[]> {
  const targets = films.filter((f) => f.featured && !f.logo && f.slug.startsWith("tmdb-"));
  if (targets.length === 0) return films;
  const logos = await Promise.all(
    targets.map(async (film) => {
      const parsed = parseTmdbSlug(film.slug);
      return parsed ? getTitleLogo(parsed.kind, parsed.id).catch(() => undefined) : undefined;
    }),
  );
  const bySlug = new Map(targets.map((f, i) => [f.slug, logos[i]]));
  return films.map((f) => (bySlug.get(f.slug) ? { ...f, logo: bySlug.get(f.slug) } : f));
}
import type { Film } from "@/lib/types";

/**
 * Catalog access.
 *
 * With TMDB credentials set (TMDB_READ_ACCESS_TOKEN / TMDB_API_KEY) the
 * catalog is fetched live from TMDB (cached 24h by Next's fetch cache) and
 * the playable open-cinema shorts are appended. Without credentials — or
 * if TMDB is unreachable — it falls back to the built-in demo catalog in
 * lib/movies-data.ts, so the site never breaks.
 */
export const volume = "Volume 02 · Blockbuster Season";

let cache: Promise<Film[]> | null = null;
let cacheAt = 0;
const CACHE_TTL_MS = 60 * 60 * 1000;

export function getFilms(): Promise<Film[]> {
  if (!cache || Date.now() - cacheAt > CACHE_TTL_MS) {
    cacheAt = Date.now();
    cache = (async () => {
      if (!hasTmdbCredentials()) return ALL_FILMS;
      try {
        const tmdbFilms = await getTmdbCatalog();
        if (tmdbFilms.length === 0) return ALL_FILMS;
        return [...tmdbFilms, ...SHORTS];
      } catch (error) {
        console.error("[catalog] TMDB fetch failed, using demo catalog:", error);
        cache = null;
        return ALL_FILMS;
      }
    })();
  }
  return cache;
}

export async function getFilm(slug: string): Promise<Film | undefined> {
  const films = await getFilms();
  const basic = films.find((film) => film.slug === slug);
  if (!basic) {
    // Title found via live TMDB search but not in the cached catalog —
    // fetch its details straight from TMDB by slug.
    if (slug.startsWith("tmdb-")) {
      try {
        return await getTmdbFilmBySlug(slug);
      } catch {
        return undefined;
      }
    }
    return undefined;
  }
  if (basic.slug.startsWith("tmdb-")) {
    try {
      const detailed = await getTmdbFilmBySlug(slug);
      if (detailed) return { ...basic, ...detailed, featured: basic.featured, badge: basic.badge, collection: basic.collection };
    } catch {
      // fall through to the list-level data
    }
  }
  return basic;
}

export function getFeatured(films: Film[]): Film[] {
  const featured = films.filter((film) => film.featured);
  return featured.length > 0 ? featured : films.slice(0, 5);
}

export function getRelated(films: Film[], film: Film, limit = 6): Film[] {
  return films
    .filter((candidate) => candidate.slug !== film.slug)
    .map((candidate) => ({
      film: candidate,
      overlap: candidate.genres.filter((genre) => film.genres.includes(genre)).length,
    }))
    .sort((a, b) => b.overlap - a.overlap || (b.film.ratings?.imdb ?? b.film.rating) - (a.film.ratings?.imdb ?? a.film.rating))
    .slice(0, limit)
    .map((entry) => entry.film);
}

export function getNextFilm(films: Film[], slug: string): Film | undefined {
  if (films.length === 0) return undefined;
  const index = films.findIndex((film) => film.slug === slug);
  if (index === -1) return films[0];
  return films[(index + 1) % films.length];
}

export function getGenres(films: Film[]): string[] {
  return [...new Set(films.flatMap((film) => film.genres))].sort((a, b) => a.localeCompare(b));
}

export function getByGenre(films: Film[], genre: string): Film[] {
  return films.filter((film) => film.genres.includes(genre));
}

export function getTopRated(films: Film[], limit = 10): Film[] {
  return [...films]
    .sort((a, b) => (b.ratings?.imdb ?? b.rating) - (a.ratings?.imdb ?? a.rating))
    .slice(0, limit);
}
