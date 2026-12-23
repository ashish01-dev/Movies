import type { Film, Ratings } from "@/lib/types";

/**
 * Headline scores for a title. Never invents IMDb / RT / Metacritic values:
 * only what was actually fetched (or curated for the open-cinema shorts) is
 * present. A lightweight film with only TMDB's list score yields `{ tmdb }`.
 */
export function getRatings(film: Film): Ratings {
  if (film.ratings) return film.ratings;
  return typeof film.rating === "number" && film.rating > 0 ? { tmdb: Math.round(film.rating * 10) / 10 } : {};
}

/** Best available score for ranking/sorting (IMDb first, then TMDB). */
export function rankScore(film: Pick<Film, "ratings" | "rating">): number {
  return film.ratings?.imdb ?? film.ratings?.tmdb ?? film.rating ?? 0;
}

/** True when any of the four scores is available. */
export function hasRatings(ratings: Ratings): boolean {
  return (
    ratings.imdb !== undefined ||
    ratings.rottenTomatoes !== undefined ||
    ratings.metacritic !== undefined ||
    ratings.tmdb !== undefined
  );
}

export function backdropOf(film: Film): string {
  const src = film.backdrop ?? film.poster;
  // Use TMDB's w1280 backdrop (already the size on every Film) — the image
  // optimizer serves the exact pixel width per device. Avoids fetching
  // multi-megabyte originals through the optimizer on first paint.
  return src.includes("image.tmdb.org") ? src.replace(/\/t\/p\/original\//, "/t/p/w1280/") : src;
}

export function metaColor(score: number): string {
  if (score >= 75) return "#66cc33";
  if (score >= 50) return "#ffcc33";
  return "#ff3333";
}
