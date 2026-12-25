import "server-only";

import { unstable_cache } from "next/cache";
import { ALL_FILMS, SHORTS } from "@/lib/movies-data";
import { rankScore } from "@/lib/ratings";
import { attachExternalRatings } from "@/lib/server/ratings";
import { getNewReleases as fetchNewReleases, getTitleLogo, getTmdbCatalog, getTmdbFilmBySlug, getTrendingHero, hasTmdbCredentials, parseTmdbSlug } from "@/lib/server/tmdb";

const logoCache = new Map<string, string | undefined>();

/**
 * Attaches official title-logo artwork (each title's own brand lettering)
 * to every TMDB title that has one. Results (including "none found") are
 * memoized per process, and TMDB responses are fetch-cached 24h, so this
 * costs one parallel sweep on a cold start and ~nothing afterwards.
 */
export async function withLogos(films: Film[]): Promise<Film[]> {
  const targets = films.filter((f) => !f.logo && f.slug.startsWith("tmdb-") && !logoCache.has(f.slug));
  // Bounded concurrency: logo requests stream without a barrier between
  // batches, and per-title memoisation prevents duplicate TMDB hits.
  let next = 0;
  const workers = Array.from({ length: Math.min(10, targets.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= targets.length) return;
      const film = targets[index];
      const parsed = parseTmdbSlug(film.slug);
      const logo = parsed ? await getTitleLogo(parsed.kind, parsed.id).catch(() => undefined) : undefined;
      logoCache.set(film.slug, logo);
    }
  });
  await Promise.all(workers);
  return films.map((f) => {
    if (f.logo) return f;
    const logo = logoCache.get(f.slug);
    return logo ? { ...f, logo } : f;
  });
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

let cacheData: Film[] | null = null;
let cacheAt = 0;
let cachePromise: Promise<Film[]> | null = null;
const CACHE_TTL_MS = 60 * 60 * 1000;
// Hero + Newly released rows refresh more often than the main catalog so
// the homepage tracks TMDB's now-playing / on-the-air lists.
const RELEASE_TTL_MS = 15 * 60 * 1000;

/**
 * A cold Worker isolate must otherwise re-run the list + detail enrichment
 * before it can render. Persist that finished, serialisable catalog in the
 * Next incremental cache (R2 on Cloudflare) so a new isolate only reads one
 * cached value instead of rebuilding it from dozens of TMDB requests.
 */
const getCachedCatalog = unstable_cache(
  async () => {
    const [tmdbFilms, shorts] = await Promise.all([
      getTmdbCatalog(),
      attachExternalRatings(SHORTS).catch(() => SHORTS),
    ]);
    if (tmdbFilms.length === 0) throw new Error("TMDB returned an empty catalog");
    return [...tmdbFilms, ...shorts];
  },
  ["amovies:tmdb-catalog:v1"],
  { revalidate: 3600 },
);

/** Returns null when TMDB is unavailable (callers fall back, uncached). */
async function loadCatalog(): Promise<Film[] | null> {
  if (!hasTmdbCredentials()) return null;
  try {
    const films = await getCachedCatalog();
    return films.length > 0 ? films : null;
  } catch (error) {
    console.error("[catalog] TMDB fetch failed, using demo catalog:", error);
    return null;
  }
}

/**
 * Stale-while-revalidate: once loaded, pages always serve the cached
 * catalog instantly; past the TTL the next request quietly refreshes it
 * in the background so the following load shows the newest data.
 */
export function getFilms(): Promise<Film[]> {
  const now = Date.now();
  if (cacheData && now - cacheAt <= CACHE_TTL_MS) return Promise.resolve(cacheData);
  if (cacheData) {
    if (!cachePromise) {
      cachePromise = loadCatalog()
        .then((fresh) => {
          if (fresh) {
            cacheData = fresh;
            cacheAt = Date.now();
          }
          cachePromise = null;
          return cacheData ?? ALL_FILMS;
        })
        .catch(() => {
          cachePromise = null;
          return cacheData ?? ALL_FILMS;
        });
    }
    return Promise.resolve(cacheData);
  }
  if (!cachePromise) {
    cachePromise = loadCatalog().then((fresh) => {
      cachePromise = null;
      if (fresh) {
        cacheData = fresh;
        cacheAt = Date.now();
        return fresh;
      }
      return ALL_FILMS;
    });
  }
  return cachePromise;
}

let heroData: Film[] | null = null;
let heroAt = 0;
let heroPromise: Promise<Film[]> | null = null;

async function loadHero(): Promise<Film[] | null> {
  try {
    // Today's TMDB trending titles, in rank order; getTrendingHero already
    // resolves official logos, TOP 10 ranks + real external ratings.
    const trending = await getTrendingHero(6);
    if (trending.length === 0) return null;
    return trending;
  } catch {
    return null;
  }
}

/**
 * Homepage hero rotation: today's TMDB trending movies + series. Same
 * stale-while-revalidate contract as getFilms — the
 * first-ever load fetches fresh, every later load is instant from cache
 * and silently refreshes in the background past the TTL.
 */
export function getHeroFilms(): Promise<Film[]> {
  const now = Date.now();
  if (heroData && now - heroAt <= RELEASE_TTL_MS) return Promise.resolve(heroData);
  if (heroData) {
    if (!heroPromise) {
      heroPromise = loadHero()
        .then((fresh) => {
          if (fresh && fresh.length > 0) {
            heroData = fresh;
            heroAt = Date.now();
          }
          heroPromise = null;
          return heroData ?? [];
        })
        .catch(() => {
          heroPromise = null;
          return heroData ?? [];
        });
    }
    return Promise.resolve(heroData);
  }
  if (!heroPromise) {
    heroPromise = loadHero().then(async (fresh) => {
      heroPromise = null;
      if (fresh && fresh.length > 0) {
        heroData = fresh;
        heroAt = Date.now();
        return fresh;
      }
      const films = await getFilms();
      const fallback = films.filter((f) => f.featured).slice(0, 6);
      return fallback.length > 0 ? fallback : films.slice(0, 6);
    });
  }
  return heroPromise;
}

let newData: Film[] | null = null;
let newAt = 0;
let newPromise: Promise<Film[]> | null = null;

/** Homepage "Newly released" row — stale-while-revalidate like the hero. */
export function getNewReleases(): Promise<Film[]> {
  const now = Date.now();
  if (newData && now - newAt <= RELEASE_TTL_MS) return Promise.resolve(newData);
  if (!newPromise) {
    newPromise = fetchNewReleases(14)
      .then((fresh) => {
        newPromise = null;
        if (fresh.length > 0) {
          newData = fresh;
          newAt = Date.now();
          return fresh;
        }
        return newData ?? [];
      })
      .catch(() => {
        newPromise = null;
        return newData ?? [];
      });
  }
  // Serve stale instantly when available; await only on a cold cache.
  return newData ? Promise.resolve(newData) : newPromise;
}

export async function getFilm(slug: string): Promise<Film | undefined> {
  // TMDB detail pages have all their own metadata and recommendations; do
  // not make them wait for a catalog sweep merely to recover list-only
  // fields. The catalog is only consulted when the direct lookup misses.
  if (parseTmdbSlug(slug)) {
    const detailed = await getTmdbFilmBySlug(slug).catch(() => undefined);
    if (detailed) return detailed;
  }
  const films = await getFilms();
  return films.find((film) => film.slug === slug);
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
    .sort((a, b) => b.overlap - a.overlap || rankScore(b.film) - rankScore(a.film))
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
    .sort((a, b) => rankScore(b) - rankScore(a))
    .slice(0, limit);
}
