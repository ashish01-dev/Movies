"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Check, Plus, Star } from "lucide-react";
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
  brandTitle = false,
}: {
  film: Film;
  priority?: boolean;
  progress?: number;
  highlight?: string;
  className?: string;
  /** Show the title's official brand logo artwork instead of text (homepage). */
  brandTitle?: boolean;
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
  // Brand-title rescue: if the server didn't attach logo artwork (e.g. a
  // cold Worker isolate dropped some parallel fetches), fetch this title's
  // logo on demand so homepage cards still show real brand lettering.
  const [rescuedLogo, setRescuedLogo] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!brandTitle || film.logo || rescuedLogo || !film.slug.startsWith("tmdb-")) return;
    let alive = true;
    fetch(`/api/title/${film.slug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { logo?: string } | null) => {
        if (alive && json?.logo) setRescuedLogo(json.logo);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [brandTitle, film.logo, film.slug, rescuedLogo]);
  const brandLogo = film.logo ?? rescuedLogo;
  const isSeries = film.contentKind === "series";
  const inList = hydrated && has(film.slug);
  const imdb = film.ratings?.imdb ?? film.rating;

  const toggleList = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    toggle(film.slug);
    toast(inList ? "Removed from My List" : "Added to My List", { description: film.title });
  };

  return (
    <div className={cn("group relative", className)}>
      <button
        type="button"
        onClick={() => open(film.slug)}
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
            sizes="(max-width: 640px) 132px, (max-width: 1024px) 164px, (max-width: 1536px) 190px, 240px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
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
          {brandTitle && brandLogo && !highlight ? (
            <div className="relative h-[22px] w-full" aria-hidden>
              <Image
                src={brandLogo}
                alt=""
                fill
                loading="lazy"
                quality={75}
                sizes="(max-width: 640px) 132px, (max-width: 1024px) 164px, 200px"
                className="object-contain object-left"
              />
            </div>
          ) : (
            <p className="truncate font-display text-[13.5px] font-medium leading-[1.25] text-white">{renderTitle()}</p>
          )}
          <div className="mt-[3px] flex items-center gap-1.5 text-[11.5px] text-neutral-500">
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-neutral-300 tabular-nums">
              <Star size={10} className="fill-[#f5c518] text-[#f5c518]" />
              {imdb.toFixed(1)}
            </span>
            <span aria-hidden className="shrink-0">·</span>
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
