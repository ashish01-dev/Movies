"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { History, Loader2, Search, SearchX, Sparkles, TrendingUp, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { useMediaModal } from "@/components/media/media-modal";
import { backdropOf, getRatings } from "@/lib/ratings";
import { loadSettings } from "@/lib/settings";
import { sweepTo, warmSweep } from "@/lib/sweep-nav";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Mode = "titles" | "ai";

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

/** Shared responsive poster grid for every mode (2 → 3 → 4 → 5 → 6 columns). */
const GRID_CLASS =
  "grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6";

const CHIP_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-full border border-white/[0.12] bg-white/[0.055] px-3.5 text-[12.5px] font-medium text-white/80 backdrop-blur transition duration-200 hover:border-white/30 hover:bg-white/[0.1] hover:text-white";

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
    .sort((a, b) => b.score - a.score || (getRatings(b.f).tmdb ?? 0) - (getRatings(a.f).tmdb ?? 0));
  return scored.slice(0, 18).map((x) => x.f);
}

function SkeletonCards({ count = 18 }: { count?: number }) {
  return (
    <div className={cn("mt-6", GRID_CLASS)} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="skeleton aspect-[2/3] rounded-lg" />
          <div className="skeleton mt-2.5 h-3.5 w-3/4 rounded" />
          <div className="skeleton mt-1.5 h-3 w-1/2 rounded" />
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
  const inputRef = useRef<HTMLInputElement>(null);

  const [remoteFilms, setRemoteFilms] = useState<Film[]>([]);
  const [remotePage, setRemotePage] = useState(1);
  const [remoteTotalPages, setRemoteTotalPages] = useState(0);
  const [remoteTotal, setRemoteTotal] = useState(0);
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

  // "/" focuses the search field from anywhere on the page (ignored while typing).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        !!target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if (event.key === "/" && !typing) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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

  // Keep the typed title query in the URL (?q=) so back/forward and shared
  // links work. Uses the native history API (no RSC navigation per keystroke).
  useEffect(() => {
    if (mode !== "titles") return;
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      const q = query.trim();
      if (q) url.searchParams.set("q", q);
      else url.searchParams.delete("q");
      if (url.href !== window.location.href) {
        window.history.replaceState(null, "", `${url.pathname}${url.search}`);
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, mode]);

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

  // Highlight only one meaningful keyword, never a whole long sentence.
  const aiHighlight = useMemo(() => {
    const stop = new Set(["with", "that", "this", "from", "about", "something", "like", "movie", "movies", "film", "films", "show", "shows", "good", "very"]);
    const word = aiQuery
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .find((w) => w.length > 3 && !stop.has(w));
    return word;
  }, [aiQuery]);

  const titleResults = useRemote
    ? remoteFilms.length > 0
      ? remoteFilms
      : loading
        ? localMatches
        : remoteFilms
    : trending;

  const activeValue = mode === "ai" ? aiQuery : query;
  const hasValue = activeValue.trim().length > 0;
  const busy = mode === "ai" ? aiLoading : loading;

  const setActiveValue = (value: string) => {
    if (mode === "ai") setAiQuery(value);
    else setQuery(value);
  };

  const clearActive = () => {
    setActiveValue("");
    inputRef.current?.focus();
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      if (activeValue) clearActive();
      else inputRef.current?.blur();
      return;
    }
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
    { value: "ai", label: "AI Search", icon: <Sparkles size={14} /> },
  ];

  const ambientSrc = trending[0] ? backdropOf(trending[0]) : undefined;
  const showInitialSkeleton = useRemote && loading && remoteFilms.length === 0 && localMatches.length === 0;

  return (
    <div className="relative z-10 mx-auto w-full max-w-[1600px] px-5 pb-6 sm:px-8 lg:px-12">
      <AmbientBackdrop src={ambientSrc} dim />

      <div className="relative z-10">
      {/* Large centered intro */}
      <header className="mx-auto max-w-3xl text-center">
        <span className="inline-flex h-8 items-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.055] px-3.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-white/65 backdrop-blur-xl">
          <Search size={12} /> Search Amovies
        </span>
        <h1
          className={cn(
            "mt-4 font-medium tracking-[-0.025em] text-white transition-all duration-500 ease-out [text-shadow:0_4px_30px_rgba(0,0,0,0.55)]",
            hasValue ? "text-[26px] opacity-85 sm:text-[34px]" : "text-[clamp(2.1rem,5vw,3.7rem)] leading-[1.02] opacity-100",
          )}
        >
          {question}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-[14px] leading-relaxed text-white/70 sm:text-[15px]">
          Search movies and series, or describe a mood and let Ariia pick tonight&rsquo;s watch.
        </p>
      </header>

      {/* Mode switch */}
      <div className="mt-6 flex justify-center">
        <div
          role="tablist"
          aria-label="Search mode"
          className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-black/30 p-1 shadow-[0_10px_36px_rgba(0,0,0,0.4)] backdrop-blur-xl backdrop-saturate-150"
        >
          {tabs.map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={mode === t.value}
              onMouseEnter={(e) => {
                if (t.value === "ai") warmSweep(e.currentTarget);
              }}
              onClick={(e) => {
                if (t.value === "ai" && mode !== "ai") {
                  // Whole-page Liquid Glass sweep into AI mode, like the
                  // For You launcher — the wave carries the mode change.
                  void sweepTo(e.currentTarget, () => router.replace("/search?mode=ai"));
                } else {
                  setMode(t.value);
                  if (t.value !== "ai" && params.get("mode") === "ai") router.replace("/search");
                }
              }}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold transition duration-200 active:scale-[0.97] sm:px-5",
                mode === t.value
                  ? "bg-white text-neutral-900 shadow-[0_4px_16px_rgba(0,0,0,0.35)]"
                  : "text-white/70 hover:bg-white/10 hover:text-white",
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pill search bar — sticky below the floating header while the intro,
          mode tabs and chips scroll away, so the field is always in reach. */}
      <div className="sticky top-[72px] z-[45] -mx-5 mt-5 px-5 pb-3 sm:-mx-8 sm:top-[76px] sm:px-8 lg:-mx-12 lg:top-[80px] lg:px-12">
        <div className="relative mx-auto max-w-[760px]">
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute -inset-x-5 -bottom-5 top-3 rounded-full blur-2xl transition-opacity duration-500 sm:-inset-x-6",
              mode === "ai"
                ? "bg-sky-400/20 opacity-80"
                : "bg-white/[0.09] opacity-70",
            )}
          />
          {/* Soft frosted halo so results sliding underneath stay out of the way. */}
          <div
            aria-hidden
            className="pointer-events-none absolute -inset-x-3 -inset-y-1.5 -z-10 rounded-full bg-black/55 blur-lg"
          />
          <div className="relative">
            <Search
              size={19}
              className={cn(
                "pointer-events-none absolute left-5 top-1/2 z-10 -translate-y-1/2 transition-colors",
                mode === "ai" ? "text-sky-200/80" : "text-white/65",
              )}
            />
            <input
              ref={inputRef}
              value={activeValue}
              onKeyDown={onInputKeyDown}
              onChange={(e) => setActiveValue(e.target.value)}
              type="search"
              autoComplete="off"
              spellCheck={false}
              placeholder={
                mode === "ai"
                  ? "Describe the mood… e.g. 'dark crime dramas'"
                  : "Search movies and series…"
              }
              aria-label={mode === "ai" ? "Describe what you feel like watching" : "Search"}
              className={cn(
                "h-[54px] w-full rounded-full border border-white/25 bg-[#141418]/75 pl-[52px] pr-24 text-[15px] font-medium text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_50px_-14px_rgba(0,0,0,0.75)] outline-none backdrop-blur-2xl transition duration-200 placeholder:text-white/55 hover:border-white/35 hover:bg-[#18181d]/80 focus:bg-[#1a1a20]/90 sm:h-[58px] sm:text-[16px]",
                mode === "ai"
                  ? "focus:border-sky-300/60 focus:shadow-[0_0_0_1px_rgba(125,211,252,0.3),0_24px_70px_-20px_rgba(56,189,248,0.45)]"
                  : "focus:border-white/55 focus:shadow-[0_0_0_1px_rgba(255,255,255,0.22),0_24px_60px_-16px_rgba(0,0,0,0.8)]",
                "[&::-webkit-search-cancel-button]:hidden",
              )}
            />
            {busy ? (
              <Loader2
                size={17}
                className="absolute right-5 top-1/2 z-10 -translate-y-1/2 animate-spin text-white/55"
                aria-label="Searching"
              />
            ) : hasValue ? (
              <button
                type="button"
                onClick={clearActive}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 z-10 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-white/55 transition hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            ) : (
              <kbd className="pointer-events-none absolute right-5 top-1/2 z-10 hidden h-6 -translate-y-1/2 items-center rounded-md border border-white/[0.12] bg-black/20 px-2 font-mono text-[10px] font-normal text-white/35 sm:inline-flex">
                /
              </kbd>
            )}
          </div>
        </div>
      </div>

      {/* Recents + trending chips */}
      {mode === "titles" && !trimmedQuery ? (
        <div className="mx-auto mt-5 flex max-w-4xl flex-col items-center gap-2.5">
          {recents.length > 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <span className="mr-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65">
                <History size={12} /> Recent
              </span>
              {recents.map((term) => (
                <button key={term} type="button" onClick={() => setQuery(term)} className={CHIP_CLASS}>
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
                aria-label="Clear recent searches"
                title="Clear recent searches"
                className="grid h-8 w-8 place-items-center rounded-full border border-white/[0.08] text-white/60 transition hover:border-white/25 hover:text-white"
              >
                <X size={12} />
              </button>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="mr-0.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65">
              <TrendingUp size={12} /> Trending
            </span>
            {trending.slice(0, 6).map((film) => (
              <button key={film.slug} type="button" onClick={() => setQuery(film.title)} className={CHIP_CLASS}>
                {film.title}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {mode === "titles" && (
        <section className="mt-9" aria-label="Title results">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
            <div>
              <p className="eyebrow">{useRemote ? "Search" : "Browse"}</p>
              <h2 className="mt-1 flex items-center gap-2 text-[20px] text-white sm:text-[23px]">
                {useRemote ? null : <TrendingUp size={18} className="text-white/65" />}
                {useRemote
                  ? remoteFilms.length > 0
                    ? `Results for “${trimmedQuery}”`
                    : loading
                      ? "Searching…"
                      : `No results for “${trimmedQuery}”`
                  : "Top rated right now"}
              </h2>
            </div>
            <span className="pb-1 text-[12.5px] text-white/65" aria-live="polite">
              {useRemote
                ? remoteFilms.length > 0
                  ? `${remoteTotal || remoteFilms.length} title${(remoteTotal || remoteFilms.length) === 1 ? "" : "s"} found`
                  : loading
                    ? localMatches.length > 0
                      ? `${localMatches.length} quick match${localMatches.length === 1 ? "" : "es"} in catalog`
                      : "Checking our servers…"
                    : null
                : `${trending.length} top-rated picks right now`}
            </span>
          </div>

          {searchError ? (
            <p
              role="alert"
              className="mt-4 flex flex-wrap items-center gap-1.5 rounded-2xl border border-red-400/20 bg-red-500/[0.08] px-4 py-3 text-[13px] text-red-200"
            >
              {searchError}{" "}
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="font-semibold text-white underline underline-offset-4 hover:text-white/80"
              >
                Retry
              </button>
            </p>
          ) : null}

          {showInitialSkeleton ? (
            <SkeletonCards />
          ) : titleResults.length === 0 && useRemote && !loading ? (
            <div className="mt-6 flex flex-col items-center rounded-3xl border border-white/[0.08] bg-white/[0.025] px-6 py-14 text-center backdrop-blur-sm">
              <span className="grid h-14 w-14 place-items-center rounded-full border border-white/10 bg-white/[0.05] text-white/55">
                <SearchX size={23} />
              </span>
              <h3 className="mt-5 text-[20px] text-white">No matches for “{trimmedQuery}”</h3>
              <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-white/70">
                Try a shorter title or check the spelling. You can also describe the vibe in AI Search.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMode("ai");
                    router.replace("/search?mode=ai");
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-sky-300/25 bg-sky-400/[0.1] px-5 text-[13px] font-semibold text-sky-100 transition hover:border-sky-200/45 hover:bg-sky-400/[0.16]"
                >
                  <Sparkles size={14} /> Try AI Search
                </button>
              </div>
              {trending.length > 0 ? (
                <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/35">Try</span>
                  {trending.slice(0, 4).map((film) => (
                    <button key={film.slug} type="button" onClick={() => setQuery(film.title)} className={CHIP_CLASS}>
                      {film.title}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className={cn("transition-opacity duration-300", loading && titleResults.length > 0 && "opacity-60")}>
              <div
                key={`${trimmedQuery}-${remotePage}`}
                className={cn("search-in mt-5", GRID_CLASS)}
              >
                {titleResults.map((film, idx) => (
                  <FilmCard
                    key={film.slug}
                    film={film}
                    highlight={useRemote ? trimmedQuery : undefined}
                    className={
                      idx === highlighted && useRemote
                        ? "rounded-xl ring-2 ring-white/70 ring-offset-2 ring-offset-black"
                        : undefined
                    }
                  />
                ))}
              </div>
              {useRemote && remotePage < remoteTotalPages ? (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={loadMoreTitles}
                    disabled={loading}
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-white/20 bg-white/[0.06] px-7 text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur transition hover:border-white/40 hover:bg-white/[0.1] disabled:opacity-50"
                  >
                    {loading ? <Loader2 size={15} className="animate-spin" /> : null}
                    Load more titles
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </section>
      )}

      {mode === "ai" && (
        <section className="mt-7" aria-label="AI search results">
          <div className="flex flex-wrap justify-center gap-2">
            {AI_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setAiQuery(prompt)}
                className={cn(
                  "inline-flex h-9 items-center rounded-full border px-4 text-[12.5px] font-medium transition duration-200",
                  aiQuery === prompt
                    ? "border-white bg-white text-neutral-900"
                    : "border-white/[0.14] bg-white/[0.05] text-white/70 backdrop-blur hover:border-white/30 hover:bg-white/[0.1] hover:text-white",
                )}
              >
                {prompt}
              </button>
            ))}
          </div>
          {aiQuery.trim() ? (
            <>
              <p className="mt-8 flex items-center justify-center gap-2 text-center text-[13px] text-white/70" aria-live="polite">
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
                <p className="mt-6 text-center text-[14px] text-white/60">
                  Try describing a genre, mood or runtime — e.g. “dark crime dramas”.
                </p>
              ) : (
                <div className="mt-6 rounded-3xl border border-sky-300/15 bg-gradient-to-b from-sky-400/[0.06] to-transparent p-4 shadow-[0_0_55px_-18px_rgba(56,189,248,0.4)] backdrop-blur-sm sm:p-6">
                  <div
                    key={aiQuery}
                    className={cn(
                      "search-in transition-opacity duration-500",
                      GRID_CLASS,
                      aiLoading && "opacity-50",
                    )}
                  >
                    {displayedAi.map((film) => (
                      <FilmCard key={film.slug} film={film} highlight={aiHighlight} />
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="mx-auto mt-9 max-w-lg rounded-3xl border border-sky-300/15 bg-gradient-to-b from-sky-400/[0.07] to-transparent px-6 py-10 text-center shadow-[0_0_60px_-24px_rgba(56,189,248,0.45)] backdrop-blur-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full border border-sky-200/25 bg-sky-400/[0.12] text-sky-200">
                <Sparkles size={20} />
              </span>
              <p className="mt-4 text-[15px] leading-relaxed text-white/75">
                Describe a mood — “space survival”, “something sad”, “short films” — and Ariia will match titles from
                the catalog and TMDB.
              </p>
            </div>
          )}
        </section>
      )}
      </div>
    </div>
  );
}
