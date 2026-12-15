"use client";

import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  FastForward,
  Maximize,
  Pause,
  Play,
  Rewind,
  Settings2,
  SkipForward,
  Volume2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { backdropOf } from "@/lib/ratings";
import { formatClock } from "@/lib/format";
import { getProgress, saveProgress } from "@/lib/progress";
import { markWatched } from "@/lib/watched";
import { loadSettings } from "@/lib/settings";
import type { Film } from "@/lib/types";

interface NextTitle {
  slug: string;
  title: string;
  poster: string;
  year: number;
}

const circleBtn =
  "grid place-items-center rounded-[10px] border border-white/20 bg-black/45 text-white backdrop-blur-md transition duration-200 hover:border-white/50 hover:bg-black/70 active:scale-95";

/**
 * ShuttleTV-style player: plain white/black controls, CSS scrubbers,
 * progress saved to Continue Watching. Titles with a real source play
 * through <video>; the rest preview over key art until the server lands.
 */
export function PlayerShell({ film, next, onClose }: { film: Film; next: NextTitle | null; onClose?: () => void }) {
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const lastSavedRef = useRef(-1);
  const hideTimerRef = useRef<number | undefined>(undefined);
  const [chromeVisible, setChromeVisible] = useState(true);
  const source = film.sources[0];
  const hasRealSource = Boolean(source?.src);

  const total = film.runtime * 60;
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [volume, setVolume] = useState(80);
  const [duration, setDuration] = useState(total);

  // Resume where this device left off.
  useEffect(() => {
    const saved = getProgress(film.slug);
    if (saved && saved.d > 0) {
      setTime(saved.t);
      setDuration(saved.d);
      if (hasRealSource && videoRef.current) videoRef.current.currentTime = saved.t;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [film.slug]);

  const persist = useCallback(
    (t: number, d: number) => {
      const sec = Math.floor(t);
      if (sec === lastSavedRef.current) return;
      lastSavedRef.current = sec;
      saveProgress(film.slug, t, d);
    },
    [film.slug],
  );

  const seekStep = loadSettings().seekTime || 10;
  const autoNext = loadSettings().autoNext;

  // Auto-hide chrome while playing; any pointer movement brings it back.
  const pokeChrome = useCallback(() => {
    setChromeVisible(true);
    window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setChromeVisible(false), 2600);
  }, []);

  useEffect(() => {
    if (!playing) {
      setChromeVisible(true);
      window.clearTimeout(hideTimerRef.current);
      return;
    }
    pokeChrome();
  }, [playing, pokeChrome]);

  const goNext = useCallback(() => {
    if (next) router.push(`/watch/${next.slug}`);
  }, [next, router]);

  // Simulated playback for key-art previews (skim speed so the bar visibly moves).
  useEffect(() => {
    if (hasRealSource || !playing) return;
    const id = window.setInterval(() => {
      setTime((t) => {
        const nextT = t + 1;
        persist(nextT, total);
        if (nextT >= total) {
          setPlaying(false);
          markWatched(film.slug);
          if (autoNext && next) window.setTimeout(goNext, 900);
          return total;
        }
        return nextT;
      });
    }, 200);
    return () => window.clearInterval(id);
  }, [hasRealSource, playing, total, persist, autoNext, next, goNext]);

  const toggle = useCallback(() => {
    const video = videoRef.current;
    if (hasRealSource && video) {
      if (video.paused) void video.play();
      else video.pause();
      return;
    }
    setPlaying((value) => !value);
  }, [hasRealSource]);

  const seek = (seconds: number) => {
    const clamped = Math.max(0, Math.min(seconds, duration));
    setTime(clamped);
    persist(clamped, duration);
    const video = videoRef.current;
    if (video && hasRealSource) video.currentTime = clamped;
  };

  const skip = (delta: number) => seek(time + delta);

  const onVolume = (value: number) => {
    setVolume(value);
    if (videoRef.current) videoRef.current.volume = value / 100;
  };

  const fullscreen = () => {
    const el = wrapRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => undefined);
  };

  const pct = duration > 0 ? (Math.min(time, duration) / duration) * 100 : 0;
  const volPct = volume;

  return (
    <div
      ref={wrapRef}
      onMouseMove={pokeChrome}
      onTouchStart={pokeChrome}
      className={`relative flex ${onClose ? "h-full" : "h-[100svh]"} flex-col overflow-hidden bg-black text-white ${playing && !chromeVisible ? "cursor-none" : ""}`}
    >
      <div className="absolute inset-0" onClick={toggle} role="button" aria-label={playing ? "Pause" : "Play"}>
        {hasRealSource ? (
          <video
            ref={videoRef}
            src={source!.src}
            poster={backdropOf(film)}
            className="h-full w-full object-contain"
            playsInline
            preload="metadata"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => {
              markWatched(film.slug);
              if (autoNext && next) window.setTimeout(goNext, 900);
            }}
            onTimeUpdate={(e) => {
              setTime(e.currentTarget.currentTime);
              persist(e.currentTarget.currentTime, e.currentTarget.duration || duration);
            }}
            onLoadedMetadata={(e) => {
              setDuration(e.currentTarget.duration || total);
              e.currentTarget.volume = volume / 100;
              const saved = getProgress(film.slug);
              if (saved) e.currentTarget.currentTime = saved.t;
            }}
          />
        ) : (
          <Image
            src={backdropOf(film)}
            alt=""
            fill
            priority
            sizes="100vw"
            className={`object-cover object-[50%_20%] transition-[filter] duration-500 ${playing ? "brightness-[0.94]" : "brightness-[0.72]"}`}
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-transparent to-black/85" />
      </div>

      {/* Top bar */}
      <div
        className={`relative z-10 flex items-start justify-between gap-3 p-4 transition-opacity duration-300 sm:p-6 ${
          playing && !chromeVisible ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          {onClose ? (
            <button type="button" onClick={onClose} aria-label={`Close player`} className={cnBtn()}>
              <ArrowLeft size={18} />
            </button>
          ) : (
            <Link href={`/film/${film.slug}`} aria-label={`Back to ${film.title}`} className={cnBtn()}>
              <ArrowLeft size={18} />
            </Link>
          )}
          <div className="min-w-0">
            <p className="truncate text-lg font-bold leading-tight sm:text-xl">{film.title}</p>
            <p className="text-[11px] font-medium text-white/60">
              {film.year} · {film.certification} · {film.genres.slice(0, 2).join(" / ")}
            </p>
          </div>
          {!hasRealSource ? (
            <span className="ml-1 hidden rounded-[10px] bg-[#e50914] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white sm:block">
              Soon
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label="Playback settings"
            className={cnBtn()}
            onClick={() =>
              toast("Playback settings", {
                description: hasRealSource
                  ? "Quality and subtitles follow your connection automatically."
                  : "Quality, subtitles and speed arrive with the streaming server.",
              })
            }
          >
            <Settings2 size={18} />
          </button>
          {next ? (
            <Link
              href={`/watch/${next.slug}`}
              className="hidden h-10 items-center gap-2 rounded-[10px] border border-white/20 bg-black/45 px-4 text-[13px] font-semibold backdrop-blur-md transition hover:border-white/50 hover:bg-black/70 sm:inline-flex"
            >
              Up next <SkipForward size={15} />
            </Link>
          ) : null}
        </div>
      </div>

      {/* Center play */}
      {!playing ? (
        <div className="pointer-events-none relative z-10 flex flex-1 items-center justify-center">
          <div className="pointer-events-auto flex flex-col items-center gap-4 px-6 text-center">
            <button
              type="button"
              aria-label={hasRealSource ? "Play" : "Play preview"}
              onClick={toggle}
              className="grid h-20 w-20 place-items-center rounded-[10px] bg-white text-black shadow-[0_18px_50px_-12px_rgba(0,0,0,0.8)] transition duration-200 hover:scale-105 active:scale-95"
            >
              <Play size={30} className="ml-1 fill-current" />
            </button>
            <p className="max-w-sm text-[13px] leading-relaxed text-white/75 [text-shadow:0_2px_12px_rgba(0,0,0,0.9)]">
              {hasRealSource
                ? "Open cinema short — streaming from the archive."
                : "Streaming server coming soon. This preview player works end to end — seek, skip, volume, fullscreen and resume — with key art standing in for the stream."}
            </p>
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1" onClick={toggle} role="button" aria-label="Pause" />
      )}

      {/* Bottom controls */}
      <div
        className={`relative z-10 px-4 pb-4 transition-opacity duration-300 sm:px-6 sm:pb-6 ${
          playing && !chromeVisible ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <div className="mx-auto max-w-[1400px]">
          <div className="flex items-center gap-3">
            <span className="w-12 text-right text-[11px] font-semibold tabular-nums text-white/85">{formatClock(time)}</span>
            <input
              type="range"
              min={0}
              max={duration}
              step={1}
              value={Math.min(time, duration)}
              onChange={(e) => seek(Number(e.target.value))}
              className="scrubber min-w-0 flex-1"
              style={{ "--fill": `${pct}%` } as React.CSSProperties}
              aria-label="Seek"
            />
            <span className="w-12 text-[11px] font-semibold tabular-nums text-white/55">-{formatClock(Math.max(0, duration - time))}</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-[10px] border border-white/15 bg-black/45 p-1 backdrop-blur-md" role="group" aria-label="Playback controls">
              <button type="button" onClick={() => skip(-seekStep)} aria-label={`Back ${seekStep} seconds`} className="grid h-9 w-10 place-items-center rounded-[10px] transition hover:bg-white/[0.14] active:scale-95">
                <Rewind size={17} />
              </button>
              <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="grid h-9 w-10 place-items-center rounded-[10px] transition hover:bg-white/[0.14] active:scale-95">
                {playing ? <Pause size={17} className="fill-current" /> : <Play size={17} className="fill-current" />}
              </button>
              <button type="button" onClick={() => skip(seekStep)} aria-label={`Forward ${seekStep} seconds`} className="grid h-9 w-10 place-items-center rounded-[10px] transition hover:bg-white/[0.14] active:scale-95">
                <FastForward size={17} />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Volume2 size={16} className="text-white/70" aria-hidden />
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={volume}
                onChange={(e) => onVolume(Number(e.target.value))}
                className="scrubber w-24 sm:w-32"
                style={{ "--fill": `${volPct}%` } as React.CSSProperties}
                aria-label="Volume"
              />
            </div>

            {!hasRealSource ? (
              <span className="hidden rounded-[10px] border border-white/15 bg-black/45 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/60 backdrop-blur md:block">
                Preview · key art
              </span>
            ) : (
              <span className="hidden rounded-[10px] border border-emerald-300/25 bg-emerald-400/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200 md:block">
                Now streaming
              </span>
            )}

            <div className="ml-auto flex items-center gap-2">
              {next ? (
                <Link href={`/watch/${next.slug}`} aria-label="Up next" className={cnBtn() + " sm:hidden"}>
                  <SkipForward size={17} />
                </Link>
              ) : null}
              <button type="button" onClick={fullscreen} aria-label="Fullscreen" className={cnBtn()}>
                <Maximize size={17} />
              </button>
            </div>
          </div>

          {next ? (
            <p className="mt-3 truncate text-[11.5px] text-white/45">
              Up next:{" "}
              <Link href={`/watch/${next.slug}`} className="font-semibold text-white/75 underline decoration-white/25 underline-offset-4 hover:text-white">
                {next.title}
              </Link>{" "}
              ({next.year})
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );

  function cnBtn() {
    return circleBtn + " h-10 w-10 shrink-0";
  }
}
