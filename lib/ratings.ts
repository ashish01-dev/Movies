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
  // Always request TMDB's original file (any cached size segment — w500
  // posters included when no backdrop exists) so fullscreen surfaces get
  // maximum detail; the image optimizer then serves the right pixel size.
  return src.includes("image.tmdb.org") ? src.replace(/\/(w\d+|original)\//, "/original/") : src;
}

export function metaColor(score: number): string {
  if (score >= 75) return "#66cc33";
  if (score >= 50) return "#ffcc33";
  return "#ff3333";
}
