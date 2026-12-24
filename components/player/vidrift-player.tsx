"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { clearProgress, getProgress, saveProgress } from "@/lib/progress";
import { markWatched } from "@/lib/watched";
import { loadSettings } from "@/lib/settings";
import { backdropOf } from "@/lib/ratings";
import {
  DEFAULT_EMBED_SOURCE,
  EMBED_SOURCES,
  buildEmbedUrl,
  embedSourceMeta,
  isEmbedSourceId,
  type EmbedSourceId,
} from "@/lib/embeds";
import type { Film } from "@/lib/types";

const EMBED_ORIGIN = "https://embed.vidrift.net";
const CINESRC_ORIGIN = "https://cinesrc.st";

const SUB_CODES: Record<string, string> = {
  English: "en",
  Hindi: "hi",
  Spanish: "es",
  French: "fr",
  German: "de",
  Japanese: "ja",
  Korean: "ko",
  Portuguese: "pt",
};

function qualityLabel(setting: string): string {
  if (/1080/.test(setting)) return "1080p";
  if (/720/.test(setting)) return "720p";
  if (/480/.test(setting)) return "480p";
  return "Auto";
}

export function parseTmdbSlug(slug: string): { kind: string; id: string } | null {
  const m = /^tmdb-(movie|series)-(\d+)$/.exec(slug);
  return m ? { kind: m[1], id: m[2] } : null;
}

/**
 * Bare VidRift iframe with progress/resume/quality sync over postMessage.
 * Used by the watch page and by the in-screen player overlay.
 * The iframe must not be sandboxed (VidRift requirement).
 */
