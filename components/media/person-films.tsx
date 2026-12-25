"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronDown, SlidersHorizontal } from "lucide-react";
import { FilmCard } from "@/components/cards/film-card";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Filter = "all" | "movie" | "series";
type Sort = "rating" | "newest" | "title";

export function PersonFilms({ movies, series }: { movies: Film[]; series: Film[] }) {
  const PAGE_SIZE = 24;
  const [filter, setFilter] = useState<Filter>("all");
  const [genre, setGenre] = useState("All genres");
  const [sort, setSort] = useState<Sort>("rating");
  const [menuOpen, setMenuOpen] = useState(false);
  const [shownCount, setShownCount] = useState(PAGE_SIZE);
  useEffect(() => setShownCount(PAGE_SIZE), [filter, genre, sort, movies, series]);
  const all = [...movies, ...series].sort(
    (a, b) => (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating),
  );
  const genres = useMemo(
    () => [...new Set([...movies, ...series].flatMap((film) => film.genres))].sort((a, b) => a.localeCompare(b)),
    [movies, series],
  );
  const visible = (filter === "all" ? all : filter === "movie" ? movies : series)
    .filter((film) => genre === "All genres" || film.genres.includes(genre))
    .sort((a, b) =>
      sort === "newest"
        ? b.year - a.year || a.title.localeCompare(b.title)
        : sort === "title"
          ? a.title.localeCompare(b.title)
          : (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating),
    );

  const tabs: Array<{ value: Filter; label: string; count: number }> = [
    { value: "all", label: "All credits", count: all.length },
    { value: "movie", label: "Movies", count: movies.length },
    { value: "series", label: "TV Series", count: series.length },
  ];

  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.08]">
        <div className="no-scrollbar flex min-w-0 gap-4 overflow-x-auto sm:gap-6" role="tablist" aria-label="Filmography">
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={filter === t.value}
              onClick={() => setFilter(t.value)}
              className={cn(
                "-mb-px shrink-0 border-b-2 pb-3 text-[13.5px] font-medium transition duration-200 sm:text-[14.5px]",
                filter === t.value ? "border-white text-white" : "border-transparent text-neutral-400 hover:text-white",
              )}
            >
              {t.label}
              <span className="ml-1.5 text-[11px] text-neutral-500 tabular-nums">{t.count}</span>
            </button>
          ))}
        </div>
        <div className="relative shrink-0 pb-2">
          <button
            type="button"
            aria-label="Filter filmography"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 bg-white/[0.045] px-3 text-[12px] font-medium text-white/80 transition hover:border-white/30 hover:bg-white/[0.08] hover:text-white"
          >
            <SlidersHorizontal size={14} />
            <span className="hidden sm:inline">Filter</span>
            <ChevronDown size={13} className={cn("transition-transform", menuOpen && "rotate-180")} />
          </button>
          {menuOpen ? (
            <>
              <button
                type="button"
                aria-label="Close filmography filters"
                className="fixed inset-0 z-30 cursor-default"
                onClick={() => setMenuOpen(false)}
              />
              <div
                role="menu"
                aria-label="Filmography filters"
                className="absolute right-0 top-full z-40 mt-2 max-h-[min(70dvh,440px)] w-[230px] overflow-y-auto rounded-2xl border border-white/12 bg-[#101012] p-2 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
              >
                <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">Genre</p>
                {["All genres", ...genres].map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="menuitemradio"
                    aria-checked={genre === item}
                    onClick={() => setGenre(item)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-[12.5px] text-white/80 transition hover:bg-white/[0.07] hover:text-white"
                  >
                    {item}
                    {genre === item ? <Check size={14} /> : null}
                  </button>
                ))}
                <div className="my-1 border-t border-white/[0.08]" />
                <p className="px-2 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40">Sort by</p>
                {([{ value: "rating", label: "Top rated" }, { value: "newest", label: "Newest" }, { value: "title", label: "A–Z" }] as const).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sort === item.value}
                    onClick={() => setSort(item.value)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-[12.5px] text-white/80 transition hover:bg-white/[0.07] hover:text-white"
                  >
                    {item.label}
                    {sort === item.value ? <Check size={14} /> : null}
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-16 text-center text-[14px] text-neutral-500">No credits here yet.</p>
      ) : (
        <div key={filter} className="search-in mt-6 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:mt-8 sm:grid-cols-3 sm:gap-x-3.5 lg:grid-cols-5 xl:grid-cols-6">
          {visible.slice(0, shownCount).map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </div>
      )}
      {visible.length > shownCount ? (
        <div className="mt-8 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => setShownCount((count) => Math.min(count + PAGE_SIZE, visible.length))}
            className="h-10 rounded-full border border-white/15 bg-white/[0.045] px-5 text-[13px] font-medium text-white/85 transition hover:border-white/30 hover:bg-white/[0.09]"
          >
            Show more credits
          </button>
          <span className="text-[11px] text-white/45">Showing {Math.min(shownCount, visible.length)} of {visible.length}</span>
        </div>
      ) : null}
    </div>
  );
}
