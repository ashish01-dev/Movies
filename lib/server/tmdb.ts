import "server-only";

import { GENRE_NAME_BY_ID } from "@/lib/genres";
import { PLATFORMS } from "@/lib/providers";
import { attachExternalRatings } from "@/lib/server/ratings";
import type {
  CastMember,
  Film,
  FilmVideo,
  NewEpisodeRelease,
  PlatformRow,
  ReviewQuote,
  TmdbCollection,
  WatchProviderRef,
  WatchProviders,
} from "@/lib/types";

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
  original_language?: string;
  original_title?: string;
}

interface TmdbProvider {
  provider_id: number;
  provider_name: string;
  logo_path?: string | null;
}

interface TmdbWatchRegion {
  link?: string;
  flatrate?: TmdbProvider[];
  free?: TmdbProvider[];
  ads?: TmdbProvider[];
  rent?: TmdbProvider[];
  buy?: TmdbProvider[];
}

interface TmdbWatchPayload {
  results?: Record<string, TmdbWatchRegion>;
}

interface TmdbLastEpisode {
  season_number?: number;
  episode_number?: number;
  name?: string;
  air_date?: string;
  still_path?: string | null;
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

interface TmdbVideoEntry {
  key?: string;
  name?: string;
  site?: string;
  type?: string;
  official?: boolean;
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
  "watch/providers"?: TmdbWatchPayload;
  last_episode_to_air?: TmdbLastEpisode | null;
  reviews?: { results?: Array<{ author?: string; content?: string; author_details?: { rating?: number | null } }> };
  videos?: { results?: TmdbVideoEntry[] };
  recommendations?: { results?: TmdbListItem[] };
  budget?: number;
  status?: string;
  original_language?: string;
  belongs_to_collection?: { id?: number; name?: string } | null;
}

/* ------------------------- lightweight memo helpers ------------------------ */

interface MemoEntry<T> {
  value: T;
  at: number;
}

const memoStore = new Map<string, MemoEntry<unknown>>();
const memoInflight = new Map<string, Promise<unknown>>();

/**
 * Per-process memo + in-flight de-duplication on top of Next's fetch cache:
 * repeated requests inside one Worker isolate don't pay the cache lookup or
 * re-run the transform pipeline. Undefined results are cached too (e.g. a
 * title with no logo artwork).
 */
function memo<T>(key: string, ttlMs: number, run: () => Promise<T>): Promise<T> {
  const hit = memoStore.get(key);
  if (hit && Date.now() - hit.at <= ttlMs) return Promise.resolve(hit.value as T);
  const inflight = memoInflight.get(key) as Promise<T> | undefined;
  if (inflight) return inflight;
  const promise = run()
    .then((value) => {
      if (memoStore.size > 1200) {
        const oldest = memoStore.keys().next().value;
        if (oldest !== undefined) memoStore.delete(oldest);
      }
      memoStore.set(key, { value, at: Date.now() });
      return value;
    })
    .finally(() => memoInflight.delete(key));
  memoInflight.set(key, promise);
  return promise;
}

/** Bounded-concurrency runner: keeps requests flowing without tail barriers. */
async function runPool<T>(tasks: Array<() => Promise<T>>, limit: number): Promise<T[]> {
  if (tasks.length === 0) return [];
  const results = new Array<T>(tasks.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= tasks.length) return;
      results[index] = await tasks[index]();
    }
  });
  await Promise.all(workers);
  return results;
}

function providerRefs(list: TmdbProvider[] | undefined, limit: number): WatchProviderRef[] | undefined {
  if (!list || list.length === 0) return undefined;
  const seen = new Set<number>();
  const out: WatchProviderRef[] = [];
  for (const p of list) {
    if (seen.has(p.provider_id)) continue;
    seen.add(p.provider_id);
    out.push({
      id: p.provider_id,
      name: p.provider_name,
      logo: p.logo_path ? `${IMG}/w92${p.logo_path}` : undefined,
    });
    if (out.length >= limit) break;
  }
  return out.length ? out : undefined;
}

