"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ChevronDown, Play, Shuffle, Star } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { useMediaModal } from "@/components/media/media-modal";
import { usePlayer } from "@/components/player/player-overlay";
import { GENRES, genreIdFor } from "@/lib/genres";
import { getRatings } from "@/lib/ratings";
import { PLATFORMS } from "@/lib/providers";
import { useSettings } from "@/lib/settings";
import { useWatchedSlugs } from "@/lib/watched";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Kind = "movie" | "series";
type SortKey = "popular" | "rating" | "newest" | "az";

interface DiscoverData {
  films: Film[];
  page: number;
  totalPages: number;
  totalResults: number;
}

interface Filters {
  genre: string;
  year: string;
  rating: string;
  language: string;
  length: string;
  service: string;
  sort: SortKey;
}

const EMPTY_FILTERS: Filters = {
  genre: "any",
  year: "any",
  rating: "any",
  language: "any",
  length: "any",
  service: "any",
  sort: "popular",
};

const LANGUAGES = [
  ["en", "English"], ["hi", "Hindi"], ["es", "Spanish"], ["ko", "Korean"],
  ["ja", "Japanese"], ["fr", "French"], ["de", "German"], ["zh", "Chinese"],
  ["ta", "Tamil"], ["te", "Telugu"], ["pt", "Portuguese"], ["it", "Italian"],
] as const;

const LENGTHS = [
  ["any", "Any length"], ["short", "Under 90 min"], ["medium", "90–119 min"], ["long", "120+ min"],
] as const;

const SORTS: Array<[SortKey, string]> = [
  ["popular", "Most popular"], ["rating", "Top rated"], ["newest", "Newest"], ["az", "A–Z"],
];

function makeQuery(kind: Kind, filters: Filters, page: number): URLSearchParams {
  const query = new URLSearchParams({ type: kind, page: String(page), sort: filters.sort });
  const definition = GENRES.find((genre) => genre.slug === filters.genre);
  const genreId = definition ? genreIdFor(definition, kind) : undefined;
  if (genreId) query.set("genre", String(genreId));
  if (filters.year !== "any") query.set("year", filters.year);
  if (filters.rating !== "any") query.set("rating", filters.rating);
  if (filters.language !== "any") query.set("language", filters.language);
  if (filters.length !== "any") query.set("length", filters.length);
  if (filters.service !== "any") query.set("service", filters.service);
  return query;
}

