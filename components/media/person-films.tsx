"use client";

import { useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Filter = "all" | "movie" | "series";

export function PersonFilms({ movies, series }: { movies: Film[]; series: Film[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const all = [...movies, ...series].sort(
    (a, b) => (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating),
  );
  const visible = filter === "all" ? all : filter === "movie" ? movies : series;

  const tabs: Array<{ value: Filter; label: string; count: number }> = [
    { value: "all", label: "All credits", count: all.length },
    { value: "movie", label: "Movies", count: movies.length },
    { value: "series", label: "TV Series", count: series.length },
  ];

  return (
    <div>
      <div className="no-scrollbar flex gap-4 overflow-x-auto border-b border-white/[0.08] sm:gap-6" role="tablist" aria-label="Filmography">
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

      {visible.length === 0 ? (
        <p className="py-16 text-center text-[14px] text-neutral-500">No credits here yet.</p>
      ) : (
        <div key={filter} className="search-in mt-6 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:mt-8 sm:grid-cols-3 sm:gap-x-3.5 lg:grid-cols-5 xl:grid-cols-6">
          {visible.map((film) => (
            <FilmCard key={film.slug} film={film} />
          ))}
        </div>
      )}
    </div>
  );
}
