import type { Film } from "@/lib/types";

/**
 * Playable third-party embed providers. Vidrift is the default (and the
 * only one wired to our resume/quality postMessage bridge); the rest are
 * verified TMDB-id embeds usable as fallbacks when the user picks another
 * source from the Play chooser.
 */
export type EmbedSourceId =
  | "vidrift"
  | "cinesrc"
  | "vidfast"
  | "vidlink"
  | "embedwave"
  | "2embed"
  | "vidsrc";

export interface EmbedSourceMeta {
  id: EmbedSourceId;
  name: string;
  hint: string;
  default?: boolean;
  /** iframe origin(s) — must also be allowed in the CSP frame-src. */
  origins: string[];
}

export const EMBED_SOURCES: EmbedSourceMeta[] = [
  {
    id: "vidrift",
    name: "Vidrift",
    hint: "Default · fastest · ad-free first click",
    default: true,
    origins: ["https://embed.vidrift.net"],
  },
  {
    id: "cinesrc",
    name: "CineSrc",
    hint: "TMDB-powered · minimal ads",
    origins: ["https://cinesrc.st"],
  },
  {
    id: "vidfast",
    name: "VidFast",
    hint: "Fast multi-source failover",
    origins: ["https://vidfast.pro"],
  },
  {
    id: "vidlink",
    name: "VidLink",
    hint: "Multiple backup servers",
    origins: ["https://vidlink.pro"],
  },
  {
    id: "embedwave",
    name: "EmbedWave",
    hint: "Alternative library",
    origins: ["https://embedwave.cc"],
  },
  {
    id: "2embed",
    name: "2Embed",
    hint: "Backup catalog",
    origins: ["https://www.2embed.cc"],
  },
  {
    id: "vidsrc",
    name: "VidSrc",
    hint: "Backup catalog",
    origins: ["https://vidsrc.me"],
  },
];

export const DEFAULT_EMBED_SOURCE: EmbedSourceId = "vidrift";

const SOURCE_IDS = new Set<string>(EMBED_SOURCES.map((s) => s.id));

export function isEmbedSourceId(value: string | null | undefined): value is EmbedSourceId {
  return Boolean(value && SOURCE_IDS.has(value));
}

export function embedSourceMeta(id: EmbedSourceId): EmbedSourceMeta {
  return EMBED_SOURCES.find((s) => s.id === id) ?? EMBED_SOURCES[0];
}

export function isTmdbFilmSlug(slug: string): boolean {
  return /^tmdb-(movie|series)-\d+$/.test(slug);
}

export function parseTmdbFilmSlug(slug: string): { kind: "movie" | "series"; id: string } | null {
  const m = /^tmdb-(movie|series)-(\d+)$/.exec(slug);
  return m ? { kind: m[1] as "movie" | "series", id: m[2] } : null;
}

export interface EmbedBuildOptions {
  accentHex?: string;
  brandLogo?: string;
  autoNext?: boolean;
  subCode?: string;
  prioritizeServer?: boolean;
  poster?: string;
}

/** Builds the iframe URL for a provider. Returns null for non-TMDB titles. */
export function buildEmbedUrl(
  source: EmbedSourceId,
  film: Film,
  season: number,
  episode: number,
  opts: EmbedBuildOptions = {},
): string | null {
  const parsed = parseTmdbFilmSlug(film.slug);
  if (!parsed) return null;
  const { kind, id } = parsed;
  const isMovie = kind === "movie";

  switch (source) {
    case "cinesrc":
      return isMovie
        ? `https://cinesrc.st/embed/movie/${id}`
        : `https://cinesrc.st/embed/tv/${id}?s=${season}&e=${episode}`;
    case "vidfast":
      return isMovie
        ? `https://vidfast.pro/movie/${id}?autoPlay=true`
        : `https://vidfast.pro/tv/${id}/${season}/${episode}?autoPlay=true`;
    case "vidlink":
      return isMovie
        ? `https://vidlink.pro/movie/${id}`
        : `https://vidlink.pro/tv/${id}/${season}/${episode}`;
    case "embedwave":
      return isMovie
        ? `https://embedwave.cc/embed/movie/${id}`
        : `https://embedwave.cc/embed/tv/${id}/${season}/${episode}`;
    case "2embed":
      return isMovie
        ? `https://www.2embed.cc/embed/${id}`
        : `https://www.2embed.cc/embedtv/${id}&s=${season}&e=${episode}`;
    case "vidsrc":
      return isMovie
        ? `https://vidsrc.me/embed/movie?tmdb=${id}`
        : `https://vidsrc.me/embed/tv?tmdb=${id}&season=${season}&episode=${episode}`;
    case "vidrift":
    default: {
      const base = isMovie
        ? `https://embed.vidrift.net/embed/movie/${id}`
        : `https://embed.vidrift.net/embed/tv/${id}/${season}/${episode}`;
      const params = new URLSearchParams({
        brand: "Amovies",
        brandColor: /^[0-9a-fA-F]{6}$/.test(opts.accentHex ?? "") ? (opts.accentHex as string) : "38bdf8",
        title: film.title,
        exit: "1",
        showTitle: "1",
        download: "1",
        caps: "0",
        font: "Manrope",
      });
      // "Prefer fastest server" setting: try Vela first (the player still
      // fails over to its other sources automatically when it's down).
      if (opts.prioritizeServer) params.set("provider", "vela");
      if (opts.poster) params.set("poster", opts.poster);
      if (opts.brandLogo) params.set("brandLogo", opts.brandLogo);
      params.set("watermark", "1");
      if (opts.autoNext === false) params.set("autonext", "0");
      if (opts.subCode) params.set("sub", opts.subCode);
      return `${base}?${params.toString()}`;
    }
  }
}
