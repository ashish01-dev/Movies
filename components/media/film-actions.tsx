"use client";

import dynamic from "next/dynamic";
import { Clapperboard, Download, Play, Star, X } from "lucide-react";
import { useEffect, useState } from "react";
import { MyListButton } from "@/components/media/my-list-button";
import { usePlayer } from "@/components/player/player-overlay";
import { ShareButton } from "@/components/media/share-button";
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
  const { openPlayer } = usePlayer();
  const isSeries = film.contentKind === "series";
  const tmdbMovieId = /^tmdb-movie-(\d+)$/.exec(film.slug)?.[1];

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
          className="group grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-md transition duration-200 hover:border-white/60 hover:bg-black/55 active:scale-95 sm:h-12 sm:w-12"
        >
          <Clapperboard size={17} className="transition-transform duration-200 group-active:scale-75" />
        </button>

        {tmdbMovieId ? (
          <a
            href={`https://streamrip.fun/movie/${tmdbMovieId}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open download options for ${film.title} on Streamrip`}
            title="Download"
            className="group grid h-11 w-11 place-items-center rounded-full border border-white/30 bg-black/35 text-white backdrop-blur-md transition duration-200 hover:border-white/60 hover:bg-black/55 active:scale-95 sm:h-12 sm:w-12"
          >
            <Download size={17} className="transition-transform duration-200 group-active:scale-75" />
          </a>
        ) : null}

        <MyListButton slug={film.slug} title={film.title} iconOnly />
        <ShareButton title={film.title} />
      </div>

      {trailerOpen ? <TrailerDialog film={film} onClose={() => setTrailerOpen(false)} /> : null}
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
