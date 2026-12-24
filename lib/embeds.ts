import type { Film } from "@/lib/types";

/**
 * Playable third-party embed providers. Vidrift is the default (and the
 * only one wired to our resume/quality postMessage bridge); the rest are
 * verified TMDB-id embeds usable as fallbacks when the user picks another
 * source from the Play chooser.
 *
 * Sources are re-checked against real playback before they are added.
 * CineSrc follows its official embed API (https://cinesrc.st/docs):
 * /embed/movie/{tmdb_id} and /embed/tv/{tmdb_id}?s=&e=.
 * Removed after failing the December 2026 check: VidFast (pop-up ad),
 * VidLink (pop-up ad on every click, refuses sandbox), 2Embed (bot wall),
 * old VidSrc.me (now only a redirect shell).
 */
export type EmbedSourceId =
  | "vidrift"
  | "cinesrc"
  | "anthra"
  | "vidy"
  | "vidnest"
  | "nxsha"
  | "embedwave"
  | "vidsrc";

export interface EmbedSourceMeta {
  id: EmbedSourceId;
  name: string;
  hint: string;
  default?: boolean;
  /** iframe origin(s) — must also be allowed in the CSP frame-src. */
  origins: string[];
  /**
   * True when the player works inside an iframe sandbox. The sandbox omits
   * allow-popups and allow-top-navigation, so pop-up ads and top-page
   * redirects are blocked.
   */
  sandboxed?: boolean;
}

export const EMBED_SOURCES: EmbedSourceMeta[] = [
  {
    id: "vidrift",
    name: "Vidrift",
    hint: "Default · fastest · Ad-free",
    default: true,
    origins: ["https://embed.vidrift.net"],
  },
  {
    id: "cinesrc",
    name: "CineSrc",
    hint: "TMDB-powered · multi-server",
    origins: ["https://cinesrc.st"],
    sandboxed: true,
  },
  {
    id: "anthra",
    name: "Anthra",
    hint: "4K · clean player",
    origins: ["https://player.anthra.to"],
    sandboxed: true,
  },
  {
    id: "vidy",
    name: "VidY",
    hint: "4K · multiple servers",
    origins: ["https://www.vidy.st"],
  },
  {
    id: "vidnest",
    name: "VidNext",
    hint: "Fast · clean player",
    origins: ["https://vidnest.pro"],
    sandboxed: true,
  },
  {
    id: "nxsha",
    name: "Nxsha",
    hint: "Multi-server backup",
    origins: ["https://web.nxsha.app"],
    sandboxed: true,
  },
  {
    id: "embedwave",
    name: "EmbedWave",
    hint: "Backup with server list",
    origins: ["https://embedwave.cc"],
    sandboxed: true,
  },
  {
    id: "vidsrc",
    name: "VidSrc",
    hint: "Large backup catalog",
    origins: ["https://vidsrc.mov", "https://vidsrc.sh"],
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
    case "cinesrc": {
      const base = isMovie
        ? `https://cinesrc.st/embed/movie/${id}`
        : `https://cinesrc.st/embed/tv/${id}`;
      const params = new URLSearchParams();
      if (!isMovie) {
        params.set("s", String(season));
        params.set("e", String(episode));
        if (opts.autoNext === false) params.set("autonext", "false");
      }
      if (opts.prioritizeServer) params.set("prioritize", "true");
      // Accent colour (URLSearchParams encodes "#" as %23, per CineSrc docs).
      if (/^[0-9a-fA-F]{6}$/.test(opts.accentHex ?? "")) params.set("color", `#${opts.accentHex}`);
      // Back button sends a cinesrc:close postMessage instead of navigating away.
      params.set("back", "close");
      return `${base}?${params.toString()}`;
    }
    case "anthra":
      return isMovie
        ? `https://player.anthra.to/movie/${id}`
        : `https://player.anthra.to/tv/${id}/${season}/${episode}`;
    case "vidy":
      return isMovie
        ? `https://www.vidy.st/movie/${id}`
        : `https://www.vidy.st/tv/${id}/${season}/${episode}`;
    case "vidnest":
      return isMovie
        ? `https://vidnest.pro/movie/${id}`
        : `https://vidnest.pro/tv/${id}/${season}/${episode}`;
    case "nxsha":
      return isMovie
        ? `https://web.nxsha.app/embed/movie/${id}`
        : `https://web.nxsha.app/embed/tv/${id}/${season}/${episode}`;
    case "embedwave":
      return isMovie
        ? `https://embedwave.cc/embed/movie/${id}`
        : `https://embedwave.cc/embed/tv/${id}/${season}/${episode}`;
    case "vidsrc":
      return isMovie
        ? `https://vidsrc.mov/embed/movie/${id}`
        : `https://vidsrc.mov/embed/tv/${id}/${season}/${episode}`;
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
