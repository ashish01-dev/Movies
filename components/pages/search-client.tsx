"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, History, Loader2, Search, Sparkles, TrendingUp, User, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { useMediaModal } from "@/components/media/media-modal";
import { PersonAvatar } from "@/components/media/person-avatar";
import { getRatings } from "@/lib/ratings";
import { loadSettings } from "@/lib/settings";
import { sweepTo, warmSweep } from "@/lib/sweep-nav";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";
import type { TmdbPersonSummary } from "@/lib/server/tmdb";

type Mode = "titles" | "people" | "ai";

/** Rotating search-page questions — a different one greets every visit. */
const SEARCH_QUESTIONS = [
  "What are we watching tonight?",
  "What's the mood tonight?",
  "Find your next obsession",
  "Something incredible is waiting",
  "What story pulls you in?",
  "Ready for a new favourite?",
  "Pick a world to escape into",
  "What are you in the mood for?",
  "Tonight's mission: find gold",
  "Tell me what you love",
  "A masterpiece is one search away",
  "What shall we watch together?",
  "Every great night starts here",
  "What kind of adventure tonight?",
];

const AI_PROMPTS = [
  "Space survival epics",
  "Dark crime dramas",
  "Feel-good animation",
  "Short films under 15 minutes",
  "Heists and mind-benders",
  "Something sad and beautiful",
];

function aiResults(films: Film[], q: string): Film[] {
  const text = q.toLowerCase();
  const has = (...words: string[]) => words.some((w) => text.includes(w));
  let pool = films;
  if (has("space", "sci-fi", "scifi", "science fiction", "galaxy", "planet")) {
    pool = films.filter((f) => f.genres.includes("Science Fiction"));
  } else if (has("crime", "dark", "mafia", "detective", "murder")) {
    pool = films.filter((f) => f.genres.includes("Crime") || f.genres.includes("Thriller"));
  } else if (has("sad", "beautiful", "cry", "emotional", "tear")) {
    pool = films.filter((f) => f.genres.includes("Drama"));
  } else if (has("feel-good", "feel good", "happy", "kids", "family", "animation", "animated")) {
    pool = films.filter((f) => f.genres.includes("Animation") || f.genres.includes("Family") || f.genres.includes("Comedy"));
  } else if (has("short", "quick", "15 minutes", "under")) {
    pool = films.filter((f) => f.runtime <= 65);
  } else if (has("heist", "mind", "dream", "twist", "puzzle")) {
    pool = films.filter((f) => f.genres.includes("Thriller") || f.genres.includes("Science Fiction"));
  } else if (has("love", "romantic", "romance")) {
    pool = films.filter((f) => f.genres.includes("Romance"));
  } else if (has("scary", "horror", "fright")) {
    pool = films.filter((f) => f.genres.includes("Horror"));
  } else if (has("action", "fight", "war", "battle")) {
    pool = films.filter((f) => f.genres.includes("Action"));
  } else if (has("funny", "comedy", "laugh")) {
    pool = films.filter((f) => f.genres.includes("Comedy"));
  }
  const words = text.split(/\s+/).filter((w) => w.length > 3);
  const scored = pool
    .map((f) => {
      const hay = `${f.title} ${f.director} ${f.cast.join(" ")} ${f.genres.join(" ")} ${f.synopsis}`.toLowerCase();
      return { f, score: words.reduce((acc, w) => acc + (hay.includes(w) ? 1 : 0), 0) };
    })
    .sort((a, b) => b.score - a.score || getRatings(b.f).tmdb - getRatings(a.f).tmdb);
  return scored.slice(0, 18).map((x) => x.f);
}

function SkeletonCards({ count = 12 }: { count?: number }) {
  return (
    <div className="mt-5 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="aspect-[2/3] animate-pulse rounded-md bg-white/[0.045] sm:rounded-lg" />
          <div className="mt-2.5 h-3.5 w-3/4 animate-pulse rounded bg-white/[0.05]" />
          <div className="mt-1.5 h-3 w-1/2 animate-pulse rounded bg-white/[0.04]" />
        </div>
      ))}
    </div>
  );
}

