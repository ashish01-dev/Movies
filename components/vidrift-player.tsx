"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { getProgress, saveProgress } from "@/lib/progress";
import { markWatched } from "@/lib/watched";
import { loadSettings } from "@/lib/settings";
import { backdropOf } from "@/lib/ratings";
import type { Film } from "@/lib/types";

const EMBED_ORIGIN = "https://embed.vidrift.net";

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
  onExit,
  onEpisode,
  updateUrl = false,
}: {
  film: Film;
  season?: number;
  episode?: number;
  onExit?: () => void;
  onEpisode?: (season: number, episode: number) => void;
  updateUrl?: boolean;
}) {
  const router = useRouter();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState(false);
  // Click-to-load: the iframe mounts only after a deliberate click on our
  // poster. This absorbs the stray first click (which provider ad layers
  // often hijack into redirects) on OUR layer instead of the embed's.
  const [started, setStarted] = useState(false);

  const parsed = useMemo(() => parseTmdbSlug(film.slug), [film.slug]);

  // Build the embed URL only after mount: it depends on saved settings and
  // the current origin, which would otherwise mismatch SSR (hydration).
  // The backdrop placeholder stays visible until the iframe mounts.
  const [embedUrl, setEmbedUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!parsed) return;
    const settings = loadSettings();
    const base =
      parsed.kind === "movie"
        ? `${EMBED_ORIGIN}/embed/movie/${parsed.id}`
        : `${EMBED_ORIGIN}/embed/tv/${parsed.id}/${season}/${episode}`;
    const accentHex = settings.accent.replace("#", "");
    const params = new URLSearchParams({
      brand: "Amovies",
      brandColor: /^[0-9a-fA-F]{6}$/.test(accentHex) ? accentHex : "38bdf8",
      title: film.title,
      exit: "1",
      showTitle: "1",
      download: "1",
      caps: "0",
      font: "Plus Jakarta Sans",
    });
    if (film.backdrop) params.set("poster", film.backdrop);
    params.set("brandLogo", `${window.location.origin}/icon.svg`);
    params.set("watermark", "1");
    if (!settings.autoNext) params.set("autonext", "0");
    if (settings.subtitlesEnabled) {
      const code = SUB_CODES[settings.subtitleLang];
      if (code) params.set("sub", code);
    }
    setEmbedUrl(`${base}?${params.toString()}`);
  }, [parsed, film.title, film.backdrop, season, episode]);

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== EMBED_ORIGIN) return;
      const data = e.data as {
        type?: string;
        currentTime?: number;
        duration?: number;
        season?: number;
        episode?: number;
      };
      if (!data?.type) return;
      if (data.type === "vidrift:progress" && typeof data.currentTime === "number" && typeof data.duration === "number") {
        saveProgress(film.slug, data.currentTime, data.duration);
      } else if (data.type === "vidrift:ended" && typeof data.duration === "number") {
        saveProgress(film.slug, data.duration, data.duration);
        markWatched(film.slug);
      } else if (data.type === "vidrift:exit") {
        if (onExit) onExit();
        else router.push(`/film/${film.slug}`);
      } else if (data.type === "vidrift:episode" && typeof data.season === "number" && typeof data.episode === "number") {
        onEpisode?.(data.season, data.episode);
        if (updateUrl) window.history.replaceState(null, "", `?s=${data.season}&e=${data.episode}`);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [film.slug, router, onExit, onEpisode, updateUrl]);

  const onFrameLoad = () => {
    setLoaded(true);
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
  };

  if (!parsed) return null;

  return (
    <div className="absolute inset-0 bg-[#0a0a0a]">
      <Image src={backdropOf(film)} alt="" fill priority sizes="100vw" className="object-cover opacity-60" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
      {!started ? (
        <button
          type="button"
          onClick={() => setStarted(true)}
          aria-label={`Play ${film.title}${parsed.kind === "series" ? ` season ${season} episode ${episode}` : ""}`}
          className="absolute inset-0 grid cursor-pointer place-items-center"
        >
          <span className="flex flex-col items-center gap-4">
            <span className="grid h-[72px] w-[72px] place-items-center rounded-[10px] bg-white text-black shadow-[0_18px_50px_-12px_rgba(0,0,0,0.8)] transition duration-200 hover:scale-105 active:scale-95">
              <Play size={28} className="ml-1 fill-black text-black" />
            </span>
            <span className="text-center">
              {film.logo ? (
                <span className="relative mx-auto block h-10 w-[min(340px,72vw)]" aria-hidden>
                  <Image
                    src={film.logo}
                    alt=""
                    fill
                    sizes="340px"
                    className="object-contain drop-shadow-[0_4px_18px_rgba(0,0,0,0.75)]"
                  />
                </span>
              ) : (
                <span className="block max-w-[80vw] truncate text-[17px] font-semibold text-white [text-shadow:0_2px_14px_rgba(0,0,0,0.8)]">
                  {film.title}
                </span>
              )}
              <span className="mt-1 block text-[11px] font-medium uppercase tracking-[0.18em] text-white/70">
                {parsed.kind === "series" ? `Season ${season} · Episode ${episode} — tap to play` : "Tap to play"}
              </span>
            </span>
          </span>
        </button>
      ) : !loaded ? (
        <p className="absolute bottom-4 left-1/2 -translate-x-1/2 text-[11px] font-medium uppercase tracking-[0.18em] text-white/60">
          Finding a source…
        </p>
      ) : null}
      {started && embedUrl ? (
        <iframe
          ref={iframeRef}
          key={embedUrl}
          src={embedUrl}
          title={`${film.title} player`}
          className={`absolute inset-0 h-full w-full border-0 transition-opacity duration-700 ${loaded ? "opacity-100" : "opacity-0"}`}
          allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
          allowFullScreen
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
}: {
  film: Film;
  season?: number;
  episode?: number;
  next: NextTitle | null;
}) {
  const [ep, setEp] = useState({ season, episode });
  const parsed = parseTmdbSlug(film.slug);
  if (!parsed) return null;
  const isSeries = parsed.kind === "series";

  return (
    <main className="min-h-[100svh] bg-black pb-16 text-white">
      <div className="mx-auto w-full max-w-[1500px] lg:px-6 lg:pt-20">
        <div className="relative aspect-video max-h-[calc(100dvh-64px)] w-full overflow-hidden bg-[#0a0a0a] ring-1 ring-white/10 lg:rounded-2xl">
          <VidriftFrame film={film} season={season} episode={episode} updateUrl onEpisode={(s, e) => setEp({ season: s, episode: e })} />
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1100px] px-5 pt-6">
        <Link
          href={`/film/${film.slug}`}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-400 transition hover:text-white"
        >
          <ArrowLeft size={14} /> Back to details
        </Link>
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
