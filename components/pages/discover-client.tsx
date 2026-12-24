"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ChevronDown, Globe2, Library, Search, Shuffle } from "lucide-react";
import { useMemo, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { ForYouBox } from "@/components/pages/for-you-box";
import { useMediaModal } from "@/components/media/media-modal";
import { getRatings, rankScore } from "@/lib/ratings";
import { useSettings } from "@/lib/settings";
import { useWatchedSlugs } from "@/lib/watched";
import { genreSlug } from "@/lib/genres";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Tab = "movie" | "series" | "collections";
type SortKey = "popular" | "rating" | "newest" | "az";

const SORT_LABELS: Record<SortKey, string> = {
  popular: "Most popular",
  rating: "Top rated",
  newest: "Newest",
  az: "A – Z",
};

const LENGTHS = [
  { value: "any", label: "Any length" },
  { value: "short", label: "Under 2 hours" },
  { value: "medium", label: "2–3 hours" },
  { value: "long", label: "3+ hours" },
] as const;

interface CollectionInfo {
  name: string;
  members: Film[];
  kindLabel: string;
}

function buildCollections(films: Film[]): CollectionInfo[] {
  const map = new Map<string, Film[]>();
  for (const film of films) {
    if (!film.collection) continue;
    const list = map.get(film.collection) ?? [];
    list.push(film);
    map.set(film.collection, list);
  }
  return [...map.entries()]
    .filter(([, members]) => members.length >= 2)
    .map(([name, members]) => ({
      name: `${name} Collection`,
      members,
      kindLabel: members.some((m) => m.contentKind === "series") && members.every((m) => m.contentKind === "series") ? "series" : "movies",
    }))
    .sort((a, b) => b.members.length - a.members.length);
}

export function DiscoverClient({ films }: { films: Film[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const { open } = useMediaModal();
  const settings = useSettings();
  const watched = useWatchedSlugs();
  const watchedCls = (slug: string) =>
    settings.hideWatched && watched.includes(slug) ? "opacity-55 grayscale-[35%]" : undefined;

  const [tab, setTab] = useState<Tab>(params.get("type") === "series" ? "series" : "movie");
  const [genre, setGenre] = useState(params.get("genre") ?? "all");
  const [provider, setProvider] = useState("all");
  const [sort, setSort] = useState<SortKey>("popular");
  const [fromYear, setFromYear] = useState("any");
  const [toYear, setToYear] = useState("any");
  const [country, setCountry] = useState("all");
  const [minRating, setMinRating] = useState("any");
  const [length, setLength] = useState<(typeof LENGTHS)[number]["value"]>("any");
  const [showAllGenres, setShowAllGenres] = useState(false);
  const [collectionQuery, setCollectionQuery] = useState("");
  const [activeCollection, setActiveCollection] = useState<string | null>(params.get("collection"));

  const genres = useMemo(
    () => [...new Set(films.flatMap((f) => f.genres))].sort(),
    [films],
  );
  const providers = useMemo(
    () => [...new Set(films.map((f) => f.studio))].sort(),
    [films],
  );
  const countries = useMemo(
    () => [...new Set(films.map((f) => f.country ?? "United States"))].sort(),
    [films],
  );
  const years = useMemo(() => {
    const min = Math.min(...films.map((f) => f.year));
    const max = Math.max(...films.map((f) => f.year));
    const list: number[] = [];
    for (let y = max; y >= min; y--) list.push(y);
    return list;
  }, [films]);

  const collections = useMemo(() => buildCollections(films), [films]);
  const filteredCollections = collections.filter((c) =>
    c.name.toLowerCase().includes(collectionQuery.trim().toLowerCase()),
  );

  const results = useMemo(() => {
    const pool = films.filter((f) => (f.contentKind === "series") === (tab === "series"));
    const list = pool.filter((f) => {
      if (genre !== "all" && !f.genres.includes(genre)) return false;
      if (provider !== "all" && f.studio !== provider) return false;
      if (country !== "all" && (f.country ?? "United States") !== country) return false;
      if (fromYear !== "any" && f.year < Number(fromYear)) return false;
      if (toYear !== "any" && f.year > Number(toYear)) return false;
      if (minRating !== "any" && (getRatings(f).imdb ?? 0) < Number(minRating)) return false;
      if (length === "short" && f.runtime >= 120) return false;
      if (length === "medium" && (f.runtime < 120 || f.runtime >= 180)) return false;
      if (length === "long" && f.runtime < 180) return false;
      return true;
    });
    return [...list].sort((a, b) => {
      switch (sort) {
        case "rating":
          return rankScore(b) - rankScore(a);
        case "newest":
          return b.year - a.year;
        case "az":
          return a.title.localeCompare(b.title);
        default:
          return (getRatings(b).tmdb ?? 0) - (getRatings(a).tmdb ?? 0);
      }
    });
  }, [films, tab, genre, provider, country, fromYear, toYear, minRating, length, sort]);

  const surprise = () => {
    const pool = tab === "collections" ? films : films.filter((f) => (f.contentKind === "series") === (tab === "series"));
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) open(pick.slug);
  };

  const selectCls =
    "h-11 w-full appearance-none rounded-xl border border-white/10 bg-[#101416] pl-3.5 pr-9 text-[14px] font-medium text-white outline-none transition hover:border-white/25 focus:border-white/40 sm:w-auto";

  const selectWrap = (label: string, value: string, onChange: (v: string) => void, children: React.ReactNode) => (
    <label key={label} className="relative w-[calc(50%-6px)] sm:w-auto">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={selectCls} aria-label={label}>
        {children}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
    </label>
  );

  const tileGenres = genres.filter((g) => g !== "Action" && g !== "Adventure" && g !== "Action & Adventure");
  const genreTiles = tileGenres.slice(0, showAllGenres ? tileGenres.length : 6);

  const activeColl = collections.find((c) => c.name === activeCollection);

  return (
    <div className="shell">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[34px] font-extrabold tracking-tight text-white sm:text-[44px]">Discover</h1>
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="no-scrollbar flex max-w-full overflow-x-auto rounded-[10px] border border-white/10 bg-white/[0.04] p-1" role="tablist" aria-label="Discover type">
            {(
              [
                { value: "movie", label: "Movies" },
                { value: "series", label: "Series" },
                { value: "collections", label: "Collections" },
              ] as Array<{ value: Tab; label: string }>
            ).map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => {
                  setTab(t.value);
                  setActiveCollection(null);
                }}
                className={cn(
                  "shrink-0 rounded-[10px] px-3.5 py-2 text-[13.5px] font-medium transition duration-200 sm:px-4 sm:text-[14px]",
                  tab === t.value ? "bg-white/[0.16] text-white" : "text-white/70 hover:text-white",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={surprise}
            className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-white/15 bg-white/[0.04] px-4 text-[13.5px] font-semibold text-white transition hover:border-white/35 hover:bg-white/[0.08] active:scale-[0.98] sm:text-[14px]"
          >
            <Shuffle size={16} /> Surprise me
          </button>
        </div>
      </div>

      {tab === "collections" ? (
        activeColl ? (
          <div className="fade-up mt-8">
            <button
              type="button"
              onClick={() => setActiveCollection(null)}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-400 transition hover:text-white"
            >
              <ArrowLeft size={14} /> All collections
            </button>
            <h2 className="mt-4 text-[24px] font-semibold text-white">{activeColl.name}</h2>
            <p className="mt-1 text-[13px] text-neutral-500">
              {activeColl.members.length} {activeColl.kindLabel}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {activeColl.members.map((film) => (
                <FilmCard key={film.slug} film={film} className={watchedCls(film.slug)} />
              ))}
            </div>
          </div>
        ) : (
          <div className="fade-up mt-8">
            <label className="relative block max-w-xl">
              <span className="sr-only">Search collections</span>
              <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
              <input
                value={collectionQuery}
                onChange={(e) => setCollectionQuery(e.target.value)}
                placeholder="Search collections…(e.g. Marvel, Star Wars, Harry Potter)"
                className="h-12 w-full rounded-[10px] border border-white/10 bg-white/[0.04] pl-11 pr-4 text-[14px] text-white placeholder:text-neutral-500 outline-none transition focus:border-white/35"
              />
            </label>
            <p className="mt-7 flex items-center gap-2 text-[15px] font-medium text-neutral-300">
              <Library size={16} className="text-neutral-500" /> All collections
            </p>
            {filteredCollections.length === 0 ? (
              <p className="mt-10 text-center text-[14px] text-neutral-500">No collections match “{collectionQuery}”.</p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCollections.map((coll) => (
                  <button
                    key={coll.name}
                    type="button"
                    onClick={() => setActiveCollection(coll.name)}
                    className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] text-left transition duration-200 hover:border-white/[0.18]"
                  >
                    <div className="relative flex h-[170px] items-center justify-center overflow-hidden bg-[radial-gradient(70%_100%_at_50%_0%,rgba(255,255,255,0.07),transparent_70%)]">
                      {coll.members.slice(0, 4).map((member, i) => {
                        const offsets = ["-rotate-6 -ml-0 z-10", "rotate-0 z-20 -ml-7", "rotate-3 z-10 -ml-7", "rotate-6 z-0 -ml-7 hidden sm:block"];
                        return (
                          <div
                            key={member.slug}
                            className={cn(
                              "relative aspect-[2/3] w-[96px] shrink-0 overflow-hidden rounded-lg shadow-[0_18px_40px_rgba(0,0,0,0.6)] ring-1 ring-white/15 transition duration-300 group-hover:scale-[1.03]",
                              offsets[i] ?? "",
                            )}
                          >
                            <Image src={member.poster} alt="" fill sizes="96px" className="object-cover" />
                          </div>
                        );
                      })}
                    </div>
                    <div className="p-4">
                      <p className="truncate text-[15px] font-semibold text-white">{coll.name}</p>
                      <p className="mt-0.5 text-[13px] text-neutral-500">
                        {coll.members.length} {coll.kindLabel}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )) : (
          <>
            <div className="fade-up mt-7 flex flex-wrap gap-2.5">
              {selectWrap("Genre", genre, setGenre, (
                <>
                  <option value="all">All genres</option>
                  {genres.map((g) => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </>
              ))}
              {selectWrap("Provider", provider, setProvider, (
                <>
                  <option value="all">All providers</option>
                  {providers.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </>
              ))}
              {selectWrap("Sort", sort, (v) => setSort(v as SortKey), (
                <>
                  {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                    <option key={k} value={k}>{SORT_LABELS[k]}</option>
                  ))}
                </>
              ))}
              {selectWrap("From year", fromYear, setFromYear, (
                <>
                  <option value="any">From year</option>
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </>
              ))}
              {selectWrap("To year", toYear, setToYear, (
                <>
                  <option value="any">To year</option>
                  {[...years].reverse().map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </>
              ))}
              <label className="relative w-[calc(50%-6px)] sm:w-auto">
                <span className="sr-only">Country</span>
                <Globe2 size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <select value={country} onChange={(e) => setCountry(e.target.value)} className={cn(selectCls, "pl-9")} aria-label="Country">
                  <option value="all">All countries</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              </label>
              {selectWrap("Rating", minRating, setMinRating, (
                <>
                  <option value="any">Any rating</option>
                  <option value="7">IMDb 7+</option>
                  <option value="8">IMDb 8+</option>
                  <option value="8.5">IMDb 8.5+</option>
                  <option value="9">IMDb 9+</option>
                </>
              ))}
              {selectWrap("Length", length, (v) => setLength(v as (typeof LENGTHS)[number]["value"]), (
                <>
                  {LENGTHS.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </>
              ))}
            </div>

            <ForYouBox className="mt-8" />

            <section className="mt-10" aria-label="Browse by genre">
              <h2 className="text-[20px] font-semibold text-white">Browse by genre</h2>
              <div className="mt-4 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {genreTiles.map((g) => {
                  const members = films.filter((f) => f.genres.includes(g) && (f.contentKind === "series") === (tab === "series"));
                  const hero = members[0];
                  const side = members.slice(1, 3);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => router.push(`/genre/${genreSlug(g)}`)}
                      aria-pressed={genre === g}
                      className={cn(
                        "group relative flex h-[148px] overflow-hidden rounded-2xl text-left ring-1 transition duration-200",
                        genre === g ? "ring-2 ring-white" : "ring-white/[0.08] hover:ring-white/25",
                      )}
                    >
                      <div className="relative w-1/2 shrink-0 overflow-hidden">
                        {hero ? <Image src={hero.poster} alt="" fill sizes="220px" className="object-cover transition duration-500 group-hover:scale-[1.04]" /> : null}
                      </div>
                      <div className="flex w-1/2 flex-col">
                        {side.map((m) => (
                          <div key={m.slug} className="relative flex-1 overflow-hidden">
                            <Image src={m.poster} alt="" fill sizes="220px" className="object-cover" />
                          </div>
                        ))}
                        {side.length === 0 ? <div className="flex-1 bg-[#141414]" /> : null}
                        {side.length === 1 ? <div className="flex-1 bg-[#141414]" /> : null}
                      </div>
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
                      <span className="absolute bottom-3.5 left-4 text-[19px] font-bold text-white [text-shadow:0_2px_12px_rgba(0,0,0,0.7)]">{g}</span>
{null}
                    </button>
                  );
                })}
              </div>
              {tileGenres.length > 6 ? (
                <button
                  type="button"
                  onClick={() => setShowAllGenres((v) => !v)}
                  className="mt-5 block text-[13.5px] font-medium text-neutral-400 transition hover:text-white"
                >
                  {showAllGenres ? "Show fewer genres" : "Show all genres"}
                </button>
              ) : null}
            </section>

            <section className="fade-up mt-12" aria-label="Results">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-[20px] font-semibold text-white">
                  {sort === "rating" ? `Top rated ${tab === "series" ? "series" : "movies"}` : `Popular ${tab === "series" ? "series" : "movies"}`}
                </h2>
{null}
              </div>
              {results.length === 0 ? (
                <p className="mt-10 rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center text-[14px] text-neutral-400">
                  No titles match all those filters — try widening the year or rating range.
                </p>
              ) : (
                <div className="mt-6 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
                  {results.map((film) => (
                    <FilmCard key={film.slug} film={film} className={watchedCls(film.slug)} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}
    </div>
  );
}
