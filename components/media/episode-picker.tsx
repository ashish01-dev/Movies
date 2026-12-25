"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Play } from "lucide-react";
import { usePlayer } from "@/components/player/player-overlay";
import { parseTmdbSlug } from "@/components/player/vidrift-player";
import { getProgress, PROGRESS_EVENT } from "@/lib/progress";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

interface EpisodeInfo {
  number: number;
  name: string;
  still?: string;
  runtime?: number;
}

function formatRuntime(min?: number): string | null {
  if (!min || min <= 0) return null;
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Season + episode picker for series: choose a season, then any episode
 * to start streaming from there (instead of always S1 E1). Episode
 * names/stills load on demand per season; falls back to numbered
 * episode buttons when names are unavailable.
 */
export function EpisodePicker({
  film,
  onPlay,
  heading = true,
}: {
  film: Film;
  onPlay?: (season: number, episode: number) => void;
  heading?: boolean;
}) {
  const { openPlayer } = usePlayer();
  const settings = useSettings();
  const parsed = parseTmdbSlug(film.slug);
  const seasons = useMemo(() => {
    const fromDetails = film.seasonDetails?.map((s) => s.season).filter((n) => n > 0) ?? [];
    if (fromDetails.length > 0) return fromDetails.sort((a, b) => a - b);
    return Array.from({ length: film.seasons ?? 1 }, (_, i) => i + 1);
  }, [film.seasonDetails, film.seasons]);

  const [season, setSeason] = useState(seasons[0] ?? 1);
  const [episodes, setEpisodes] = useState<EpisodeInfo[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [lastWatched, setLastWatched] = useState<{ season?: number; episode?: number } | null>(null);

  // Mark the episode saved in local progress (and keep it in sync with playback).
  useEffect(() => {
    const sync = () => {
      const saved = getProgress(film.slug);
      setLastWatched(saved ? { season: saved.season, episode: saved.episode } : null);
    };
    sync();
    window.addEventListener(PROGRESS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, [film.slug]);

  useEffect(() => {
    setShowAll(false);
  }, [season]);

  useEffect(() => {
    if (!seasons.includes(season)) setSeason(seasons[0] ?? 1);
  }, [seasons, season]);

  useEffect(() => {
    if (!parsed) return;
    let alive = true;
    setLoading(true);
    setEpisodes(null);
    fetch(`/api/season?slug=${encodeURIComponent(film.slug)}&season=${season}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("season fetch failed"))))
      .then((data: { episodes?: EpisodeInfo[] }) => {
        if (alive) setEpisodes(Array.isArray(data.episodes) ? data.episodes : []);
      })
      .catch(() => {
        if (alive) setEpisodes([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [film.slug, season]);

  if (!parsed || parsed.kind !== "series") return null;

  const knownCount = film.seasonDetails?.find((s) => s.season === season)?.episodes;
  const fallbackCount = knownCount ?? episodes?.length ?? 0;
  const COLLAPSED_COUNT = 8;
  const visibleEpisodes = episodes ? (showAll ? episodes : episodes.slice(0, COLLAPSED_COUNT)) : [];
  const hiddenEpisodeCount = episodes ? Math.max(0, episodes.length - COLLAPSED_COUNT) : 0;
  const play = (episode: number) => {
    if (onPlay) onPlay(season, episode);
    else openPlayer(film, { season, episode });
  };

  return (
    <section aria-label="Episodes" className="mt-6">
      {heading ? <h3 className="text-[18px] font-semibold text-white sm:text-[20px]">Episodes</h3> : null}

      <div className="no-scrollbar mt-4 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Season">
        {seasons.map((s) => (
          <button
            key={s}
            type="button"
            role="tab"
            aria-selected={season === s}
            onClick={() => setSeason(s)}
            className={cn(
              "h-9 shrink-0 rounded-[10px] border px-4 text-[13.5px] font-medium transition duration-200 active:scale-[0.97]",
              season === s
                ? "border-white bg-white text-black"
                : "border-white/12 bg-white/[0.04] text-neutral-300 hover:border-white/30 hover:text-white",
            )}
          >
            Season {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="mt-4 flex items-center gap-2 text-[13px] text-neutral-500" aria-live="polite">
          <Loader2 size={15} className="animate-spin" /> Loading episodes…
        </div>
      ) : episodes && episodes.length > 0 ? (
        <>
          <div className="mt-4 grid gap-2">
            {visibleEpisodes.map((ep) => {
              const isLastWatched = lastWatched?.season === season && lastWatched?.episode === ep.number;
              return (
                <button
                  key={ep.number}
                  type="button"
                  onClick={() => play(ep.number)}
                  aria-label={
                    settings.spoilerMode
                      ? `Play season ${season} episode ${ep.number}`
                      : `Play season ${season} episode ${ep.number}: ${ep.name}`
                  }
                  className={cn(
                    "group flex items-center gap-3 rounded-xl border p-2.5 text-left transition duration-200 hover:border-white/20 hover:bg-white/[0.06] active:scale-[0.99] sm:gap-4 sm:p-3",
                    isLastWatched
                      ? "border-emerald-300/30 bg-emerald-400/[0.06]"
                      : "border-white/[0.07] bg-white/[0.03]",
                  )}
                >
                  <span className={cn("relative aspect-video w-[104px] shrink-0 overflow-hidden rounded-lg bg-[#121114] sm:w-[128px]", settings.spoilerMode && "select-none blur-[7px]")}>
                    {ep.still ? (
                      <Image src={ep.still} alt="" fill sizes="128px" loading="lazy" className="object-cover" />
                    ) : (
                      <span className="absolute inset-0 grid place-items-center text-[15px] font-semibold text-white/65">E{ep.number}</span>
                    )}
                    <span className="absolute inset-0 grid place-items-center bg-black/35 opacity-0 transition duration-200 group-hover:opacity-100">
                      <Play size={18} className="fill-white text-white" />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-[14px] font-semibold text-white", settings.spoilerMode && "select-none blur-[7px]")}>
                      {ep.number}. {ep.name}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12px] text-neutral-400">
                      <span>
                        S{season} E{ep.number}
                        {formatRuntime(ep.runtime) ? ` · ${formatRuntime(ep.runtime)}` : ""}
                      </span>
                      {isLastWatched ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <Check size={11} strokeWidth={3} aria-hidden /> Last watched
                        </span>
                      ) : null}
                    </span>
                  </span>
                  <Play size={16} className="mr-1 shrink-0 fill-white/70 text-white/70 transition group-hover:fill-white group-hover:text-white" />
                </button>
              );
            })}
          </div>
          {hiddenEpisodeCount > 0 ? (
            <div className="mt-3 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                className="inline-flex h-10 items-center rounded-[10px] border border-white/15 bg-white/[0.04] px-5 text-[13px] font-semibold text-white transition hover:border-white/35 hover:bg-white/[0.08] active:scale-[0.98]"
              >
                {showAll ? "Show fewer episodes" : `Show all ${episodes.length} episodes`}
              </button>
            </div>
          ) : null}
        </>
      ) : fallbackCount > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: fallbackCount }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => play(n)}
              aria-label={`Play season ${season} episode ${n}`}
              className="h-10 min-w-11 rounded-[10px] border border-white/12 bg-white/[0.04] px-3 text-[13.5px] font-medium text-neutral-200 transition duration-200 hover:border-white/35 hover:bg-white/[0.08] hover:text-white active:scale-[0.97]"
            >
              E{n}
            </button>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-[13px] text-neutral-500">Episodes for this season aren&rsquo;t listed yet — press Play to start S{season} E1.</p>
      )}
    </section>
  );
}