/** Picks a sensible region (US first) and keeps the payload compact. */
function mapWatchProviders(payload: TmdbWatchPayload | undefined): WatchProviders | undefined {
  const results = payload?.results;
  if (!results) return undefined;
  const regions = Object.keys(results);
  const region =
    (results.US && "US") ||
    (results.GB && "GB") ||
    (results.IN && "IN") ||
    regions.find((code) => {
      const r = results[code];
      return Boolean(r?.flatrate?.length || r?.free?.length || r?.ads?.length);
    }) ||
    regions[0];
  if (!region) return undefined;
  const r = results[region];
  if (!r) return undefined;
  const mapped: WatchProviders = {
    region,
    link: r.link,
    flatrate: providerRefs(r.flatrate, 6),
    free: providerRefs(r.free, 4),
    ads: providerRefs(r.ads, 4),
    rent: providerRefs(r.rent, 4),
    buy: providerRefs(r.buy, 4),
  };
  const hasAny =
    mapped.flatrate || mapped.free || mapped.ads || mapped.rent || mapped.buy || mapped.link;
  return hasAny ? mapped : undefined;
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
    languageCode: item.original_language,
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
  const castDetails: CastMember[] = castEntries.slice(0, 12).map((c) => ({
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
  const releaseIso = detail.release_date ?? detail.first_air_date ?? undefined;

  const videos: FilmVideo[] = (detail.videos?.results ?? [])
    .filter((v): v is Required<Pick<TmdbVideoEntry, "key">> & TmdbVideoEntry => Boolean(v.key) && v.site === "YouTube")
    .map((v) => ({
      key: v.key,
      name: v.name || v.type || "Trailer",
      type: v.type || "Trailer",
      official: Boolean(v.official),
    }))
    .sort((a, b) => {
      const rank = (video: FilmVideo) => {
        const type = video.type.toLowerCase();
        if (video.official && type === "trailer") return 0;
        if (video.official && type === "teaser") return 1;
        if (type === "trailer") return 2;
        if (type === "teaser") return 3;
        return 4;
      };
      return rank(a) - rank(b);
    })
    .slice(0, 12);

  const recommendations: Film[] = (detail.recommendations?.results ?? [])
    .filter((item) => Boolean(item.poster_path || item.backdrop_path))
    .map((item) => basicFilm(item, kind))
    .slice(0, 18);

  const collection: TmdbCollection | undefined = detail.belongs_to_collection?.id
    ? {
        id: detail.belongs_to_collection.id,
        name: detail.belongs_to_collection.name ?? "Collection",
        parts: [],
      }
    : undefined;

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
    providers: mapWatchProviders(detail["watch/providers"]) ?? film.providers,
    videos: videos.length ? videos : film.videos,
    recommendations: recommendations.length ? recommendations : film.recommendations,
    releaseDateIso: releaseIso ?? film.releaseDateIso,
    budget: detail.budget && detail.budget > 0 ? detail.budget : film.budget,
    productionCompanies: detail.production_companies?.length
      ? detail.production_companies.map((c) => c.name).filter(Boolean)
      : film.productionCompanies,
    networks: detail.networks?.length ? detail.networks.map((n) => n.name).filter(Boolean) : film.networks,
    status: detail.status ?? film.status,
    languageCode: detail.original_language ?? film.languageCode,
    tmdbCollection: collection ?? film.tmdbCollection,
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

const DETAIL_TTL_MS = 30 * 60 * 1000;

async function fetchDetail(
  kind: Kind,
  id: number,
  opts: { withReviews?: boolean; withExtras?: boolean } = {},
): Promise<TmdbDetail> {
  // TMDB rejects append params that don't apply to the media type
  // (movies: release_dates, TV: content_ratings) — send only valid ones.
  // Note: our internal kind is "series" but TMDB's endpoint segment is "tv".
  const segment = kind === "movie" ? "movie" : "tv";
  let append =
    kind === "movie"
      ? "credits,release_dates,external_ids,watch/providers"
      : "credits,content_ratings,external_ids,watch/providers";
  if (opts.withExtras) append += ",videos,recommendations";
  if (opts.withReviews) append += ",reviews";
  const key = `detail:${kind}:${id}:${opts.withReviews ? 1 : 0}:${opts.withExtras ? 1 : 0}`;
  return memo(key, DETAIL_TTL_MS, () =>
    tmdbFetch(
      `/${segment}/${id}?language=en-US&append_to_response=${append}${opts.withExtras ? "&include_video_language=en,null" : ""}`,
    ) as Promise<TmdbDetail>,
  );
}

async function enrichMany(entries: Array<{ film: Film; kind: Kind; id: number }>): Promise<Film[]> {
  return runPool(
    entries.map((entry) => async () => {
      try {
        const detail = await fetchDetail(entry.kind, entry.id);
        return enrich(entry.film, detail, entry.kind);
      } catch {
        return entry.film;
      }
    }),
    14,
  );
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

  // Title artwork starts immediately alongside the detail fetches (same
  // titles, independent TMDB endpoints): logos are fetch-cached 24h and
  // memoised per isolate, so heroes/modals/details never pay twice.
  const logoPromise = runPool(
    entries.map(
      (entry) => () => getTitleLogoArt(entry.kind, entry.id).catch(() => undefined),
    ),
    12,
  );
  const [enriched, logos] = await Promise.all([enrichMany(entries), logoPromise]);
  enriched.forEach((film, i) => {
    const art = logos[i];
    if (art) {
      film.logo = art.url;
      film.logoRatio = art.ratio;
    }
    if (featuredSlugs.has(film.slug)) film.featured = true;
  });

  // Real external ratings (IMDb/RT/Metacritic) from their own cached sources.
  return attachExternalRatings(enriched);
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
interface ReleaseLists {
  movies: TmdbListItem[];
  series: TmdbListItem[];
}

/** The now-playing / on-the-air pair, fetched once and shared by every release row. */
function getReleaseLists(): Promise<ReleaseLists> {
  return memo("releases:lists", 5 * 60 * 1000, async () => {
    const [movies, series] = await Promise.all([
      tmdbFetch("/movie/now_playing?language=en-US&page=1", 900).catch(() => null),
      tmdbFetch("/tv/on_the_air?language=en-US&page=1", 900).catch(() => null),
    ]);
    return {
      movies: (movies as { results?: TmdbListItem[] } | null)?.results ?? [],
      series: (series as { results?: TmdbListItem[] } | null)?.results ?? [],
    };
  });
}

export async function getLatestTmdbHero(limit = 6): Promise<Film[]> {
  if (!hasTmdbCredentials()) return [];
  const { movies, series } = await getReleaseLists();
  const dateOf = (item: TmdbListItem) => item.release_date ?? item.first_air_date ?? "";
  const entries: Array<{ film: Film; kind: Kind; id: number; date: string }> = [];
  const collect = (items: TmdbListItem[], kind: Kind) => {
    for (const item of items) {
      if (!item.backdrop_path) continue;
      entries.push({ film: basicFilm(item, kind), kind, id: item.id, date: dateOf(item) });
    }
  };
  collect(movies, "movie");
  collect(series, "series");
  const seen = new Set<string>();
  const picked = entries
    .filter((e) => (seen.has(e.film.slug) ? false : (seen.add(e.film.slug), true)))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit);
  const logoPromise = runPool(
    picked.map((entry) => () => getTitleLogoArt(entry.kind, entry.id).catch(() => undefined)),
    8,
  );
  const [enriched, logos] = await Promise.all([enrichMany(picked), logoPromise]);
  enriched.forEach((film, i) => {
    const art = logos[i];
    if (art) {
      film.logo = art.url;
      film.logoRatio = art.ratio;
    }
  });
  const rated = await attachExternalRatings(enriched);
  return rated.map((f) => ({ ...f, featured: true }));
}

/**
 * Homepage hero rotation: today's trending movies + series from TMDB, in
 * rank order (rank counted within each media type for the TOP 10 badge).
 * Enriched with detail metadata, official title artwork + real external
 * ratings, memoised for 5 minutes so the carousel tracks TMDB through the day.
 */
export async function getTrendingHero(limit = 6): Promise<Film[]> {
  if (!hasTmdbCredentials()) return [];
  return memo(`hero:trending:${limit}`, 5 * 60 * 1000, async () => {
    const data = (await tmdbFetch("/trending/all/day?language=en-US&page=1", 1800)) as {
      results?: TmdbMultiItem[];
    };
    const items = data.results ?? [];
    const picked: Array<{ film: Film; kind: Kind; id: number; rank: number }> = [];
    let movieRank = 0;
    let showRank = 0;
    for (const item of items) {
      if (item.media_type !== "movie" && item.media_type !== "tv") continue;
      if (!item.backdrop_path) continue;
      const kind: Kind = item.media_type === "movie" ? "movie" : "series";
      const rank = kind === "movie" ? ++movieRank : ++showRank;
      const film = basicFilm(item, kind);
      film.heroRank = rank;
      picked.push({ film, kind, id: item.id, rank });
      if (picked.length >= limit) break;
    }
    if (picked.length === 0) return [];
    const logoPromise = runPool(
      picked.map((entry) => () => getTitleLogoArt(entry.kind, entry.id).catch(() => undefined)),
      8,
    );
    const [enriched, logos] = await Promise.all([enrichMany(picked), logoPromise]);
    enriched.forEach((film, i) => {
      const art = logos[i];
      if (art) {
        film.logo = art.url;
        film.logoRatio = art.ratio;
      }
      film.heroRank = picked[i]?.rank;
      film.featured = true;
    });
    const rated = await attachExternalRatings(enriched);
    return rated.map((f, i) => ({
      ...f,
      heroRank: picked[i]?.rank ?? f.heroRank,
      featured: true,
    }));
  });
}

/**
 * Newest releases (now-playing movies + on-the-air series, release-date
 * desc) as lightweight list items with posters — powers the homepage
 * "Newly released" row without per-title detail calls.
 */
export async function getNewReleases(limit = 14): Promise<Film[]> {
  if (!hasTmdbCredentials()) return [];
  const { movies, series } = await getReleaseLists();
  const dateOf = (item: TmdbListItem) => item.release_date ?? item.first_air_date ?? "";
  const entries: Array<{ film: Film; date: string }> = [];
  const collect = (items: TmdbListItem[], kind: Kind) => {
    for (const item of items) {
      if (!item.poster_path) continue;
      entries.push({ film: basicFilm(item, kind), date: dateOf(item) });
    }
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

/**
 * Freshly aired episodes for the homepage "New episodes" rail: takes the
 * currently airing shows, reads their latest episode, newest first.
 */
const NON_SCRIPTED_GENRES = new Set([99, 10763, 10764, 10766, 10767]);

export async function getNewEpisodes(limit = 10): Promise<NewEpisodeRelease[]> {
  if (!hasTmdbCredentials()) return [];
  return memo(`episodes:new:${limit}`, 5 * 60 * 1000, async () => {
    // on_the_air is dominated by daily soaps / talk / sport — scan the first
    // three pages and keep well-known English scripted shows only.
    const pages = await runPool(
      [1, 2, 3].map((page) => async () => {
        try {
          const data = (await tmdbFetch(`/tv/on_the_air?language=en-US&page=${page}`, 1800)) as {
            results?: TmdbListItem[];
          };
          return data.results ?? [];
        } catch {
          return [] as TmdbListItem[];
        }
      }),
      3,
    );
    const seen = new Set<number>();
    const candidates = pages
      .flat()
      .filter((item) => {
        if (item.original_language !== "en") return false;
        if ((item.vote_count ?? 0) < 80) return false;
        const genres = item.genre_ids ?? [];
        if (genres.some((g) => NON_SCRIPTED_GENRES.has(g))) return false;
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      })
      .sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0))
      .slice(0, Math.max(limit + 4, 14));
    const details = await runPool(
      candidates.map((item) => async () => {
        try {
          const detail = await memo(`epdetail:${item.id}`, 15 * 60 * 1000, () =>
            tmdbFetch(`/tv/${item.id}?language=en-US`, 1800) as Promise<TmdbDetail>,
          );
          return { item, detail };
        } catch {
          return null;
        }
      }),
      10,
    );
    const out: Array<NewEpisodeRelease & { sortKey: string }> = [];
    for (const entry of details) {
      if (!entry) continue;
      const detailGenres = entry.detail.genres ?? [];
      if (detailGenres.some((g) => NON_SCRIPTED_GENRES.has(g.id))) continue;
      const ep = entry.detail.last_episode_to_air;
      if (!ep || !ep.air_date || !ep.episode_number || !ep.season_number) continue;
      out.push({
        film: basicFilm(entry.item, "series"),
        season: ep.season_number,
        episode: ep.episode_number,
        episodeName: ep.name || `Episode ${ep.episode_number}`,
        airDate: ep.air_date,
        still: ep.still_path ? `${IMG}/w780${ep.still_path}` : undefined,
        sortKey: ep.air_date,
      });
    }
    return out
      .sort((a, b) => b.sortKey.localeCompare(a.sortKey))
      .slice(0, limit)
      .map(({ sortKey: _sortKey, ...rest }) => rest);
  });
}

/** Today / this week trending titles for the tabbed homepage rows. */
export async function getTrendingSets(kind: Kind, limit = 12): Promise<{ today: Film[]; week: Film[] }> {
  if (!hasTmdbCredentials()) return { today: [], week: [] };
  const segment = kind === "movie" ? "movie" : "tv";
  return memo(`trending:${kind}:${limit}`, 10 * 60 * 1000, async () => {
    const [today, week] = await Promise.all([
      tmdbFetch(`/trending/${segment}/day?language=en-US&page=1`, 1800).catch(() => null),
      tmdbFetch(`/trending/${segment}/week?language=en-US&page=1`, 3600).catch(() => null),
    ]);
    const map = (data: unknown) =>
      (((data as { results?: TmdbListItem[] } | null)?.results ?? []) as TmdbListItem[])
        .slice(0, limit)
        .map((item) => basicFilm(item, kind));
    return { today: map(today), week: map(week) };
  });
}

/**
 * "Top 10 on Disney+" / Netflix / Prime Video / Max / Apple TV+ rows: the
 * most popular titles available on each platform in the US (TMDB discover
 * with watch providers), movies and series combined.
 */
export async function getPlatformRows(limit = 10): Promise<PlatformRow[]> {
  if (!hasTmdbCredentials()) return [];
  return memo(`platforms:${limit}`, 10 * 60 * 1000, async () => {
    const requests: Array<{ platform: (typeof PLATFORMS)[number]; kind: Kind }> = PLATFORMS.flatMap((platform) => [
      { platform, kind: "movie" as Kind },
      { platform, kind: "series" as Kind },
    ]);
    const results = await runPool(
      requests.map(({ platform, kind }) => async () => {
        const segment = kind === "movie" ? "movie" : "tv";
        const params = new URLSearchParams({
          language: "en-US",
          watch_region: "US",
          with_watch_providers: String(platform.id),
          sort_by: "popularity.desc",
          "vote_count.gte": "40",
          include_adult: "false",
          page: "1",
        });
        try {
          const data = (await tmdbFetch(`/discover/${segment}?${params.toString()}`, 3600)) as {
            results?: TmdbListItem[];
          };
          return {
            platformId: platform.id,
            films: (data.results ?? []).slice(0, limit).map((item) => {
              const film = basicFilm(item, kind);
              film.collection = `On ${platform.name}`;
              return film;
            }),
          };
        } catch {
          return { platformId: platform.id, films: [] as Film[] };
        }
      }),
      10,
    );
    return PLATFORMS.map((platform) => {
      const seen = new Set<string>();
      const films = results
        .filter((r) => r.platformId === platform.id)
        .flatMap((r) => r.films)
        .filter((f) => (seen.has(f.slug) ? false : (seen.add(f.slug), true)))
        .slice(0, limit);
      return { id: platform.id, name: platform.name, tint: platform.tint, films };
    }).filter((row) => row.films.length > 0);
  });
}

export interface TitleLogoArt {
  url: string;
  /** width / height of the chosen artwork (for width-capped sizing). */
  ratio: number;
}

/** Official title logo artwork + aspect ratio for a TMDB title, or undefined. */
export async function getTitleLogoArt(kind: Kind, id: number): Promise<TitleLogoArt | undefined> {
  return memo(`logo:${kind}:${id}`, 6 * 60 * 60 * 1000, async () => {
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
      // w780 is plenty for every on-screen logo size (max ~560px CSS) and
      // avoids pulling multi-megabyte original PNGs through the optimizer.
      const size = (best.width ?? 0) >= 900 ? "w780" : "w500";
      const w = best.width ?? 0;
      const h = best.height ?? 0;
      const ratio = w > 0 && h > 0 ? Math.round((w / h) * 1000) / 1000 : undefined;
      if (!ratio) return undefined;
      return { url: `${IMG}/${size}${best.file_path}`, ratio };
    } catch {
      return undefined;
    }
  });
}

/** Official title logo artwork URL (kept for existing callers). */
export async function getTitleLogo(kind: Kind, id: number): Promise<string | undefined> {
  return (await getTitleLogoArt(kind, id))?.url;
}

interface TmdbCollectionPayload {
  id?: number;
  name?: string;
  parts?: TmdbListItem[];
}

/** Full film list for a TMDB collection ("Part of …"). */
async function getCollectionParts(id: number): Promise<TmdbCollection | undefined> {
  if (!hasTmdbCredentials()) return undefined;
  return memo(`collection:${id}`, 6 * 60 * 60 * 1000, async () => {
    try {
      const data = (await tmdbFetch(`/collection/${id}?language=en-US`, 86400)) as TmdbCollectionPayload;
      const parts = (data.parts ?? [])
        .filter((item) => item.id && (item.title || item.name))
        .sort((a, b) => (a.release_date ?? "").localeCompare(b.release_date ?? ""))
        .map((item) => {
          const film = basicFilm(item, "movie");
          return {
            slug: film.slug,
            title: film.title,
            year: film.year,
            poster: item.poster_path ? `${IMG}/w500${item.poster_path}` : undefined,
            backdrop: item.backdrop_path ? `${IMG}/w780${item.backdrop_path}` : undefined,
          };
        });
      if (parts.length === 0) return undefined;
      return { id, name: data.name || "Collection", parts };
    } catch {
      return undefined;
    }
  });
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
  return memo(`title:${slug}`, 15 * 60 * 1000, async () => {
    const [detail, logo] = await Promise.all([
      fetchDetail(parsed.kind, parsed.id, { withReviews: true, withExtras: true }),
      getTitleLogoArt(parsed.kind, parsed.id),
    ]);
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
    const enriched: Film = {
      ...enrich(basic, detail, parsed.kind),
      logo: logo?.url,
      logoRatio: logo?.ratio,
    };
    // Fetch the franchise's other films for the "Part of …" rail.
    if (enriched.tmdbCollection?.id) {
      const collection = await getCollectionParts(enriched.tmdbCollection.id).catch(() => undefined);
      if (collection) {
        enriched.tmdbCollection = {
          ...collection,
          parts: collection.parts.filter((part) => part.slug !== slug),
        };
      }
    }
    const [film] = await attachExternalRatings([enriched]);
    return film;
  });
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

export interface DiscoverPageResults {
  films: Film[];
  page: number;
  totalPages: number;
  totalResults: number;
}

export async function discoverByGenre(
  kind: Kind,
  genreId: number,
  opts: { sort?: GenreSort; page?: number; minRating?: number } = {},
): Promise<DiscoverPageResults> {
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

export type DiscoverSort = "popular" | "rating" | "newest" | "az";

export interface TmdbDiscoverOptions {
  kind: Kind;
  page?: number;
  genreId?: number;
  year?: number;
  minRating?: number;
  language?: string;
  providerId?: number;
  minRuntime?: number;
  maxRuntime?: number;
  sort?: DiscoverSort;
}

/** A page of TMDB discover results for the site's Discover filters. */
export async function discoverTitles(opts: TmdbDiscoverOptions): Promise<DiscoverPageResults> {
  const { kind } = opts;
  const segment = kind === "movie" ? "movie" : "tv";
  const page = Math.max(1, Math.min(500, Math.floor(opts.page ?? 1)));
  const sort = opts.sort ?? "popular";
  const sortBy =
    sort === "rating"
      ? "vote_average.desc"
      : sort === "newest"
        ? kind === "movie" ? "primary_release_date.desc" : "first_air_date.desc"
        : sort === "az"
          ? kind === "movie" ? "title.asc" : "name.asc"
          : "popularity.desc";
  const params = new URLSearchParams({
    language: "en-US",
    include_adult: "false",
    sort_by: sortBy,
    page: String(page),
    "vote_count.gte": sort === "rating" ? "100" : "10",
  });

  if (opts.genreId && opts.genreId > 0) params.set("with_genres", String(opts.genreId));
  if (opts.year && opts.year >= 1900 && opts.year <= 2100) {
    params.set(kind === "movie" ? "primary_release_year" : "first_air_date_year", String(opts.year));
  }
  if (opts.minRating && opts.minRating > 0) params.set("vote_average.gte", String(opts.minRating));
  if (opts.language && /^[a-z]{2}$/i.test(opts.language)) params.set("with_original_language", opts.language.toLowerCase());
  if (opts.providerId && opts.providerId > 0) {
    params.set("watch_region", "US");
    params.set("with_watch_providers", String(opts.providerId));
    params.set("with_watch_monetization_types", "flatrate|free|ads");
  }
  if (opts.minRuntime != null && opts.minRuntime >= 0) params.set("with_runtime.gte", String(opts.minRuntime));
  if (opts.maxRuntime != null && opts.maxRuntime > 0) params.set("with_runtime.lte", String(opts.maxRuntime));

  const data = (await tmdbFetch(`/discover/${segment}?${params.toString()}`, 1800)) as {
    results?: TmdbListItem[];
    page?: number;
    total_pages?: number;
    total_results?: number;
  };
  return {
    films: (data.results ?? [])
      .filter((item) => Boolean(item.poster_path || item.backdrop_path))
      .map((item) => basicFilm(item, kind)),
    page: data.page ?? page,
    totalPages: Math.max(1, Math.min(500, data.total_pages ?? 1)),
    totalResults: data.total_results ?? 0,
  };
}