export function DiscoverClient({
  initial,
  initialKind = "movie",
}: {
  initial: DiscoverData;
  initialKind?: Kind;
}) {
  const router = useRouter();
  const { open } = useMediaModal();
  const { openPlayer } = usePlayer();
  const settings = useSettings();
  const watched = useWatchedSlugs();
  const [kind, setKind] = useState<Kind>(initialKind);
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const firstEffect = useRef(true);

  const years = useMemo(() => {
    const latest = new Date().getFullYear();
    return Array.from({ length: latest - 1900 + 1 }, (_, index) => String(latest - index));
  }, []);
  const genres = useMemo(
    () => GENRES.filter((genre) => genreIdFor(genre, kind) !== undefined),
    [kind],
  );
  const watchedCls = useCallback(
    (slug: string) => settings.hideWatched && watched.includes(slug) ? "opacity-55 grayscale-[35%]" : undefined,
    [settings.hideWatched, watched],
  );

  useEffect(() => {
    if (firstEffect.current) {
      firstEffect.current = false;
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setData((current) => ({ ...current, page: 1 }));
    fetch(`/api/discover?${makeQuery(kind, filters, 1)}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Discover request failed");
        return response.json() as Promise<{ results: Film[]; page: number; totalPages: number; totalResults: number }>;
      })
      .then((next) => {
        setData({ films: next.results, page: next.page, totalPages: next.totalPages, totalResults: next.totalResults });
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setData({ films: [], page: 1, totalPages: 1, totalResults: 0 });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [kind, filters]);

  const setFilter = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters((current) => ({ ...current, [key]: value }));

  const pickOne = () => {
    if (data.films.length === 0) return;
    const choice = data.films[Math.floor(Math.random() * data.films.length)];
    if (choice) open(choice.slug);
  };

  const loadMore = async () => {
    if (loadingMore || data.page >= data.totalPages) return;
    const nextPage = data.page + 1;
    setLoadingMore(true);
    try {
      const response = await fetch(`/api/discover?${makeQuery(kind, filters, nextPage)}`);
      if (!response.ok) throw new Error("Could not load more titles");
      const next = await response.json() as { results: Film[]; page: number; totalPages: number; totalResults: number };
      setData((current) => ({
        ...current,
        films: [...current.films, ...next.results],
        page: next.page,
        totalPages: next.totalPages,
        totalResults: next.totalResults,
      }));
    } catch {
      // Keep already loaded results visible if the next TMDB page fails.
    } finally {
      setLoadingMore(false);
    }
  };

  const selectClass =
    "h-10 max-w-full appearance-none rounded-full border border-white/[0.09] bg-white/[0.045] pl-4 pr-9 text-[12.5px] font-medium text-white/85 outline-none backdrop-blur-xl transition hover:border-white/20 hover:bg-white/[0.075] focus:border-white/30 sm:h-11 sm:text-[13px]";
  const select = (label: string, value: string, onChange: (next: string) => void, options: ReadonlyArray<readonly [string, string]>) => (
    <label key={label} className="relative min-w-0">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} aria-label={label} className={selectClass}>
        <option value="any">{label}: any</option>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-white/45" />
    </label>
  );

  const spotlight = data.films[0];
  const spotlightRatings = spotlight ? getRatings(spotlight) : undefined;

  return (
    <div className="shell relative isolate">
      <div aria-hidden className="pointer-events-none absolute -inset-x-10 -top-16 -z-10 h-[620px] overflow-hidden">
        <div className="absolute left-[12%] top-0 h-[360px] w-[60%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(245,197,24,0.12),transparent_68%)] blur-3xl" />
        <div className="absolute right-[-8%] top-[120px] h-[320px] w-[45%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(94,103,184,0.12),transparent_70%)] blur-3xl" />
      </div>
      <header className="mb-6 flex flex-col gap-4 sm:mb-7 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-brass/75">The Amovies collection</p>
          <h1 className="mt-1.5 text-[30px] font-semibold tracking-[-0.035em] text-white sm:text-[38px]">
            Discover movies and TV shows
          </h1>
        </div>
        <p className="text-[12px] text-white/40">Trending picks, updated regularly</p>
      </header>

      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2 rounded-[20px] border border-white/[0.07] bg-black/20 p-2 backdrop-blur-xl sm:p-2.5">
          <div role="tablist" aria-label="Movies or TV shows" className="inline-flex rounded-full bg-white/[0.055] p-1">
            {(["movie", "series"] as const).map((value) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={kind === value}
                onClick={() => {
                  setKind(value);
                  setFilter("genre", "any");
                }}
                className={cn(
                  "h-8 rounded-full px-4 text-[12.5px] font-semibold transition duration-200 sm:h-9 sm:px-5 sm:text-[13px]",
                  kind === value ? "bg-white text-[#101113] shadow-sm" : "text-white/60 hover:text-white",
                )}
              >
                {value === "movie" ? "Movies" : "TV shows"}
              </button>
            ))}
          </div>
          {select("Genre", filters.genre, (value) => setFilter("genre", value), genres.map((genre) => [genre.slug, genre.name] as const))}
          {select("Year", filters.year, (value) => setFilter("year", value), years.map((year) => [year, year] as const))}
          {select("Rating", filters.rating, (value) => setFilter("rating", value), [
            ["5", "5+"], ["6", "6+"], ["7", "7+"], ["8", "8+"], ["9", "9+"],
          ])}
          {select("Language", filters.language, (value) => setFilter("language", value), LANGUAGES)}
          {select("Length", filters.length, (value) => setFilter("length", value), LENGTHS)}
          {select("Service", filters.service, (value) => setFilter("service", value), PLATFORMS.map((platform) => [String(platform.id), platform.name] as const))}
          <button
            type="button"
            onClick={pickOne}
            disabled={data.films.length === 0}
            className="inline-flex h-10 items-center gap-2 rounded-full px-3.5 text-[12.5px] font-semibold text-white/75 transition hover:bg-white/[0.06] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 sm:h-11 sm:px-4 sm:text-[13px]"
          >
            <Shuffle size={14} /> Pick one for me
          </button>
          {select("Sort", filters.sort, (value) => setFilter("sort", value as SortKey), SORTS)}
        </div>
        <div aria-live="polite" className="flex min-h-5 items-center justify-end text-[11.5px] text-white/40">
          {loading ? "Updating results…" : null}
        </div>
      </div>

      <section className="mt-6" aria-label="Results" aria-busy={loading || loadingMore}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[16px] font-semibold text-white">Results</h2>
          {data.films.length > 0 ? (
            <p className="text-[11px] text-white/35">Page {data.page} of {data.totalPages}</p>
          ) : null}
        </div>

        {spotlight ? (
          <article className="group relative mb-6 min-h-[250px] overflow-hidden rounded-[20px] bg-[#111315] ring-1 ring-white/[0.09] sm:min-h-[310px]">
            {spotlight.backdrop ? (
              <Image
                src={spotlight.backdrop}
                alt=""
                fill
                priority
                sizes="(max-width: 768px) 100vw, 1440px"
                className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.015]"
              />
            ) : (
              <Image src={spotlight.poster} alt="" fill priority sizes="100vw" className="object-cover object-[center_30%]" />
            )}
            <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/65 to-black/15 sm:from-black/90 sm:via-black/55 sm:to-transparent" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
            <div className="relative flex min-h-[250px] items-end p-5 sm:min-h-[310px] sm:p-8">
              <div className="max-w-[620px]">
                <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-brass/90">Trending now</p>
                <h3 className="text-balance text-[25px] font-semibold leading-tight tracking-[-0.025em] text-white sm:text-[34px]">
                  {spotlight.title}
                </h3>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] font-medium text-white/75">
                  {spotlightRatings?.tmdb != null ? <span className="inline-flex items-center gap-1"><Star size={12} className="fill-brass text-brass" />{spotlightRatings.tmdb.toFixed(1)}</span> : null}
                  <span>{spotlight.year}</span>
                  <span>{spotlight.contentKind === "series" ? "TV show" : "Movie"}</span>
                  {spotlight.genres.slice(0, 2).map((genre) => <span key={genre}>{genre}</span>)}
                </p>
                {spotlight.synopsis ? (
                  <p className="mt-2 line-clamp-2 max-w-[580px] text-[12.5px] leading-relaxed text-white/70 sm:text-[13.5px]">
                    {spotlight.synopsis}
                  </p>
                ) : null}
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openPlayer(spotlight)}
                    className="inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-[12px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98]"
                  >
                    <Play size={14} className="fill-current" /> Play
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push(`/film/${spotlight.slug}`)}
                    className="inline-flex h-9 items-center rounded-full bg-white/10 px-4 text-[12px] font-semibold text-white backdrop-blur-md transition hover:bg-white/[0.17] active:scale-[0.98]"
                  >
                    More info
                  </button>
                </div>
              </div>
            </div>
          </article>
        ) : null}

        {data.films.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
            <p className="text-[14px] font-medium text-white/70">No titles match these filters.</p>
            <p className="mt-1 text-[12px] text-white/40">Try changing one or more filters.</p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-3.5 gap-y-7 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {data.films.slice(1).map((film) => (
                <FilmCard key={film.slug} film={film} className={watchedCls(film.slug)} />
              ))}
            </div>
            {data.page < data.totalPages ? (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  onClick={() => void loadMore()}
                  disabled={loadingMore}
                  className="inline-flex h-10 items-center rounded-full border border-white/[0.12] bg-white/[0.04] px-5 text-[12px] font-semibold text-white/75 transition hover:border-white/25 hover:bg-white/[0.08] hover:text-white disabled:opacity-50"
                >
                  {loadingMore ? "Loading…" : "Load more"}
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
