import "server-only";

import { GENRE_NAME_BY_ID } from "@/lib/genres";
import { attachExternalRatings } from "@/lib/server/ratings";
import type { CastMember, Film, ReviewQuote } from "@/lib/types";

/**
 * TMDB client (server-only). Uses TMDB_READ_ACCESS_TOKEN (preferred) or
 * TMDB_API_KEY from the environment. All responses are cached by Next's
 * fetch cache (24h) so list/detail pages stay fast after the first hit.
 * Throws on failure — lib/catalog.ts catches and falls back to the demo
 * catalog, so the site never breaks if TMDB is unreachable.
 */

const BASE = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p";

export function hasTmdbCredentials(): boolean {
  return Boolean(process.env.TMDB_READ_ACCESS_TOKEN || process.env.TMDB_API_KEY);
}

async function tmdbFetch(path: string, revalidate = 86400): Promise<unknown> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  const separator = path.includes("?") ? "&" : "?";
  const url = token ? `${BASE}${path}` : `${BASE}${path}${separator}api_key=${process.env.TMDB_API_KEY ?? ""}`;
  const init: RequestInit = {
    headers: token ? { Authorization: `Bearer ${token}`, accept: "application/json" } : { accept: "application/json" },
    next: { revalidate },
    // Hard ceiling per attempt so a hung TMDB edge connection can never
    // stall a page/API response indefinitely (retried once below).
    signal: AbortSignal.timeout(9000),
  };
  // One retry on transient failures (5xx / connection reset) — keeps the
  // search and title APIs from surfacing an occasional flaky response.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, init);
      if (res.ok) return res.json();
      if (res.status < 500 || attempt === 1) throw new Error(`TMDB ${res.status} for ${path}`);
    } catch (error) {
      if (attempt === 1) throw error;
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`TMDB failed for ${path}`);
}

interface TmdbListItem {
  id: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  overview?: string;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  vote_average?: number;
  vote_count?: number;
  popularity?: number;
}

interface TmdbGenre {
  id: number;
  name: string;
}

// Genre id → name lives in lib/genres.ts (shared with client routing).

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States", GB: "United Kingdom", KR: "South Korea", JP: "Japan", FR: "France",
  DE: "Germany", IT: "Italy", ES: "Spain", IN: "India", CA: "Canada", AU: "Australia",
  CN: "China", HK: "Hong Kong", TW: "Taiwan", BR: "Brazil", MX: "Mexico", RU: "Russia",
  DK: "Denmark", SE: "Sweden", NO: "Norway", FI: "Finland", NL: "Netherlands", BE: "Belgium",
  CH: "Switzerland", AT: "Austria", PL: "Poland", TR: "Turkey", AR: "Argentina", ZA: "South Africa",
};

type Kind = "movie" | "series";

interface CrewMember {
  name: string;
  job?: string;
}

interface CastEntry {
  id?: number;
  name: string;
  character?: string;
  profile_path?: string | null;
  order?: number;
}

interface TmdbDetail {
  id: number;
  title?: string;
  name?: string;
  overview?: string;
  tagline?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  episode_run_time?: number[];
  vote_average?: number;
  vote_count?: number;
  genres?: TmdbGenre[];
  credits?: { cast?: CastEntry[]; crew?: CrewMember[] };
  created_by?: Array<{ name: string }>;
  number_of_seasons?: number;
  number_of_episodes?: number;
  seasons?: Array<{ season_number?: number; episode_count?: number; name?: string }>;
  origin_country?: string[];
  spoken_languages?: Array<{ english_name?: string; name?: string }>;
  production_companies?: Array<{ name: string }>;
  networks?: Array<{ name: string }>;
  release_dates?: { results?: Array<{ iso_3166_1?: string; release_dates?: Array<{ certification?: string }> }> };
  content_ratings?: { results?: Array<{ iso_3166_1?: string; rating?: string }> };
  external_ids?: { imdb_id?: string | null };
  reviews?: { results?: Array<{ author?: string; content?: string; author_details?: { rating?: number | null } }> };
}

