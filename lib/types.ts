export type SourceKind = "hls" | "mp4";

export interface FilmSource {
  src: string;
  kind?: SourceKind;
  label?: string;
}

export interface SubtitleTrack {
  src: string;
  label: string;
  lang: string;
  default?: boolean;
}

/**
 * The four headline scores. Only real, fetched values are present — a
 * missing source stays undefined and the UI simply omits that badge.
 */
export interface Ratings {
  /** IMDb rating /10 */
  imdb?: number;
  imdbVotes?: string;
  /** Rotten Tomatoes Tomatometer % */
  rottenTomatoes?: number;
  /** Metacritic Metascore /100 */
  metacritic?: number;
  /** TMDB user score /10 */
  tmdb?: number;
}

export interface CastMember {
  name: string;
  character?: string;
  /** TMDB profile path (w185) — filled automatically once the TMDB API is wired in. */
  photo?: string;
  /** TMDB person id — links to /person/[tmdbId]. */
  tmdbId?: number;
}

export interface ReviewQuote {
  source: string;
  author: string;
  quote: string;
  score?: string;
}

/** One streaming service a title is available on (TMDB watch/providers). */
export interface WatchProviderRef {
  id: number;
  name: string;
  /** TMDB provider logo (already a full image URL). */
  logo?: string;
}

/** Where to watch a title, grouped by offer type for one region. */
export interface WatchProviders {
  region?: string;
  link?: string;
  flatrate?: WatchProviderRef[];
  free?: WatchProviderRef[];
  ads?: WatchProviderRef[];
  rent?: WatchProviderRef[];
  buy?: WatchProviderRef[];
}

/** A freshly aired episode for the homepage "New episodes" row. */
export interface NewEpisodeRelease {
  film: Film;
  season: number;
  episode: number;
  episodeName: string;
  airDate?: string;
  still?: string;
}

/** One streaming platform tab on the homepage (Top 10 on Disney+ etc.). */
export interface PlatformRow {
  id: number;
  name: string;
  tint: string;
  films: Film[];
}

export type ContentKind = "movie" | "series";

/** One YouTube trailer/teaser/clip attached to a TMDB title. */
export interface FilmVideo {
  key: string;
  name: string;
  type: string;
  official?: boolean;
}

/** One film in a TMDB collection ("Part of …"). */
export interface CollectionPart {
  slug: string;
  title: string;
  year: number;
  poster?: string;
  backdrop?: string;
}

export interface TmdbCollection {
  id: number;
  name: string;
  parts: CollectionPart[];
}

export interface Film {
  slug: string;
  title: string;
  tagline: string;
  year: number;
  runtime: number;
  rating: number;
  certification: string;
  genres: string[];
  director: string;
  cast: string[];
  studio: string;
  synopsis: string;
  poster: string;
  /** Official title logo artwork (TMDB logos) — each movie's own lettering. */
  logo?: string;
  accent: string;
  featured?: boolean;
  collection?: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  sources: FilmSource[];
  subtitles?: SubtitleTrack[];
  // --- Rich metadata (mock for now; later replaced 1:1 by the TMDB API) ---
  backdrop?: string;
  ratings?: Ratings;
  /** IMDb id (tt…) from TMDB external_ids — used to fetch real IMDb scores. */
  imdbId?: string;
  /** Streaming availability from TMDB watch/providers (US region preferred). */
  providers?: WatchProviders;
  castDetails?: CastMember[];
  writers?: string[];
  country?: string;
  language?: string;
  releaseDate?: string;
  quality?: string;
  awards?: string;
  longSynopsis?: string;
  reviews?: ReviewQuote[];
  contentKind?: ContentKind;
  seasons?: number;
  episodes?: number;
  /** Per-season episode counts (for the season/episode picker). */
  seasonDetails?: Array<{ season: number; episodes: number; name?: string }>;
  /** One short word for the flowing GlassBadge on cards ("NEW", "HOT") — max ~6 letters. */
  badge?: string;
  /** Hero title-art aspect ratio (width / height) when TMDB reports dimensions. */
  logoRatio?: number;
  /** Rank in today's TMDB trending list (for the hero TOP 10 badge). */
  heroRank?: number;
  /** YouTube videos (trailers, teasers, clips) from TMDB. */
  videos?: FilmVideo[];
  /** Raw ISO release / first-air date — used for upcoming timelines. */
  releaseDateIso?: string;
  /** Movie budget in USD (TMDB) when reported. */
  budget?: number;
  /** Production companies (movies) — used by the detail info card. */
  productionCompanies?: string[];
  /** Networks (series) — used by the detail info card. */
  networks?: string[];
  /** TMDB status string ("Returning Series", "Released", …). */
  status?: string;
  /** TMDB original language code (e.g. "en"). */
  languageCode?: string;
  /** TMDB franchise collection ("Part of …"). */
  tmdbCollection?: TmdbCollection;
  /** TMDB recommendations (poster/backdrop-bearing, released titles). */
  recommendations?: Film[];
}

export interface Collection {
  id: string;
  title: string;
  blurb: string;
  filmSlugs: string[];
}

export interface Catalog {
  volume: string;
  title: string;
  tagline: string;
  films: Film[];
  collections: Collection[];
}

export interface SearchItem {
  slug: string;
  title: string;
  year: number;
  rating: number;
  runtime: number;
  genres: string[];
  poster: string;
  director: string;
  cast: string[];
}

export type PersonRole = "Cast" | "Director";

export interface PersonSummary {
  slug: string;
  name: string;
  roles: PersonRole[];
  filmSlugs: string[];
}

export interface PlayerFilm {
  slug: string;
  title: string;
  year: number;
  runtime: number;
  certification: string;
  poster: string;
  sources: FilmSource[];
  subtitles?: SubtitleTrack[];
}

export interface PlayerNext {
  slug: string;
  title: string;
  poster: string;
  year: number;
}
