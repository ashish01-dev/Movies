import type { Film, Ratings } from "@/lib/types";

/** All four headline scores for a title, with sane fallbacks for older entries. */
export function getRatings(film: Film): Ratings {
  if (film.ratings) return film.ratings;
  const score = film.rating;
  return {
    imdb: score,
    imdbVotes: "—",
    rottenTomatoes: Math.round(score * 10),
    metacritic: Math.round(score * 10),
    tmdb: Math.round(score * 10) / 10,
  };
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