function posterUrl(path?: string | null, size: "w500" | "w780" = "w500") {
  return path ? `${IMG}/${size}${path}` : "/media/artwork/sintel-poster.jpg";
}

function backdropUrl(path?: string | null) {
  return path ? `${IMG}/w1280${path}` : undefined;
}

function formatDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

function yearOf(iso?: string): number {
  const y = iso ? Number(iso.slice(0, 4)) : NaN;
  return Number.isFinite(y) && y > 0 ? y : new Date().getFullYear();
}

function basicFilm(item: TmdbListItem, kind: Kind): Film {
  const title = item.title ?? item.name ?? "Untitled";
  const date = item.release_date ?? item.first_air_date;
  const vote = item.vote_average ?? 0;
  return {
    slug: `tmdb-${kind}-${item.id}`,
    title,
    tagline: "",
    year: yearOf(date),
    runtime: kind === "series" ? 50 : 110,
    rating: vote,
    certification: "—",
    genres: (item.genre_ids ?? []).map((id) => GENRE_NAME_BY_ID[id]).filter(Boolean),
    director: "",
    cast: [],
    studio: kind === "series" ? "TV Series" : "Film",
    synopsis: item.overview ?? "",
    poster: posterUrl(item.poster_path),
    backdrop: backdropUrl(item.backdrop_path),
    accent: "#7dd3fc",
    license: "Demo catalog",
    licenseUrl: "#",
    sourceUrl: "",
    sources: [],
    contentKind: kind,
    releaseDate: formatDate(date),
    // Only TMDB's own score is known from a list item; IMDb / RT / Metacritic
    // are attached later from their real sources (never derived from this).
    ratings: vote > 0 ? { tmdb: Math.round(vote * 10) / 10 } : undefined,
  };
}

function certificationOf(detail: TmdbDetail, kind: Kind): string {
  if (kind === "movie") {
    const us = detail.release_dates?.results?.find((r) => r.iso_3166_1 === "US");
    return us?.release_dates?.find((r) => r.certification)?.certification || "—";
  }
  const us = detail.content_ratings?.results?.find((r) => r.iso_3166_1 === "US");
  return us?.rating || "TV-MA";
}