export function VidriftFrame({
  film,
  season = 1,
  episode = 1,
  source = DEFAULT_EMBED_SOURCE,
  onExit,
  onEpisode,
  updateUrl = false,
}: {
  film: Film;
  season?: number;
  episode?: number;
  source?: EmbedSourceId;
  onExit?: () => void;
  onEpisode?: (season: number, episode: number) => void;
  updateUrl?: boolean;
}) {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  // Immersive by design (per vidrift.net/docs): the iframe mounts straight
  // away and fills its box edge-to-edge — no site chrome over it. The
  // player autoplays muted and unmutes on first interaction; its own
  // loading card (brand/title/backdrop via params) covers the wait.

  const parsed = useMemo(() => parseTmdbSlug(film.slug), [film.slug]);

  // Build the embed URL only after mount: it depends on saved settings and
  // the current origin, which would otherwise mismatch SSR (hydration).
  // The backdrop placeholder stays visible until the iframe mounts.
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!parsed) return;
    const settings = loadSettings();
    const subCode = settings.subtitlesEnabled ? SUB_CODES[settings.subtitleLang] : undefined;
    const url = buildEmbedUrl(source, film, season, episode, {
      accentHex: settings.accent.replace("#", ""),
      brandLogo: `${window.location.origin}/icon.svg`,
      autoNext: settings.autoNext,
      subCode,
      prioritizeServer: settings.prioritizeServer,
      poster: film.backdrop,
    });
    setLoaded(false);
    setEmbedUrl(url);
  }, [source, parsed, film, season, episode]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data as {
        type?: string;
        currentTime?: number;
        duration?: number;
        season?: number;
        episode?: number;
      };
      // CineSrc back button (`back=close`): close the overlay / return to details.
      if (source === "cinesrc" && e.origin === CINESRC_ORIGIN && data?.type === "cinesrc:close") {
        if (onExit) onExit();
        else router.push(`/film/${film.slug}`);
        return;
      }
      if (source !== DEFAULT_EMBED_SOURCE || e.origin !== EMBED_ORIGIN) return;
      if (!data?.type) return;
      if (data.type === "vidrift:progress" && typeof data.currentTime === "number" && typeof data.duration === "number") {
        saveProgress(film.slug, data.currentTime, data.duration, data.season, data.episode);
      } else if (data.type === "vidrift:ended" && typeof data.duration === "number") {
        saveProgress(film.slug, data.duration, data.duration, data.season, data.episode);
        markWatched(film.slug);
      } else if (data.type === "vidrift:exit") {
        if (onExit) onExit();
        else router.push(`/film/${film.slug}`);
      } else if (data.type === "vidrift:episode" && typeof data.season === "number" && typeof data.episode === "number") {
        // New episode = fresh position; drop the old episode's progress so
        // Continue Watching never resumes the wrong episode.
        const saved = getProgress(film.slug);
        if (saved && (saved.season !== data.season || saved.episode !== data.episode)) clearProgress(film.slug);
        onEpisode?.(data.season, data.episode);
        if (updateUrl) window.history.replaceState(null, "", `?s=${data.season}&e=${data.episode}`);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [film.slug, router, onExit, onEpisode, updateUrl, source]);

  const onFrameLoad = () => {
    setLoaded(true);
    if (source !== DEFAULT_EMBED_SOURCE) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    const saved = getProgress(film.slug);
    if (saved && saved.t > 10) {
      win.postMessage({ type: "vidrift:resume", currentTime: saved.t }, EMBED_ORIGIN);
    }
    const label = qualityLabel(loadSettings().quality);
    if (label !== "Auto") {
      win.postMessage({ type: "vidrift:quality-preference", label }, EMBED_ORIGIN);
    }
    // Prefer the fastest server from the first frame (failover stays automatic).
    if (loadSettings().prioritizeServer) {
      win.postMessage({ type: "vidrift:set", server: "vela" }, EMBED_ORIGIN);
    }
  };

  if (!parsed) return null;

  return (
    <div className="absolute inset-0 bg-black">
      <Image src={backdropOf(film)} alt="" fill priority sizes="100vw" className="object-cover" />
      {embedUrl ? (
        <iframe
          ref={iframeRef}
          key={embedUrl}
          src={embedUrl}
          title={`${film.title} player`}
          className={`absolute inset-0 h-full w-full border-0 transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
          // Players that work inside a sandbox get one: the sandbox blocks
          // pop-up ads and top-page navigation. Vidrift stays unsandboxed
          // for its postMessage bridge; VidY and VidSrc refuse the sandbox.
          sandbox={
            embedSourceMeta(source).sandboxed
              ? "allow-scripts allow-same-origin allow-presentation allow-forms"
              : undefined
          }
          // No referrer for every source, like Vidrift: several embed ads
          // only fire when the request carries an outside referrer.
          referrerPolicy="no-referrer"
          onLoad={onFrameLoad}
        />
      ) : null}
    </div>
  );
}

interface NextTitle {
  slug: string;
  title: string;
  poster: string;
  year: number;
}

/**
 * Full watch page for TMDB titles: VidRift embed + title/episode info below.
 */
export function VidriftPlayer({
  film,
  season = 1,
  episode = 1,
  next,
  initialSource,
}: {
  film: Film;
  season?: number;
  episode?: number;
  next: NextTitle | null;
  initialSource?: string;
}) {
  const [ep, setEp] = useState({ season, episode });
  const [source, setSource] = useState<EmbedSourceId>(() =>
    isEmbedSourceId(initialSource) ? initialSource : DEFAULT_EMBED_SOURCE,
  );
  const parsed = parseTmdbSlug(film.slug);
  if (!parsed) return null;
  const isSeries = parsed.kind === "series";

  const pickSource = (nextSource: EmbedSourceId) => {
    setSource(nextSource);
    try {
      const url = new URL(window.location.href);
      if (nextSource === DEFAULT_EMBED_SOURCE) url.searchParams.delete("src");
      else url.searchParams.set("src", nextSource);
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    } catch {
      // ignore URL sync failures
    }
  };

  return (
    <main className="min-h-[100svh] bg-black pb-16 text-white">
      <div className="mx-auto w-full max-w-[1500px] lg:px-6 lg:pt-20">
        <div className="relative aspect-video max-h-[calc(100dvh-64px)] w-full overflow-hidden bg-[#0a0a0a] ring-1 ring-white/10 lg:rounded-2xl">
          <VidriftFrame
            film={film}
            season={ep.season}
            episode={ep.episode}
            source={source}
            updateUrl
            onEpisode={(s, e) => setEp({ season: s, episode: e })}
          />
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1100px] px-5 pt-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/film/${film.slug}`}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-400 transition hover:text-white"
          >
            <ArrowLeft size={14} /> Back to details
          </Link>
          <div
            className="no-scrollbar flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full border border-white/10 bg-white/[0.04] p-1"
            role="tablist"
            aria-label="Embed source"
          >
            <span className="pl-2.5 pr-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
              Source
            </span>
            {EMBED_SOURCES.map((item) => {
              const active = item.id === source;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => pickSource(item.id)}
                  title={item.hint}
                  className={`h-8 shrink-0 rounded-full px-3.5 text-[12.5px] font-semibold transition duration-200 active:scale-[0.96] ${
                    active ? "bg-white text-black" : "text-white/65 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </div>
        <h1 className="sr-only">{film.title}</h1>
        {film.logo ? (
          <div className="relative mt-3 h-11 w-[min(420px,80vw)]" aria-hidden>
            <Image
              src={film.logo}
              alt=""
              fill
              sizes="(max-width: 640px) 80vw, 420px"
              className="object-contain object-left"
            />
          </div>
        ) : (
          <p aria-hidden className="mt-3 text-[26px] font-medium tracking-tight text-white sm:text-[32px]">
            {film.title}
          </p>
        )}
        <p className="mt-2 text-[13px] text-neutral-400">
          {film.year}
          {isSeries ? (
            <>
              <span className="mx-2 text-white/25">•</span>
              Season {ep.season} · Episode {ep.episode}
            </>
          ) : null}
          <span className="mx-2 text-white/25">•</span>
          {film.genres.join(", ")}
        </p>
        <p className="mt-3 line-clamp-2 max-w-2xl text-[14px] leading-relaxed text-neutral-400">{film.synopsis}</p>

        {next ? (
          <Link
            href={`/watch/${next.slug}`}
            className="group mt-6 flex w-fit items-center gap-4 rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 pr-6 transition hover:border-white/[0.18] hover:bg-white/[0.05]"
          >
            <span className="relative aspect-video w-[120px] shrink-0 overflow-hidden rounded-lg">
              <Image src={next.poster} alt="" fill sizes="120px" className="object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/35">
                <Play size={16} className="fill-white text-white" />
              </span>
            </span>
            <span>
              <span className="block text-[10.5px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Up next</span>
              <span className="mt-0.5 block text-[15px] font-semibold text-white group-hover:underline">{next.title}</span>
              <span className="text-[12px] text-neutral-500">{next.year}</span>
            </span>
          </Link>
        ) : null}
      </div>
    </main>
  );
}
