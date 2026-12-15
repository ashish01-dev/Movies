"use client";

import { ChevronDown, Loader2 } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { genreIdFor, type GenreDef } from "@/lib/genres";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";
import type { GenreSort } from "@/lib/server/tmdb";

type Kind = "movie" | "series";

const SORTS: Array<{ value: GenreSort; label: string }> = [
  { value: "rating", label: "Top rated" },
  { value: "latest", label: "Latest" },
  { value: "popular", label: "Most popular" },
  { value: "az", label: "A – Z" },
];

const RATING_OPTS = [
  { value: "0", label: "Any rating" },
  { value: "7", label: "Rating 7+" },
  { value: "8", label: "Rating 8+" },
  { value: "8.5", label: "Rating 8.5+" },
  { value: "9", label: "Rating 9+" },
];

export function GenreClient({
  genre,
  initialFilms,
  initialTotalPages,
  initialTotalResults,
  initialType,
}: {
  genre: GenreDef;
  initialFilms: Film[];
  initialTotalPages: number;
  initialTotalResults: number;
  initialType: Kind;
}) {
  const [type, setType] = useState<Kind>(initialType);
  const [sort, setSort] = useState<GenreSort>("rating");
  const [minRating, setMinRating] = useState("0");
  const [films, setFilms] = useState<Film[]>(initialFilms);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [totalResults, setTotalResults] = useState(initialTotalResults);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const firstRun = useRef(true);

  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const genreId = genreIdFor(genre, type);
    if (!genreId) {
      startTransition(() => {
        setFilms([]);
        setTotalPages(0);
        setTotalResults(0);
        setPage(1);
      });
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    fetch(
      `/api/discover?genreId=${genreId}&type=${type}&sort=${sort}&min=${minRating}&page=1`,
      { signal: controller.signal },
    )
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((data) => {
        startTransition(() => {
          setFilms(data.results ?? []);
          setPage(data.page ?? 1);
          setTotalPages(data.totalPages ?? 0);
          setTotalResults(data.totalResults ?? 0);
        });
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") setError("Couldn't load titles right now. Try again in a moment.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [genre, type, sort, minRating]);

  const loadMore = () => {
    const genreId = genreIdFor(genre, type);
    if (!genreId || loading || page >= totalPages) return;
    setLoading(true);
    fetch(`/api/discover?genreId=${genreId}&type=${type}&sort=${sort}&min=${minRating}&page=${page + 1}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((data) => {
        startTransition(() =>
          setFilms((prev) => {
            const seen = new Set(prev.map((f) => f.slug));
            return [...prev, ...(data.results ?? []).filter((f: Film) => !seen.has(f.slug))];
          }),
        );
        setPage(data.page ?? page + 1);
        setTotalPages(data.totalPages ?? totalPages);
      })
      .catch(() => setError("Couldn't load more titles. Try again in a moment."))
      .finally(() => setLoading(false));
  };

  const tabCls = (active: boolean) =>
    cn(
      "rounded-[10px] px-5 py-2.5 text-[14px] font-medium transition duration-200",
      active ? "bg-white text-black" : "text-neutral-400 hover:text-white",
    );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex rounded-[10px] border border-white/10 bg-white/[0.04] p-1" role="tablist" aria-label="Media type">
          {(
            [
              { value: "movie" as Kind, label: "Movies" },
              { value: "series" as Kind, label: "Series" },
            ]
          ).map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={type === t.value}
              onClick={() => setType(t.value)}
              className={tabCls(type === t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <p className="text-[13px] text-neutral-500" aria-live="polite">
          {loading && films.length === 0 ? "Loading…" : `${totalResults.toLocaleString()} ${type === "movie" ? "movies" : "series"}`}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {SORTS.map((s) => (
          <button
            key={s.value}
            type="button"
            onClick={() => setSort(s.value)}
            aria-pressed={sort === s.value}
            className={cn(
              "rounded-[10px] border px-4 py-2 text-[13.5px] font-medium transition duration-200",
              sort === s.value
                ? "border-white bg-white text-black"
                : "border-white/10 bg-white/[0.04] text-neutral-300 hover:border-white/25 hover:text-white",
            )}
          >
            {s.label}
          </button>
        ))}
        <label className="relative ml-auto">
          <span className="sr-only">Minimum rating</span>
          <select
            value={minRating}
            onChange={(e) => setMinRating(e.target.value)}
            className="h-10 appearance-none rounded-[10px] border border-white/10 bg-white/[0.05] pl-4 pr-9 text-[13.5px] font-medium text-white outline-none transition hover:border-white/25 focus:border-white/40 [&>option]:bg-neutral-900"
            aria-label="Minimum rating"
          >
            {RATING_OPTS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
          <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        </label>
      </div>

      {error ? (
        <p className="mt-4 text-[13px] text-red-400" role="alert">
          {error}{" "}
          <button type="button" onClick={() => { setSort((s) => s); setType((t) => t); }} className="font-semibold text-white underline underline-offset-4">
            Retry
          </button>
        </p>
      ) : null}

      {loading && films.length === 0 ? (
        <div className="mt-8 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6" aria-hidden>
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i}>
              <div className="aspect-[2/3] animate-pulse rounded-md bg-white/[0.045] sm:rounded-lg" />
              <div className="mt-2.5 h-3.5 w-3/4 animate-pulse rounded bg-white/[0.05]" />
              <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
            </div>
          ))}
        </div>
      ) : films.length === 0 ? (
        <p className="mt-14 text-center text-[14px] text-neutral-500">
          No {type === "movie" ? "movies" : "series"} in this genre match those filters yet.
        </p>
      ) : (
        <div className={cn("transition-opacity duration-300", loading && "opacity-50")}>
          <div className="search-in mt-8 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
            {films.map((film) => (
              <FilmCard key={film.slug} film={film} />
            ))}
          </div>
          {page < totalPages ? (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={loadMore}
                disabled={loading}
                className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-white/15 bg-white/[0.04] px-6 text-[13.5px] font-semibold text-white transition hover:border-white/35 hover:bg-white/[0.08] disabled:opacity-50"
              >
                {loading ? <Loader2 size={15} className="animate-spin" /> : null}
                Load more
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