function enrich(film: Film, detail: TmdbDetail, kind: Kind): Film {
  const credits = detail.credits;
  const castEntries = [...(credits?.cast ?? [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  const castDetails: CastMember[] = castEntries.slice(0, 10).map((c) => ({
    name: c.name,
    character: c.character || undefined,
    photo: c.profile_path ? `${IMG}/w185${c.profile_path}` : undefined,
    tmdbId: c.id,
  }));

  let director = "";
  let writers: string[] = [];
  if (kind === "movie") {
    director = credits?.crew?.find((c) => c.job === "Director")?.name ?? "";
    writers = [...new Set((credits?.crew ?? []).filter((c) => ["Writer", "Screenplay", "Author", "Novel"].includes(c.job ?? "")).map((c) => c.name))].slice(0, 3);
  } else {
    director = detail.created_by?.map((c) => c.name).join(", ") ?? "";
    writers = detail.created_by?.map((c) => c.name) ?? [];
  }

  const runtime =
    kind === "series"
      ? (detail.episode_run_time?.[0] ?? film.runtime)
      : (detail.runtime ?? film.runtime);

  const reviews: ReviewQuote[] = (detail.reviews?.results ?? []).slice(0, 3).map((r) => ({
    source: "TMDB review",
    author: r.author ?? "Anonymous",
    quote: (r.content ?? "").replace(/\s+/g, " ").trim().slice(0, 240),
    score: r.author_details?.rating != null ? `${r.author_details.rating}/10` : undefined,
  })).filter((r) => r.quote.length > 20);

  const tmdbVote = detail.vote_average ?? film.ratings?.tmdb;

  return {
    ...film,
    imdbId: detail.external_ids?.imdb_id || film.imdbId,
    ratings:
      tmdbVote !== undefined && tmdbVote > 0
        ? { ...(film.ratings ?? {}), tmdb: Math.round(tmdbVote * 10) / 10 }
        : film.ratings,
    tagline: detail.tagline || film.tagline,
    runtime: runtime || film.runtime,
    certification: certificationOf(detail, kind),
    genres: detail.genres?.length ? detail.genres.map((g) => g.name) : film.genres,
    director: director || film.director,
    cast: castDetails.map((c) => c.name),
    castDetails: castDetails.length ? castDetails : undefined,
    writers: writers.length ? writers : undefined,
    studio: detail.production_companies?.[0]?.name ?? detail.networks?.[0]?.name ?? film.studio,
    country: detail.origin_country?.[0] ? (COUNTRY_NAMES[detail.origin_country[0]] ?? detail.origin_country[0]) : film.country,
    language: detail.spoken_languages?.[0]?.english_name ?? film.language,
    releaseDate: formatDate(detail.release_date ?? detail.first_air_date) ?? film.releaseDate,
    poster: detail.poster_path ? posterUrl(detail.poster_path) : film.poster,
    backdrop: backdropUrl(detail.backdrop_path) ?? film.backdrop,
    synopsis: detail.overview || film.synopsis,
    seasons: kind === "series" ? detail.number_of_seasons : undefined,
    episodes: kind === "series" ? detail.number_of_episodes : undefined,
    seasonDetails:
      kind === "series"
        ? (detail.seasons ?? [])
            .filter((s) => (s.season_number ?? 0) > 0 && (s.episode_count ?? 0) > 0)
            .map((s) => ({ season: s.season_number!, episodes: s.episode_count!, name: s.name || undefined }))
        : undefined,
    reviews: reviews.length ? reviews : undefined,
  };
}

async function fetchListPage(path: string): Promise<TmdbListItem[]> {
  // Lists refresh hourly so new releases/trending shifts appear quickly;
  // per-title details stay cached for 24h (see fetchDetail callers).
  const data = (await tmdbFetch(path, 3600)) as { results?: TmdbListItem[] };
  return data.results ?? [];
}

/** Discover titles by TMDB genre ids (used by AI search). Basics only — no per-title detail calls. */
export async function discoverByGenres(kind: Kind, genreIds: number[]): Promise<Film[]> {
  if (genreIds.length === 0) return [];
  const segment = kind === "movie" ? "movie" : "tv";
  const data = (await tmdbFetch(
    `/discover/${segment}?language=en-US&sort_by=vote_average.desc&vote_count.gte=100&include_adult=false&page=1&with_genres=${genreIds.join("|")}`,
    3600,
  )) as { results?: TmdbListItem[] };
  return (data.results ?? []).map((item) => basicFilm(item, kind));
}

async function fetchDetail(kind: Kind, id: number, withReviews: boolean): Promise<TmdbDetail> {
  // TMDB rejects append params that don't apply to the media type
  // (movies: release_dates, TV: content_ratings) — send only valid ones.
  // Note: our internal kind is "series" but TMDB's endpoint segment is "tv".
  const segment = kind === "movie" ? "movie" : "tv";
  const base = kind === "movie" ? "credits,release_dates,external_ids" : "credits,content_ratings,external_ids";
  const append = withReviews ? `${base},reviews` : base;
  return (await tmdbFetch(`/${segment}/${id}?language=en-US&append_to_response=${append}`)) as TmdbDetail;
}

async function enrichMany(entries: Array<{ film: Film; kind: Kind; id: number }>): Promise<Film[]> {
  const out: Film[] = [];
  const BATCH = 20;
  for (let i = 0; i < entries.length; i += BATCH) {
    const batch = entries.slice(i, i + BATCH);
    const enriched = await Promise.all(
      batch.map(async (entry) => {
        try {
          const detail = await fetchDetail(entry.kind, entry.id, false);
          return enrich(entry.film, detail, entry.kind);
        } catch {
          return entry.film;
        }
      }),
    );
    out.push(...enriched);
  }
  return out;
}

interface ListSpec {
  path: string;
  kind: Kind;
  collection: string;
  limit: number;
}

const LIST_SPECS: ListSpec[] = [
  { path: "/trending/movie/day?language=en-US&page=1", kind: "movie", collection: "Trending", limit: 10 },
  { path: "/trending/tv/day?language=en-US&page=1", kind: "series", collection: "Trending", limit: 8 },
  { path: "/movie/popular?language=en-US&page=1", kind: "movie", collection: "Popular", limit: 8 },
  { path: "/tv/popular?language=en-US&page=1", kind: "series", collection: "Popular", limit: 6 },
  { path: "/movie/top_rated?language=en-US&page=1", kind: "movie", collection: "Top Rated", limit: 8 },
  { path: "/discover/tv?language=en-US&sort_by=vote_average.desc&vote_count.gte=150&page=1", kind: "series", collection: "Top Rated", limit: 5 },
];

export async function getTmdbCatalog(): Promise<Film[]> {
  const lists = await Promise.all(
    LIST_SPECS.map(async (spec) => ({ spec, items: await fetchListPage(spec.path) })),
  );

  const seen = new Set<string>();
  const entries: Array<{ film: Film; kind: Kind; id: number }> = [];
  const featuredSlugs = new Set<string>();

  lists.forEach(({ spec, items }, listIndex) => {
    items.slice(0, spec.limit).forEach((item, itemIndex) => {
      const film = basicFilm(item, spec.kind);
      if (seen.has(film.slug)) return;
      seen.add(film.slug);
      film.collection = spec.collection;
      // Hero rotation: top trending movies + top trending series
      if (listIndex === 0 && itemIndex < 3) featuredSlugs.add(film.slug);
      if (listIndex === 1 && itemIndex < 2) featuredSlugs.add(film.slug);
      if (listIndex === 0 && itemIndex === 0) film.badge = "HOT";
      if (listIndex === 0 && itemIndex === 1) film.badge = "NEW";
      entries.push({ film, kind: spec.kind, id: item.id });
    });
  });

  const enriched = await enrichMany(entries);
  for (const film of enriched) {
    if (featuredSlugs.has(film.slug)) film.featured = true;
  }

  // Official title artwork + real external ratings run in parallel: logos
  // are fetch-cached 24h (so heroes/modals/details never flash a text
  // fallback), while ratings come from IMDb/RT/Metacritic with their own
  // 12h cache.
  const logoPromise = (async () => {
    const bySlug = new Map(enriched.map((film) => [film.slug, film]));
    for (let i = 0; i < entries.length; i += 15) {
      const batch = entries.slice(i, i + 15);
      const logos = await Promise.all(batch.map((e) => getTitleLogo(e.kind, e.id).catch(() => undefined)));
      batch.forEach((entry, j) => {
        const film = bySlug.get(entry.film.slug);
        if (film && logos[j]) film.logo = logos[j];
      });
    }
  })();
  const [rated] = await Promise.all([attachExternalRatings(enriched), logoPromise]);
  return rated;
}

export function parseTmdbSlug(slug: string): { kind: Kind; id: number } | null {
  const match = /^tmdb-(movie|series)-(\d+)$/.exec(slug);
  if (!match) return null;
  return { kind: match[1] as Kind, id: Number(match[2]) };
}

/**
 * Latest releases for the homepage hero: newest now-playing movies +
 * on-the-air series with backdrops, newest first, enriched with details.
 * Lists are cached 1h by the fetch cache (stale-while-revalidate in the
 * catalog layer keeps the homepage instant).
 */
export async function getLatestTmdbHero(limit = 6): Promise<Film[]> {
  if (!hasTmdbCredentials()) return [];
  const [movies, series] = await Promise.all([
    tmdbFetch("/movie/now_playing?language=en-US&page=1", 900).catch(() => null),
    tmdbFetch("/tv/on_the_air?language=en-US&page=1", 900).catch(() => null),
  ]);
  const dateOf = (item: TmdbListItem) => item.release_date ?? item.first_air_date ?? "";
  const entries: Array<{ film: Film; kind: Kind; id: number; date: string }> = [];
  const collect = (data: unknown, kind: Kind) => {
    const items = ((data as { results?: TmdbListItem[] } | null)?.results ?? []).filter((i) => i.backdrop_path);
    for (const item of items) entries.push({ film: basicFilm(item, kind), kind, id: item.id, date: dateOf(item) });
  };
  collect(movies, "movie");
  collect(series, "series");
  const seen = new Set<string>();
  const picked = entries
    .filter((e) => (seen.has(e.film.slug) ? false : (seen.add(e.film.slug), true)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
  const enriched = await attachExternalRatings(await enrichMany(picked));
  return enriched.map((f) => ({ ...f, featured: true }));
}

/**
 * Newest releases (now-playing movies + on-the-air series, release-date
 * desc) as lightweight list items with posters — powers the homepage
 * "Newly released" row without per-title detail calls.
 */
export async function getNewReleases(limit = 14): Promise<Film[]> {
  if (!hasTmdbCredentials()) return [];
  const [movies, series] = await Promise.all([
    tmdbFetch("/movie/now_playing?language=en-US&page=1", 900).catch(() => null),
    tmdbFetch("/tv/on_the_air?language=en-US&page=1", 900).catch(() => null),
  ]);
  const dateOf = (item: TmdbListItem) => item.release_date ?? item.first_air_date ?? "";
  const entries: Array<{ film: Film; date: string }> = [];
  const collect = (data: unknown, kind: Kind) => {
    const items = ((data as { results?: TmdbListItem[] } | null)?.results ?? []).filter((i) => i.poster_path);
    for (const item of items) entries.push({ film: basicFilm(item, kind), date: dateOf(item) });
  };
  collect(movies, "movie");
  collect(series, "series");
  const seen = new Set<string>();
  return entries
    .filter((e) => (seen.has(e.film.slug) ? false : (seen.add(e.film.slug), true)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
    .map((e) => e.film);
}

/** Official title logo artwork for a TMDB title (each movie's own lettering), or undefined. */
export async function getTitleLogo(kind: Kind, id: number): Promise<string | undefined> {
  try {
    const segment = kind === "movie" ? "movie" : "tv";
    const data = (await tmdbFetch(
      `/${segment}/${id}/images?images[limit]=100&images[types]=logo`,
      86400,
    )) as {
      logos?: Array<{ file_path?: string; vote_average?: number; iso_639_1?: string | null; width?: number; height?: number }>;
    };
    const logos = data.logos ?? [];
    const area = (l: { width?: number; height?: number }) => (l.width ?? 0) * (l.height ?? 0);
    const rank = (l: { iso_639_1?: string | null; vote_average?: number }) =>
      (l.iso_639_1 === "en" ? 2 : l.iso_639_1 == null ? 1 : 0) * 1000 + (l.vote_average ?? 0);
    const sorted = [...logos].sort((a, b) => rank(b) - rank(a) || area(b) - area(a));
    const best = sorted[0];
    if (!best?.file_path) return undefined;
    // Small artwork stays at w500; large originals render crisply at hero size.
    const size = (best.width ?? 0) >= 900 ? "original" : "w500";
    return `${IMG}/${size}${best.file_path}`;
  } catch {
    return undefined;
  }
}

export interface TmdbEpisode {
  number: number;
  name: string;
  still?: string;
  overview?: string;
  runtime?: number;
  airDate?: string;
}

/** Episode list for one TV season (names/stills for the episode picker). */
export async function getSeasonEpisodes(kind: Kind, id: number, season: number): Promise<TmdbEpisode[]> {
  if (kind !== "series" || !Number.isFinite(season) || season < 0) return [];
  try {
    const data = (await tmdbFetch(`/tv/${id}/season/${season}?language=en-US`, 86400)) as {
      episodes?: Array<{
        episode_number?: number;
        name?: string;
        still_path?: string | null;
        overview?: string;
        runtime?: number | null;
        air_date?: string;
      }>;
    };
    return (data.episodes ?? [])
      .filter((e) => (e.episode_number ?? 0) > 0)
      .map((e) => ({
        number: e.episode_number!,
        name: e.name || `Episode ${e.episode_number}`,
        still: e.still_path ? `${IMG}/w300${e.still_path}` : undefined,
        overview: e.overview || undefined,
        runtime: e.runtime ?? undefined,
        airDate: e.air_date || undefined,
      }))
      .sort((a, b) => a.number - b.number);
  } catch {
    return [];
  }
}

export async function getTmdbFilmBySlug(slug: string): Promise<Film | undefined> {
  const parsed = parseTmdbSlug(slug);
  if (!parsed) return undefined;
  const [detail, logo] = await Promise.all([fetchDetail(parsed.kind, parsed.id, true), getTitleLogo(parsed.kind, parsed.id)]);
  const basic = basicFilm(
    {
      id: parsed.id,
      title: detail.title ?? detail.name,
      overview: detail.overview,
      poster_path: detail.poster_path,
      backdrop_path: detail.backdrop_path,
      release_date: detail.release_date,
      first_air_date: detail.first_air_date,
      vote_average: detail.vote_average,
      genres: detail.genres,
    } as TmdbListItem,
    parsed.kind,
  );
  // genre_ids path produced no genres from objects — enrich() restores them
  const [film] = await attachExternalRatings([{ ...enrich(basic, detail, parsed.kind), logo }]);
  return film;
}

/* ---------------- Search (live, hits TMDB beyond the cached catalog) ---------------- */

export interface TmdbSearchPage {
  films: Film[];
  page: number;
  totalPages: number;
  totalResults: number;
}

interface TmdbMultiItem extends TmdbListItem {
  media_type?: string;
}

export async function searchTmdbTitles(query: string, page = 1): Promise<TmdbSearchPage> {
  const data = (await tmdbFetch(
    `/search/multi?language=en-US&include_adult=false&page=${page}&query=${encodeURIComponent(query)}`,
    3600,
  )) as { results?: TmdbMultiItem[]; page?: number; total_pages?: number; total_results?: number };
  const films = (data.results ?? [])
    .filter((item) => item.media_type === "movie" || item.media_type === "tv")
    .map((item) => basicFilm(item, item.media_type === "tv" ? "series" : "movie"));
  return { films, page: data.page ?? page, totalPages: data.total_pages ?? 1, totalResults: data.total_results ?? films.length };
}

export interface TmdbPersonSummary {
  id: number;
  name: string;
  profile: string | null;
  department: string;
  knownFor: string[];
}

interface TmdbPersonItem {
  id: number;
  name: string;
  profile_path?: string | null;
  known_for_department?: string;
  known_for?: TmdbMultiItem[];
}

export interface TmdbPeoplePage {
  people: TmdbPersonSummary[];
  page: number;
  totalPages: number;
}

export async function searchTmdbPeople(query: string, page = 1): Promise<TmdbPeoplePage> {
  const data = (await tmdbFetch(
    `/search/person?language=en-US&include_adult=false&page=${page}&query=${encodeURIComponent(query)}`,
    3600,
  )) as { results?: TmdbPersonItem[]; page?: number; total_pages?: number };
  const people = (data.results ?? []).map<TmdbPersonSummary>((p) => ({
    id: p.id,
    name: p.name,
    profile: p.profile_path ? `${IMG}/w185${p.profile_path}` : null,
    department: p.known_for_department ?? "Acting",
    knownFor: (p.known_for ?? []).map((k) => k.title ?? k.name ?? "").filter(Boolean).slice(0, 3),
  }));
  return { people, page: data.page ?? page, totalPages: data.total_pages ?? 1 };
}

/* ---------------- Person filmography ---------------- */

export interface TmdbPersonDetails {
  id: number;
  name: string;
  profile: string | null;
  biography: string;
  birthday: string | null;
  deathday: string | null;
  placeOfBirth: string | null;
  department: string;
  popularity: number;
  movies: Film[];
  series: Film[];
}

interface TmdbCreditEntry extends TmdbListItem {
  media_type?: string;
  character?: string;
  episode_count?: number;
}

export async function getTmdbPerson(id: number): Promise<TmdbPersonDetails | undefined> {
  const raw = (await tmdbFetch(`/person/${id}?language=en-US&append_to_response=combined_credits,external_ids`, 86400)) as {
    id: number;
    name: string;
    profile_path?: string | null;
    biography?: string;
    birthday?: string | null;
    deathday?: string | null;
    place_of_birth?: string | null;
    known_for_department?: string;
    popularity?: number;
    combined_credits?: { cast?: TmdbCreditEntry[] };
  };

  const bySlug = new Map<string, Film>();
  for (const credit of raw.combined_credits?.cast ?? []) {
    const kind: Kind = credit.media_type === "tv" ? "series" : "movie";
    const film = basicFilm(credit, kind);
    const existing = bySlug.get(film.slug);
    if (!existing || (credit.vote_average ?? 0) > (existing.ratings?.tmdb ?? 0)) bySlug.set(film.slug, film);
  }
  const all = [...bySlug.values()].sort((a, b) => (b.ratings?.tmdb ?? 0) - (a.ratings?.tmdb ?? 0));

  return {
    id: raw.id,
    name: raw.name,
    profile: raw.profile_path ? `${IMG}/w342${raw.profile_path}` : null,
    biography: (raw.biography ?? "").trim(),
    birthday: raw.birthday ?? null,
    deathday: raw.deathday ?? null,
    placeOfBirth: raw.place_of_birth ?? null,
    department: raw.known_for_department ?? "Acting",
    popularity: raw.popularity ?? 0,
    movies: all.filter((f) => f.contentKind !== "series"),
    series: all.filter((f) => f.contentKind === "series"),
  };
}

/* ---------------- Genre discover (live TMDB rows for /genre/[slug]) ---------------- */

export type GenreSort = "rating" | "latest" | "popular" | "az";

export interface GenreDiscoverPage {
  films: Film[];
  page: number;
  totalPages: number;
  totalResults: number;
}

export async function discoverByGenre(
  kind: Kind,
  genreId: number,
  opts: { sort?: GenreSort; page?: number; minRating?: number } = {},
): Promise<GenreDiscoverPage> {
  const segment = kind === "movie" ? "movie" : "tv";
  const sort = opts.sort ?? "rating";
  const page = Math.max(1, Math.min(20, opts.page ?? 1));
  const sortBy =
    sort === "latest"
      ? kind === "movie"
        ? "primary_release_date.desc"
        : "first_air_date.desc"
      : sort === "popular"
        ? "popularity.desc"
        : sort === "az"
          ? "original_title.asc"
          : "vote_average.desc";
  const params = new URLSearchParams({
    language: "en-US",
    include_adult: "false",
    with_genres: String(genreId),
    sort_by: sortBy,
    page: String(page),
    "vote_count.gte": sort === "rating" ? "300" : sort === "latest" ? "20" : "50",
  });
  if (opts.minRating && opts.minRating > 0) params.set("vote_average.gte", String(opts.minRating));
  const data = (await tmdbFetch(`/discover/${segment}?${params.toString()}`, 3600)) as {
    results?: TmdbListItem[];
    page?: number;
    total_pages?: number;
    total_results?: number;
  };
  return {
    films: (data.results ?? []).map((item) => basicFilm(item, kind)),
    page: data.page ?? page,
    totalPages: data.total_pages ?? 1,
    totalResults: data.total_results ?? 0,
  };
}
