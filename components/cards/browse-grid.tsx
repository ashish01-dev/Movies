"use client";

import { useSearchParams } from "next/navigation";
import { Bookmark, ChevronDown, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { useMyList } from "@/components/auth/my-list-provider";
import { getRatings, rankScore } from "@/lib/ratings";
import { useSettings } from "@/lib/settings";
import { useWatchedSlugs } from "@/lib/watched";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Tab = "all" | "movies" | "series" | "list";
type Sort = "rating" | "year" | "title" | "runtime";

const TABS: Array<{ value: Tab; label: string }> = [
  { value: "all", label: "All" },
  { value: "movies", label: "Movies" },
  { value: "series", label: "Series" },
  { value: "list", label: "My List" },
];

/**
 * Catalog browser, Shuttle-style: plain pill tabs, native-feeling controls,
 * instant filtering. No layout animations — filters apply in the same frame.
 */
export function BrowseGrid({ films }: { films: Film[] }) {
  const params = useSearchParams();
  const { ids, hydrated } = useMyList();
  const settings = useSettings();
  const watched = useWatchedSlugs();

  const initialTab: Tab =
    params.get("tab") === "list" ? "list" : params.get("type") === "series" ? "series" : "all";
  const [tab, setTab] = useState<Tab>(initialTab);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [genre, setGenre] = useState<string>(params.get("genre") ?? "all");
  const [sort, setSort] = useState<Sort>("rating");
  const [minImdb, setMinImdb] = useState(0);
  const [only4k, setOnly4k] = useState(false);

  const genres = useMemo(
    () => [...new Set(films.flatMap((film) => film.genres))].sort((a, b) => a.localeCompare(b)),
    [films],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = films.filter((film) => {
      if (tab === "movies" && film.contentKind === "series") return false;
      if (tab === "series" && film.contentKind !== "series") return false;
      if (tab === "list" && !ids.includes(film.slug)) return false;
      if (genre !== "all" && !film.genres.includes(genre)) return false;
      if (only4k && !film.quality?.includes("4K")) return false;
      if (minImdb > 0 && (getRatings(film).imdb ?? 0) < minImdb) return false;
      if (q) {
        const haystack = [film.title, film.director, ...film.cast, ...film.genres, String(film.year)]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      switch (sort) {
        case "year":
          return b.year - a.year;
        case "title":
          return a.title.localeCompare(b.title);
        case "runtime":
          return b.runtime - a.runtime;
        default:
          return rankScore(b) - rankScore(a);
      }
    });
  }, [films, tab, genre, query, sort, minImdb, only4k, ids]);

  const reset = () => {
    setTab("all");
    setQuery("");
    setGenre("all");
    setSort("rating");
    setMinImdb(0);
    setOnly4k(false);
  };

  const pill = (active: boolean) =>
    cn(
      "rounded-[10px] border px-4 py-2 text-[14px] font-medium transition duration-200",
      active
        ? "border-white bg-white text-black"
        : "border-white/10 bg-white/[0.04] text-white/70 hover:border-white/25 hover:text-white",
    );

  const selectClass =
    "h-11 w-full appearance-none rounded-[10px] border border-white/10 bg-white/[0.05] pl-4 pr-9 text-[14px] font-medium text-white outline-none transition hover:border-white/25 focus:border-white/40 [&>option]:bg-neutral-900";

  return (
    <div>
      <div className="mt-8 flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.value}
            type="button"
            onClick={() => setTab(t.value)}
            aria-pressed={tab === t.value}
            className={pill(tab === t.value)}
          >
            {t.label}
            {t.value === "list" && hydrated && ids.length > 0 ? (
              <span className="ml-1.5 tabular-nums opacity-60">({ids.length})</span>
            ) : null}
          </button>
        ))}
        <span className="ml-auto text-[12px] font-medium text-neutral-500">
          {filtered.length} of {films.length} titles
        </span>
      </div>

      <div className="mt-5 flex flex-wrap items-end gap-3">
        <label className="relative min-w-[220px] flex-1 sm:max-w-sm">
          <span className="sr-only">Search the catalog</span>
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, people, genres…"
            className="h-11 w-full rounded-[10px] border border-white/10 bg-white/[0.05] pl-11 pr-4 text-[14px] text-white placeholder:text-neutral-500 outline-none transition hover:border-white/25 focus:border-white/40"
          />
        </label>

        <label className="relative w-[180px]">
          <span className="sr-only">Genre</span>
          <select value={genre} onChange={(e) => setGenre(e.target.value)} className={selectClass} aria-label="Genre">
            <option value="all">All genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
        </label>

        <label className="relative w-[170px]">
          <span className="sr-only">Sort by</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className={selectClass} aria-label="Sort by">
            <option value="rating">Top rated</option>
            <option value="year">Newest first</option>
            <option value="title">A – Z</option>
            <option value="runtime">Longest runtime</option>
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
        </label>

        <label className="flex items-center gap-3 pb-0.5">
          <span className="text-[13px] font-medium text-neutral-400">
            IMDb <span className="font-semibold text-white tabular-nums">{minImdb.toFixed(1)}+</span>
          </span>
          <input
            type="range"
            min={0}
            max={10}
            step={0.5}
            value={minImdb}
            onChange={(e) => setMinImdb(Number(e.target.value))}
            className="scrubber w-32"
            style={{ "--fill": `${minImdb * 10}%` } as React.CSSProperties}
            aria-label="Minimum IMDb rating"
          />
        </label>

        <label className="flex cursor-pointer items-center gap-2 pb-2 text-[13px] font-medium text-neutral-300">
          <input
            type="checkbox"
            checked={only4k}
            onChange={(e) => setOnly4k(e.target.checked)}
            className="h-4 w-4 rounded accent-white"
          />
          4K only
        </label>

        {genre !== "all" || query || minImdb > 0 || only4k || tab !== "all" ? (
          <button
            type="button"
            onClick={reset}
            className="pb-2 text-[13px] font-medium text-white/60 underline-offset-4 transition hover:text-white hover:underline"
          >
            Clear all
          </button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="mt-10 flex flex-col items-center rounded-2xl border border-dashed border-white/10 px-6 py-20 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-[10px] border border-white/10 bg-white/[0.03]">
            <Bookmark size={18} className="text-neutral-300" />
          </span>
          <h2 className="section-title mt-5 text-2xl font-semibold text-white">
            {tab === "list" ? "Your list is empty" : "Nothing matches those filters"}
          </h2>
          <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-neutral-400">
            {tab === "list"
              ? "Tap the + on any poster to keep it here. Your list lives in this browser."
              : "Try a different genre, lower the IMDb floor, or clear the search."}
          </p>
          {tab === "list" ? (
            <Link
              href="/films"
              className="mt-6 inline-flex h-10 items-center rounded-[10px] bg-white px-5 text-[13px] font-semibold text-black transition hover:bg-white/85"
            >
              Browse all titles
            </Link>
          ) : (
            <button
              type="button"
              onClick={reset}
              className="mt-6 inline-flex h-10 items-center rounded-[10px] bg-white px-5 text-[13px] font-semibold text-black transition hover:bg-white/85"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
          {filtered.map((film) => (
            <FilmCard
              key={film.slug}
              film={film}
              className={settings.hideWatched && watched.includes(film.slug) ? "opacity-55 grayscale-[35%]" : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
}
