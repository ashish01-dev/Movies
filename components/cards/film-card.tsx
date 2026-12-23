"use client";

import Image from "next/image";
import { Check, Play, Plus, Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMyList } from "@/components/auth/my-list-provider";
import { useMediaModal } from "@/components/media/media-modal";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

/**
 * ShuttleTV-style poster card: clicking opens the Media Details modal
 * (like their cards), the black (+) circle saves to My List.
 * Plain CSS transitions only — nothing repaints while scrolling.
 */
export function FilmCard({
  film,
  priority = false,
  progress,
  highlight,
  className,
}: {
  film: Film;
  priority?: boolean;
  progress?: number;
  highlight?: string;
  className?: string;
}) {
  const renderTitle = () => {
    const q = highlight?.trim();
    if (!q) return film.title;
    const idx = film.title.toLowerCase().indexOf(q.toLowerCase());
    if (idx < 0) return film.title;
    return (
      <>
        {film.title.slice(0, idx)}
        <mark className="bg-transparent text-white underline decoration-sky-300 decoration-2 underline-offset-[3px]">
          {film.title.slice(idx, idx + q.length)}
        </mark>
        {film.title.slice(idx + q.length)}
      </>
    );
  };
  const { has, toggle, hydrated } = useMyList();
  const { open } = useMediaModal();
  const [rising, setRising] = useState(false);
  const riseTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(riseTimer.current), []);
  const openDetails = () => {
    // ShuttleTV-style: the clicked tile lifts upward as the sheet rises
    // and the page shell recedes behind it.
    setRising(true);
    window.clearTimeout(riseTimer.current);
    riseTimer.current = window.setTimeout(() => setRising(false), 520);
    open(film.slug);
  };
  const isSeries = film.contentKind === "series";
  const inList = hydrated && has(film.slug);
  const imdb = film.ratings?.imdb;
  const tmdb = film.ratings?.tmdb ?? (film.ratings ? undefined : film.rating);
  const hasScore = imdb !== undefined || (tmdb !== undefined && tmdb > 0);

  const toggleList = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    toggle(film.slug);
    toast(inList ? "Removed from My List" : "Added to My List", { description: film.title });
  };

  return (
    <div className={cn("group relative", rising && "tile-rise", className)}>
      <button
        type="button"
        onClick={openDetails}
        aria-label={`${film.title}, ${film.year}. View details`}
        className="block w-full cursor-pointer text-left"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-[#121114] sm:rounded-lg">
          <Image
            src={film.poster}
            alt={`${film.title} poster`}
            fill
            priority={priority}
            loading={priority ? undefined : "lazy"}
            quality={75}
            sizes="(max-width: 640px) 160px, (max-width: 1024px) 200px, (max-width: 1536px) 220px, 260px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-white/95 text-black opacity-0 shadow-[0_10px_30px_rgba(0,0,0,0.55)] transition duration-300 group-hover:scale-100 group-hover:opacity-100"
          >
            <Play size={17} className="ml-0.5 fill-current" />
          </span>
          {film.badge ? (
            <span className="absolute left-2 top-2 rounded-[10px] bg-[#e50914] px-2 py-0.5 text-[10px] font-bold text-white shadow">
              {film.badge}
            </span>
          ) : null}
          {progress !== undefined ? (
            <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
              <span className="block h-full bg-white" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
            </span>
          ) : null}
        </div>

        <div className="mt-2">
          <p className="truncate font-display text-[13.5px] font-medium leading-[1.25] text-white">{renderTitle()}</p>
          <div className="mt-[3px] flex items-center gap-1.5 text-[11.5px] text-neutral-500">
            {hasScore ? (
              <>
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-neutral-300 tabular-nums">
                  {imdb !== undefined ? (
                    <span className="inline-flex items-center gap-1" title="IMDb rating">
                      <Star size={10} className="fill-[#f5c518] text-[#f5c518]" aria-hidden />
                      {imdb.toFixed(1)}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1" title="TMDB user score">
                      <span className="rounded-[3px] bg-[#01b4e4] px-1 py-px text-[8px] font-black leading-none tracking-wide text-white">TMDB</span>
                      {(tmdb ?? 0).toFixed(1)}
                    </span>
                  )}
                </span>
                <span aria-hidden className="shrink-0">·</span>
              </>
            ) : null}
            <span className="shrink-0 tabular-nums">{film.year}</span>
            <span aria-hidden className="shrink-0">·</span>
            <span className="min-w-0 truncate uppercase tracking-[0.08em]">{isSeries ? "Series" : "Movie"}</span>
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={toggleList}
        aria-pressed={inList}
        aria-label={inList ? `Remove ${film.title} from your list` : `Save ${film.title} to list`}
        title={inList ? "In My List" : "Save to list"}
        className={cn(
          "absolute right-2 top-2 z-10 grid h-8 w-8 place-items-center rounded-[10px] border text-white backdrop-blur-sm transition duration-200 hover:scale-110 active:scale-95",
          inList
            ? "border-white bg-white text-black"
            : "border-white/25 bg-black/65 hover:border-white/60 hover:bg-black/85",
        )}
      >
        {inList ? <Check size={15} strokeWidth={2.5} /> : <Plus size={15} strokeWidth={2.5} />}
      </button>
    </div>
  );
}
