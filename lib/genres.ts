/** TMDB genre tables (shared by server fetches and client routing). */

export interface GenreDef {
  name: string;
  slug: string;
  movieId?: number;
  tvId?: number;
}

export const GENRES: GenreDef[] = [
  { name: "Action", slug: "action", movieId: 28, tvId: 10759 },
  { name: "Adventure", slug: "adventure", movieId: 12, tvId: 10759 },
  { name: "Animation", slug: "animation", movieId: 16, tvId: 16 },
  { name: "Comedy", slug: "comedy", movieId: 35, tvId: 35 },
  { name: "Crime", slug: "crime", movieId: 80, tvId: 80 },
  { name: "Documentary", slug: "documentary", movieId: 99, tvId: 99 },
  { name: "Drama", slug: "drama", movieId: 18, tvId: 18 },
  { name: "Family", slug: "family", movieId: 10751, tvId: 10751 },
  { name: "Fantasy", slug: "fantasy", movieId: 14, tvId: 10765 },
  { name: "History", slug: "history", movieId: 36 },
  { name: "Horror", slug: "horror", movieId: 27, tvId: 9648 },
  { name: "Kids", slug: "kids", tvId: 10762 },
  { name: "Music", slug: "music", movieId: 10402 },
  { name: "Mystery", slug: "mystery", movieId: 9648, tvId: 9648 },
  { name: "News", slug: "news", tvId: 10763 },
  { name: "Reality", slug: "reality", tvId: 10764 },
  { name: "Romance", slug: "romance", movieId: 10749, tvId: 18 },
  { name: "Science Fiction", slug: "science-fiction", movieId: 878, tvId: 10765 },
  { name: "Soap", slug: "soap", tvId: 10766 },
  { name: "Talk", slug: "talk", tvId: 10767 },
  { name: "Thriller", slug: "thriller", movieId: 53, tvId: 80 },
  { name: "TV Movie", slug: "tv-movie", movieId: 10770 },
  { name: "War", slug: "war", movieId: 10752, tvId: 10768 },
  { name: "War & Politics", slug: "war-and-politics", tvId: 10768 },
  { name: "Western", slug: "western", movieId: 37, tvId: 37 },
];

export function genreSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function genreBySlug(slug: string): GenreDef | undefined {
  return GENRES.find((g) => g.slug === slug);
}

export function genreIdFor(def: GenreDef, kind: "movie" | "series"): number | undefined {
  return kind === "movie" ? def.movieId : def.tvId;
}

/** id → display name (movie ids win on collisions; names are near-identical). */
export const GENRE_NAME_BY_ID: Record<number, string> = Object.fromEntries(
  GENRES.flatMap((g) =>
    [g.movieId, g.tvId].filter((id): id is number => id != null).map((id) => [id, g.name]),
  ),
);
