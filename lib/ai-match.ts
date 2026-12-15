import type { Film } from "@/lib/types";

/**
 * Plot-aware matching for AI Search: tokenizes a free-text description,
 * maps mood/genre words to genres, and scores titles by title/genre/
 * synopsis/cast overlap. Shared by the client (instant local matches)
 * and the server route (which also pulls TMDB discover results).
 */
const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "of", "to", "in", "on", "at", "for", "with", "about",
  "movie", "movies", "film", "films", "watch", "show", "something", "like", "want",
  "please", "find", "recommend", "suggest", "that", "this", "it", "is", "are", "was",
  "who", "where", "when", "one", "two", "story", "about", "im", "i'm", "me", "my",
]);

export function tokenize(text: string): string[] {
  return [...new Set(text.toLowerCase().replace(/[^a-z0-9\s']/g, " ").split(/\s+/))]
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

interface GenreHint {
  words: string[];
  genres: string[];
  tmdbIds: number[];
}

export const GENRE_HINTS: GenreHint[] = [
  { words: ["space", "sci-fi", "scifi", "science fiction", "galaxy", "alien", "planet", "robot", "future", "time travel"], genres: ["Science Fiction"], tmdbIds: [878] },
  { words: ["crime", "detective", "murder", "mafia", "gangster", "heist", "robbery"], genres: ["Crime"], tmdbIds: [80] },
  { words: ["dark", "gritty", "thriller", "suspense", "twist", "puzzle", "mind", "dream"], genres: ["Thriller", "Crime"], tmdbIds: [53, 80] },
  { words: ["sad", "emotional", "tear", "cry", "beautiful", "heartbreak", "loss", "grief"], genres: ["Drama"], tmdbIds: [18] },
  { words: ["funny", "comedy", "laugh", "hilarious"], genres: ["Comedy"], tmdbIds: [35] },
  { words: ["kids", "family", "children", "animated", "animation", "anime", "feel-good", "feel good"], genres: ["Animation", "Family"], tmdbIds: [16, 10751] },
  { words: ["horror", "scary", "ghost", "haunted", "vampire", "zombie", "demon"], genres: ["Horror"], tmdbIds: [27] },
  { words: ["action", "fight", "war", "battle", "superhero", "marvel"], genres: ["Action"], tmdbIds: [28] },
  { words: ["love", "romantic", "romance", "wedding"], genres: ["Romance"], tmdbIds: [10749] },
  { words: ["adventure", "journey", "quest", "ocean", "sea", "treasure", "mountain"], genres: ["Adventure"], tmdbIds: [12] },
  { words: ["music", "musical", "band", "singer"], genres: ["Music"], tmdbIds: [10402] },
  { words: ["history", "historical", "king", "queen", "empire", "war period"], genres: ["History", "War"], tmdbIds: [36, 10752] },
  { words: ["cowboy", "western", "outlaw"], genres: ["Western"], tmdbIds: [37] },
];

export function genreHintsFor(text: string): GenreHint[] {
  const lower = text.toLowerCase();
  return GENRE_HINTS.filter((hint) => hint.words.some((w) => lower.includes(w)));
}

export function tmdbGenreIdsFor(text: string): number[] {
  return [...new Set(genreHintsFor(text).flatMap((h) => h.tmdbIds))];
}

export function scoreFilmForQuery(film: Film, query: string, tokens: string[]): number {
  const hints = genreHintsFor(query);
  let score = 0;

  const title = film.title.toLowerCase();
  for (const token of tokens) {
    if (title.includes(token)) score += 6;
  }

  const genreNames = film.genres.map((g) => g.toLowerCase());
  for (const hint of hints) {
    for (const genre of hint.genres) {
      if (genreNames.includes(genre.toLowerCase())) score += 7;
    }
  }
  for (const token of tokens) {
    if (genreNames.some((g) => g.includes(token))) score += 4;
  }

  const synopsis = (film.synopsis ?? "").toLowerCase();
  let synopsisHits = 0;
  for (const token of tokens) {
    if (synopsis.includes(token)) synopsisHits += 1;
  }
  score += Math.min(synopsisHits, 8);

  const people = `${film.director} ${film.cast.join(" ")}`.toLowerCase();
  for (const token of tokens) {
    if (people.includes(token)) score += 4;
  }

  const lowerQuery = query.toLowerCase();
  if ((lowerQuery.includes("short") || lowerQuery.includes("quick")) && film.runtime > 0 && film.runtime <= 65) score += 8;
  if (lowerQuery.includes("long") && film.runtime >= 150) score += 3;

  return score;
}

export function aiMatchFilms(films: Film[], query: string, limit = 18): Film[] {
  const tokens = tokenize(query);
  if (tokens.length === 0 && genreHintsFor(query).length === 0) return [];
  return films
    .map((film) => ({ film, score: scoreFilmForQuery(film, query, tokens) }))
    .filter((x) => x.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.film.ratings?.tmdb ?? b.film.rating) - (a.film.ratings?.tmdb ?? a.film.rating),
    )
    .slice(0, limit)
    .map((x) => x.film);
}