export function SearchClient({ films }: { films: Film[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "ai" ? "ai" : "titles");
  const [question, setQuestion] = useState(SEARCH_QUESTIONS[0]);

  // A fresh question on every page load (client-side pick avoids any
  // server/client markup mismatch).
  useEffect(() => {
    setQuestion(SEARCH_QUESTIONS[Math.floor(Math.random() * SEARCH_QUESTIONS.length)]);
  }, []);
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [aiQuery, setAiQuery] = useState("");
  const [person, setPerson] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [remoteFilms, setRemoteFilms] = useState<Film[]>([]);
  const [remotePage, setRemotePage] = useState(1);
  const [remoteTotalPages, setRemoteTotalPages] = useState(0);
  const [remoteTotal, setRemoteTotal] = useState(0);
  const [remotePeople, setRemotePeople] = useState<TmdbPersonSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [, startTransition] = useTransition();
  const [highlighted, setHighlighted] = useState(0);
  const [recents, setRecents] = useState<string[]>([]);
  const { open: openMedia } = useMediaModal();

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("nocturne:recent-searches");
      const parsed = raw ? (JSON.parse(raw) as string[]) : [];
      if (Array.isArray(parsed)) setRecents(parsed.filter((x) => typeof x === "string").slice(0, 6));
    } catch {
      // ignore
    }
  }, []);

  const recordRecent = (term: string) => {
    setRecents((prev) => {
      const next = [term, ...prev.filter((x) => x.toLowerCase() !== term.toLowerCase())].slice(0, 6);
      try {
        window.localStorage.setItem("nocturne:recent-searches", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  // Deep links (navbar AI hub, sweep navigation) land in AI mode via ?mode=ai.
  useEffect(() => {
    if (params.get("mode") === "ai") setMode("ai");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const trending = useMemo(
    () => [...films].sort((a, b) => (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating)).slice(0, 12),
    [films],
  );

  const trimmedQuery = query.trim();
  const useRemote = mode === "titles" && trimmedQuery.length >= 2;

  // Instant matches from the already-loaded catalog while TMDB is answering.
  const localMatches = useMemo(() => {
    const q = trimmedQuery.toLowerCase();
    if (!q) return [];
    return films
      .filter((f) => [f.title, f.director, ...f.cast, ...f.genres, String(f.year)].join(" ").toLowerCase().includes(q))
      .slice(0, 12);
  }, [films, trimmedQuery]);

  useEffect(() => {
    setHighlighted(0);
  }, [trimmedQuery, mode, remoteFilms.length]);

  // Live TMDB title search — debounced, aborted when superseded.
  useEffect(() => {
    if (mode !== "titles" || trimmedQuery.length < 2) {
      setRemoteFilms([]);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setSearchError(null);
    const timer = window.setTimeout(() => {
      fetch(`/api/search?type=titles&q=${encodeURIComponent(trimmedQuery)}&page=1`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("search failed"))))
        .then((data) => {
          const results = (data.results ?? []) as Film[];
          startTransition(() => setRemoteFilms(results));
          setRemotePage(data.page ?? 1);
          setRemoteTotalPages(data.totalPages ?? 0);
          setRemoteTotal(data.totalResults ?? 0);
          if (results.length > 0) recordRecent(trimmedQuery);
        })
        .catch((err) => {
          if ((err as Error).name !== "AbortError") setSearchError("Search is unavailable right now. Try again in a moment.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, trimmedQuery, retryKey]);

  // Live TMDB people search.
  useEffect(() => {
    if (mode !== "people" || trimmedQuery.length < 2) {
      setRemotePeople([]);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const timer = window.setTimeout(() => {
      fetch(`/api/search?type=people&q=${encodeURIComponent(trimmedQuery)}&page=1`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("search failed"))))
        .then((data) => setRemotePeople(data.people ?? []))
        .catch(() => undefined)
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 250);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, trimmedQuery]);

  const loadMoreTitles = () => {
    if (loading || remotePage >= remoteTotalPages) return;
    setLoading(true);
    fetch(`/api/search?type=titles&q=${encodeURIComponent(trimmedQuery)}&page=${remotePage + 1}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("search failed"))))
      .then((data) => {
        startTransition(() =>
          setRemoteFilms((prev) => {
            const seen = new Set(prev.map((f) => f.slug));
            return [...prev, ...(data.results ?? []).filter((f: Film) => !seen.has(f.slug))];
          }),
        );
        setRemotePage(data.page ?? remotePage + 1);
        setRemoteTotalPages(data.totalPages ?? remoteTotalPages);
      })
      .catch(() => undefined)
      .finally(() => setLoading(false));
  };

  const localPeople = useMemo(() => {
    const map = new Map<string, { name: string; director: boolean; titles: Film[] }>();
    for (const film of films) {
      const add = (name: string, director: boolean) => {
        const cur = map.get(name) ?? { name, director: false, titles: [] };
        cur.director = cur.director || director;
        if (!cur.titles.some((t) => t.slug === film.slug)) cur.titles.push(film);
        map.set(name, cur);
      };
      add(film.director, true);
      for (const name of film.cast) add(name, false);
    }
    return [...map.values()].sort((a, b) => b.titles.length - a.titles.length || a.name.localeCompare(b.name));
  }, [films]);

  const personFilms = useMemo(() => {
    if (!person) return [];
    return films.filter((f) => f.director === person || f.cast.includes(person));
  }, [films, person]);

  const aiList = useMemo(() => (aiQuery.trim() ? aiResults(films, aiQuery) : []), [films, aiQuery]);

  // Server-side plot interpretation (catalog scoring + TMDB discover widening).
  const [aiRemote, setAiRemote] = useState<Film[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [warmIdx, setWarmIdx] = useState(0);
  const WARM_PHRASES = ["Reading your description", "Matching plots and themes", "Checking our servers"];

  useEffect(() => {
    if (mode !== "ai" || aiQuery.trim().length < 2) {
      setAiRemote(null);
      setAiLoading(false);
      return;
    }
    const controller = new AbortController();
    setAiLoading(true);
    setWarmIdx(0);
    const timer = window.setTimeout(() => {
      fetch(`/api/search?type=ai&q=${encodeURIComponent(aiQuery.trim())}`, {
        signal: controller.signal,
        headers: loadSettings().geminiKey ? { "x-gemini-key": loadSettings().geminiKey } : undefined,
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("ai search failed"))))
        .then((data) => startTransition(() => setAiRemote((data.results ?? []) as Film[])))
        .catch(() => undefined)
        .finally(() => {
          if (!controller.signal.aborted) setAiLoading(false);
        });
    }, 450);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [mode, aiQuery]);

  useEffect(() => {
    if (!aiLoading) return;
    const id = window.setInterval(() => setWarmIdx((i) => (i + 1) % WARM_PHRASES.length), 950);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiLoading]);

  const displayedAi = useMemo(() => {
    if (!aiRemote) return aiList;
    const seen = new Set<string>();
    return [...aiRemote, ...aiList].filter((f) => (seen.has(f.slug) ? false : (seen.add(f.slug), true)));
  }, [aiRemote, aiList]);

  const titleResults = useRemote
    ? remoteFilms.length > 0
      ? remoteFilms
      : loading
        ? localMatches
        : remoteFilms
    : trending;

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (mode !== "titles") return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlighted((h) => Math.min(h + 1, Math.max(0, titleResults.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlighted((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      const film = titleResults[highlighted];
      if (film) {
        if (trimmedQuery) recordRecent(trimmedQuery);
        openMedia(film.slug);
      }
    }
  };

  const tabs: Array<{ value: Mode; label: string; icon: React.ReactNode }> = [
    { value: "titles", label: "Titles", icon: <Search size={14} /> },
    { value: "people", label: "People", icon: <User size={14} /> },
    { value: "ai", label: "AI Search", icon: <Sparkles size={14} /> },
  ];

  return (
    <div className="mx-auto w-full max-w-[1100px] px-5">
      <h1
        className={cn(
          "pt-4 text-center font-extrabold tracking-tight text-white transition-all duration-500 ease-out",
          (mode === "ai" ? aiQuery.trim() : trimmedQuery)
            ? "text-[24px] opacity-60 sm:text-[28px]"
            : "text-[32px] opacity-100 sm:text-[42px]",
        )}
      >
        {question}
      </h1>

      <div className="mt-6 flex justify-center gap-2">
        {tabs.map((t) => (
          <button
            key={t.value}
            type="button"
            onMouseEnter={(e) => {
              if (t.value === "ai") warmSweep(e.currentTarget);
            }}
            onClick={(e) => {
              setPerson(null);
              if (t.value === "ai" && mode !== "ai") {
                // Whole-page Liquid Glass sweep into AI mode, like the
                // For You launcher — the wave carries the mode change.
                void sweepTo(e.currentTarget, () => router.replace("/search?mode=ai"));
              } else {
                setMode(t.value);
              }
            }}
            aria-pressed={mode === t.value}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-4 text-[13.5px] font-medium transition duration-200",
              mode === t.value
                ? "border-white/25 bg-white/[0.12] text-white"
                : "border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25 hover:text-white",
            )}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      <div className="relative mx-auto mt-5 max-w-2xl">
        <Search size={19} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-500" />
        <input
          ref={inputRef}
          value={mode === "ai" ? aiQuery : query}
          onKeyDown={onInputKeyDown}
          onChange={(e) => (mode === "ai" ? setAiQuery(e.target.value) : setQuery(e.target.value))}
          placeholder={mode === "people" ? "Search people…" : mode === "ai" ? "Describe the mood… e.g. 'dark crime dramas'" : "Search for movies & TV shows…"}
          aria-label={mode === "ai" ? "Describe what you feel like watching" : "Search"}
          className="h-14 w-full rounded-2xl border border-white/10 bg-white/[0.045] pl-12 pr-12 text-[15px] text-white placeholder:text-neutral-500 outline-none transition focus:border-white/35"
        />
        {loading && mode !== "ai" ? (
          <Loader2 size={17} className="absolute right-4 top-1/2 -translate-y-1/2 animate-spin text-neutral-400" aria-label="Searching" />
        ) : null}
      </div>

      {mode === "titles" && !query.trim() ? (
        <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center justify-center gap-2">
          {recents.length > 0 ? (
            <>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                <History size={12} /> Recent
              </span>
              {recents.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="rounded-[10px] border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[12.5px] text-neutral-300 transition hover:border-white/30 hover:text-white"
                >
                  {term}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setRecents([]);
                  try {
                    window.localStorage.removeItem("nocturne:recent-searches");
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1 text-[11.5px] text-neutral-500 transition hover:text-white"
              >
                <X size={11} /> Clear
              </button>
              <span aria-hidden className="mx-1 hidden h-4 w-px bg-white/10 sm:block" />
            </>
          ) : null}
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
            <TrendingUp size={12} /> Trending
          </span>
          {trending.slice(0, 5).map((film) => (
            <button
              key={film.slug}
              type="button"
              onClick={() => setQuery(film.title)}
              className="rounded-[10px] border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[12.5px] text-neutral-300 transition hover:border-white/30 hover:text-white"
            >
              {film.title}
            </button>
          ))}
        </div>
      ) : null}

      {mode === "titles" && (
        <section className="mt-10" aria-label="Title results">
          <h2 className="flex items-center gap-2 text-[16px] font-semibold text-white">
            {useRemote ? null : <TrendingUp size={16} className="text-neutral-400" />}
            {useRemote
              ? loading && remoteFilms.length === 0
                ? localMatches.length > 0
                  ? `${localMatches.length} in catalog · searching our servers…`
                  : "Searching our servers…"
                : remoteFilms.length > 0
                  ? `${remoteFilms.length} titles found for “${trimmedQuery}”`
                  : `No titles found for “${trimmedQuery}”`
              : "Trending this week"}
          </h2>
          {searchError ? (
            <p className="mt-4 text-[13px] text-red-400" role="alert">
              {searchError}{" "}
              <button type="button" onClick={() => setRetryKey((k) => k + 1)} className="font-semibold text-white underline underline-offset-4 hover:text-white/80">
                Retry
              </button>
            </p>
          ) : null}
          {useRemote && loading && remoteFilms.length === 0 ? (
            <SkeletonCards />
          ) : titleResults.length === 0 && useRemote && !loading ? (
            <div className="mt-8 flex flex-col items-center gap-3 text-center">
              <p className="text-[14px] text-neutral-500">
                No titles in our library match “{trimmedQuery}”. Try fewer words.
              </p>
              {remoteTotal > 0 ? (
                <button
                  type="button"
                  onClick={() => setMode("people")}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-white/15 bg-white/[0.04] px-5 text-[13px] font-semibold text-white transition hover:border-white/35 hover:bg-white/[0.08]"
                >
                  <User size={14} /> {remoteTotal} people match — view them
                </button>
              ) : null}
            </div>
          ) : (
            <div className={cn("transition-opacity duration-300", loading && remoteFilms.length > 0 && "opacity-50")}>
              <div key={`${trimmedQuery}-${remotePage}`} className="search-in mt-5 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {titleResults.map((film, idx) => (
                  <FilmCard
                    key={film.slug}
                    film={film}
                    highlight={useRemote ? trimmedQuery : undefined}
                    className={idx === highlighted && useRemote ? "rounded-xl ring-2 ring-white/70 ring-offset-2 ring-offset-black" : undefined}
                  />
                ))}
              </div>
              {useRemote && remotePage < remoteTotalPages ? (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={loadMoreTitles}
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
        </section>
      )}

      {mode === "people" && (
        <section className="mt-10" aria-label="People results">
          {person ? (
            <>
              <button
                type="button"
                onClick={() => setPerson(null)}
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-neutral-400 transition hover:text-white"
              >
                <ArrowLeft size={14} /> All people
              </button>
              <h2 className="mt-4 text-[22px] font-semibold text-white">{person}</h2>
              <p className="mt-1 text-[13px] text-neutral-500">{personFilms.length} titles in the catalog</p>
              <div className="mt-6 grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-3.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                {personFilms.map((film) => (
                  <FilmCard key={film.slug} film={film} />
                ))}
              </div>
            </>
          ) : trimmedQuery.length >= 2 ? (
            <>
              <h2 className="text-[16px] font-semibold text-white">
                {loading && remotePeople.length === 0 ? "Searching people…" : `${remotePeople.length} people`}
              </h2>
              {loading && remotePeople.length === 0 ? (
                <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3" aria-hidden>
                  {Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="h-[68px] animate-pulse rounded-xl bg-white/[0.045]" />
                  ))}
                </div>
              ) : remotePeople.length === 0 ? (
                <p className="mt-8 text-center text-[14px] text-neutral-500">No people in our library match “{trimmedQuery}”.</p>
              ) : (
                <div key={trimmedQuery} className={cn("search-in mt-5 grid gap-2.5 transition-opacity duration-300 sm:grid-cols-2 lg:grid-cols-3", loading && "opacity-50")}>
                  {remotePeople.map((p) => (
                    <Link
                      key={p.id}
                      href={`/person/${p.id}`}
                      className="flex items-center gap-3.5 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5 transition hover:border-white/[0.18] hover:bg-white/[0.05]"
                    >
                      {p.profile ? (
                        <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] ring-1 ring-white/10">
                          <Image src={p.profile} alt="" fill sizes="44px" className="object-cover" />
                        </span>
                      ) : (
                        <PersonAvatar name={p.name} className="h-11 w-11 shrink-0 text-[13px]" />
                      )}
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium text-white">{p.name}</span>
                        <span className="block truncate text-[12px] text-neutral-500">
                          {p.department}
                          {p.knownFor.length ? ` · Known for ${p.knownFor.join(", ")}` : ""}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <h2 className="text-[16px] font-semibold text-white">Popular people</h2>
              <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                {localPeople.slice(0, 30).map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => setPerson(p.name)}
                    className="flex items-center gap-3.5 rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5 text-left transition hover:border-white/[0.18] hover:bg-white/[0.05]"
                  >
                    <PersonAvatar name={p.name} className="h-11 w-11 shrink-0 text-[13px]" />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-medium text-white">{p.name}</span>
                      <span className="block text-[12px] text-neutral-500">
                        {p.director ? "Director" : "Cast"} · {p.titles.length} title{p.titles.length === 1 ? "" : "s"}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {mode === "ai" && (
        <section className="mt-8" aria-label="AI search results">
          <div className="flex flex-wrap justify-center gap-2">
            {AI_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setAiQuery(prompt)}
                className={cn(
                  "rounded-[10px] border px-3.5 py-1.5 text-[12.5px] font-medium transition duration-200",
                  aiQuery === prompt
                    ? "border-white bg-white text-black"
                    : "border-white/10 bg-white/[0.04] text-neutral-400 hover:border-white/25 hover:text-white",
                )}
              >
                {prompt}
              </button>
            ))}
          </div>
          {aiQuery.trim() ? (
            <>
              <p className="mt-8 flex items-center justify-center gap-2 text-center text-[13px] text-neutral-500" aria-live="polite">
                {aiLoading ? (
                  <>
                    <Sparkles size={14} className="animate-pulse text-sky-300" />
                    {WARM_PHRASES[warmIdx]}…
                  </>
                ) : (
                  <>Showing {displayedAi.length} picks for “{aiQuery.trim()}”</>
                )}
              </p>
              {displayedAi.length === 0 && !aiLoading ? (
                <p className="mt-6 text-center text-[14px] text-neutral-400">Try describing a genre, mood or runtime — e.g. “dark crime dramas”.</p>
              ) : (
                <div className="mt-6 rounded-3xl border border-sky-300/15 bg-gradient-to-b from-sky-400/[0.05] to-transparent p-4 shadow-[0_0_45px_-18px_rgba(56,189,248,0.35)] sm:p-5">
                  <div
                    key={aiQuery}
                    className={cn(
                      "search-in grid grid-cols-2 gap-x-2.5 gap-y-7 sm:gap-x-3.5 transition-opacity duration-500 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6",
                      aiLoading && "opacity-50",
                    )}
                  >
                    {displayedAi.map((film) => (
                      <FilmCard key={film.slug} film={film} highlight={aiQuery} />
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="mt-10 flex items-center justify-center gap-2 text-center text-[14px] text-neutral-500">
              <Sparkles size={15} className="text-sky-300" />
              Describe a mood — “space survival”, “something sad”, “short films” — and I&rsquo;ll match titles.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
