"use client";

import dynamic from "next/dynamic";
import { Clapperboard, Download, ExternalLink, Play, Star, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MyListButton } from "@/components/media/my-list-button";
import { usePlayer } from "@/components/player/player-overlay";
import { ShareButton } from "@/components/media/share-button";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/format";
import { recordClick } from "@/lib/clicks";
import type { Film } from "@/lib/types";

const TrailerDialog = dynamic(() => import("@/components/player/trailer-dialog").then((m) => m.TrailerDialog), {
  ssr: false,
});

/** Primary Play pill with compact, round icon actions for secondary controls. */
export function FilmActions({ film }: { film: Film }) {
  // Visiting the detail page counts as a click for the ranked Top 10.
  useEffect(() => {
    recordClick(film.slug);
  }, [film.slug]);
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [downloadOpen, setDownloadOpen] = useState(false);
  const downloadDialogRef = useRef<HTMLDivElement>(null);
  const { openPlayer } = usePlayer();
  const isSeries = film.contentKind === "series";
  const tmdbMovieId = /^tmdb-movie-(\d+)$/.exec(film.slug)?.[1];
  useDialogFocus(downloadDialogRef);

  useEffect(() => {
    if (!downloadOpen) return;
    lockScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDownloadOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [downloadOpen]);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => openPlayer(film)}
          aria-label={`Play ${film.title}`}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-semibold text-black transition duration-200 hover:bg-white/85 active:scale-[0.98] sm:h-12 sm:px-7 sm:text-[15px]"
        >
          <Play size={17} className="fill-current" />
          {isSeries ? "Play S1 E1" : "Play"}
        </button>

        <button
          type="button"
          onClick={() => setTrailerOpen(true)}
          aria-label={`Play trailer for ${film.title}`}
          title="Trailer"
          className="group grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/25 text-white backdrop-blur-xl backdrop-saturate-150 transition duration-200 hover:border-white/45 hover:bg-black/40 active:scale-95 sm:h-12 sm:w-12"
        >
          <Clapperboard size={17} className="transition-transform duration-200 group-active:scale-75" />
        </button>

        {tmdbMovieId ? (
          <button
            type="button"
            onClick={() => setDownloadOpen(true)}
            aria-label={`Open download options for ${film.title} on Streamrip`}
            title="Download"
            className="group grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-black/25 text-white backdrop-blur-xl backdrop-saturate-150 transition duration-200 hover:border-white/45 hover:bg-black/40 active:scale-95 sm:h-12 sm:w-12"
          >
            <Download size={17} className="transition-transform duration-200 group-active:scale-75" />
          </button>
        ) : null}

        <MyListButton slug={film.slug} title={film.title} iconOnly />
        <ShareButton title={film.title} />
      </div>

      {trailerOpen ? <TrailerDialog film={film} onClose={() => setTrailerOpen(false)} /> : null}
      {downloadOpen && tmdbMovieId && typeof document !== "undefined"
        ? createPortal(
            <div
              className="modal-backdrop-in fixed inset-0 z-[10000] grid place-items-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setDownloadOpen(false);
              }}
            >
              <div
                ref={downloadDialogRef}
                role="dialog"
                aria-modal="true"
                aria-label={`Download options for ${film.title}`}
                tabIndex={-1}
                className="fade-up relative flex max-h-[min(92dvh,980px)] w-full max-w-[1080px] flex-col overflow-hidden rounded-[20px] border border-white/15 bg-[#101113] shadow-[0_40px_120px_rgba(0,0,0,0.75)] outline-none"
              >
                <header className="flex shrink-0 items-center justify-between gap-4 border-b border-white/[0.08] px-4 py-3.5 sm:px-5">
                  <div className="min-w-0">
                    <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-brass/75">Download options</p>
                    <h2 className="mt-0.5 truncate text-[14px] font-semibold text-white sm:text-[15px]">{film.title}</h2>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <a
                      href={`https://streamrip.fun/movie/${tmdbMovieId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open Streamrip in a new tab"
                      title="Open separately"
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 text-[11.5px] font-medium text-white/65 transition hover:bg-white/[0.08] hover:text-white sm:px-3"
                    >
                      <span className="hidden sm:inline">Open separately</span><ExternalLink size={13} />
                    </a>
                    <button
                      type="button"
                      onClick={() => setDownloadOpen(false)}
                      aria-label="Close download options"
                      title="Close"
                      className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-white/70 transition hover:bg-white/[0.1] hover:text-white"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </header>
                <div className="min-h-0 flex-1 bg-[#0b0c0d]">
                  <iframe
                    src={`https://streamrip.fun/movie/${tmdbMovieId}`}
                    title={`Streamrip download options for ${film.title}`}
                    loading="lazy"
                    allow="fullscreen"
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="h-[min(72dvh,760px)] min-h-[min(55dvh,420px)] w-full border-0 bg-[#0b0c0d]"
                  />
                </div>
                <p className="shrink-0 border-t border-white/[0.07] px-4 py-2 text-[10px] leading-relaxed text-white/35 sm:px-5">
                  Download links are indexed by Streamrip; files are hosted by third parties. Check the source and local rights before downloading.
                </p>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

const RATING_LABELS = ["", "Terrible", "Terrible", "Poor", "Poor", "Meh", "Okay", "Good", "Great", "Excellent", "Masterpiece"];

/** Interactive “your rating” — 10 glowing stars with live verdict labels, saved on this device. */
export function YourRating({ slug, title }: { slug: string; title: string }) {
  const [value, setValue] = useState(0);
  const [hover, setHover] = useState(0);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(`nocturne-rating-${slug}`) ?? 0);
      if (saved >= 1 && saved <= 10) setValue(saved);
    } catch {
      // ignore
    }
  }, [slug]);

  const rate = (next: number) => {
    setValue(next);
    try {
      window.localStorage.setItem(`nocturne-rating-${slug}`, String(next));
    } catch {
      // ignore
    }
    toast.success(`You rated ${title} ${next}/10`, { description: RATING_LABELS[next] + " — saved on this device." });
  };

  const clear = () => {
    setValue(0);
    try {
      window.localStorage.removeItem(`nocturne-rating-${slug}`);
    } catch {
      // ignore
    }
    toast("Rating cleared", { description: title });
  };

  const shown = hover || value;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">Your rating</p>
        <p className="min-w-[118px] text-right text-[12.5px] text-neutral-400" aria-live="polite">
          {shown > 0 ? (
            <>
              <span className="font-semibold text-white tabular-nums">{shown}/10</span>
              <span className="text-neutral-500"> · {RATING_LABELS[shown]}</span>
            </>
          ) : (
            "Tap to rate"
          )}
        </p>
      </div>
      <div className="mt-2.5 flex items-center gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label={`Rate ${title} out of 10`}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => {
          const filled = n <= shown;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={value === n}
              aria-label={`Rate ${n} out of 10 — ${RATING_LABELS[n]}`}
              onMouseEnter={() => setHover(n)}
              onFocus={() => setHover(n)}
              onBlur={() => setHover(0)}
              onClick={() => rate(n)}
              className="rounded-md p-0.5 transition-transform duration-150 hover:scale-125 hover:-translate-y-0.5 active:scale-90 focus-visible:outline-2 focus-visible:outline-white"
            >
              <Star
                size={22}
                strokeWidth={filled ? 0.5 : 1.6}
                className={cn(
                  "transition-all duration-150",
                  filled
                    ? "fill-[#f5c518] text-[#f5c518] drop-shadow-[0_0_7px_rgba(245,197,24,0.5)]"
                    : "text-white/25 hover:text-white/60",
                )}
              />
            </button>
          );
        })}
        {value > 0 ? (
          <button
            type="button"
            onClick={clear}
            aria-label="Clear your rating"
            className="ml-1.5 grid h-7 w-7 place-items-center rounded-[10px] border border-white/15 text-neutral-400 transition hover:border-white/40 hover:text-white"
          >
            <X size={13} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
