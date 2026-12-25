"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Coffee,
  Heart,
  Laugh,
  Loader2,
  Moon,
  Rocket,
  RotateCcw,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { aiMatchFilms } from "@/lib/ai-match";
import { getAllProgress } from "@/lib/progress";
import { readWatchlist } from "@/lib/watchlist";
import { loadSettings } from "@/lib/settings";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

type Stage = "ask" | "thinking" | "results";

const MOODS = [
  { value: "chill", label: "Chill & cozy", desc: "Easy, low-pressure", icon: Coffee, keywords: "relaxing cozy feel-good easygoing" },
  { value: "exciting", label: "Exciting", desc: "Adrenaline and twists", icon: Zap, keywords: "exciting thrilling action suspense" },
  { value: "emotional", label: "Emotional", desc: "Feel something real", icon: Heart, keywords: "emotional heartfelt drama sad beautiful" },
  { value: "funny", label: "Funny", desc: "Just make me laugh", icon: Laugh, keywords: "funny comedy hilarious lighthearted" },
  { value: "dark", label: "Dark & gritty", desc: "Noir, crime, unease", icon: Moon, keywords: "dark crime thriller gritty noir" },
] as const;

const LENGTHS = [
  { value: "any", label: "Any length", keywords: "" },
  { value: "short", label: "Short & sharp", keywords: "short quick under 100 minutes" },
  { value: "standard", label: "Standard", keywords: "" },
  { value: "long", label: "Long & epic", keywords: "epic long saga" },
] as const;

interface Personal {
  topGenres: string[];
  historyCount: number;
  listCount: number;
  highRatedCount: number;
}

export function ForYouClient({ films, initialQuery }: { films: Film[]; initialQuery: string }) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("ask");
  const [step, setStep] = useState(0);
  const [text, setText] = useState(initialQuery);
  const [mood, setMood] = useState<string | null>(null);
  const [genre, setGenre] = useState<string | null>(null);
  const [length, setLength] = useState<string>("any");
  const [personal, setPersonal] = useState<Personal>({ topGenres: [], historyCount: 0, listCount: 0, highRatedCount: 0 });
  const [results, setResults] = useState<Film[] | null>(null);
  const [revealed, setRevealed] = useState(0);
  const fetchStarted = useRef(false);

  // Personal taste signals from this device (history, list, star ratings).
  useEffect(() => {
    const genreCounts = new Map<string, number>();
    const bump = (slug: string, weight: number) => {
      const film = films.find((f) => f.slug === slug);
      film?.genres.forEach((g) => genreCounts.set(g, (genreCounts.get(g) ?? 0) + weight));
    };
    const history = getAllProgress();
    const historySlugs = Object.keys(history);
    historySlugs.forEach((s) => bump(s, 2));
    const list = readWatchlist();
    list.forEach((s) => bump(s, 1));
    let highRatedCount = 0;
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i) ?? "";
        if (!key.startsWith("nocturne-rating-")) continue;
        const value = Number(window.localStorage.getItem(key) ?? 0);
        if (value >= 8) {
          highRatedCount += 1;
          bump(key.replace("nocturne-rating-", ""), 2);
        }
      }
    } catch {
      // ignore
    }
    const topGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g);
    setPersonal({ topGenres, historyCount: historySlugs.length, listCount: list.length, highRatedCount });
  }, [films]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") router.push("/discover");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  const genreOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const film of films) for (const g of film.genres) counts.set(g, (counts.get(g) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([g]) => g);
  }, [films]);

  const composedQuery = useMemo(() => {
    const moodDef = MOODS.find((m) => m.value === mood);
    const lengthDef = LENGTHS.find((l) => l.value === length);
    return [text, moodDef?.keywords ?? "", genre && genre !== "Any genre" ? genre : "", lengthDef?.keywords ?? ""]
      .filter(Boolean)
      .join(" ")
      .trim();
  }, [text, mood, genre, length]);

  const planSentence = useMemo(() => {
    const moodAdj: Record<string, string> = {
      chill: "Cozy and easygoing",
      exciting: "High-energy and thrilling",
      emotional: "Emotional and heartfelt",
      funny: "Light and funny",
      dark: "Dark and gritty",
    };
    const head = mood ? (moodAdj[mood] ?? "Hand-picked") : "Hand-picked for tonight";
    const genrePart = genre && genre !== "Any genre" ? ` ${genre.toLowerCase()}` : "";
    const lengthPart = length === "short" ? " — short and sharp" : length === "long" ? " — long, epic and unhurried" : "";
    const textPart = text.trim() ? `, built around “${text.trim().slice(0, 60)}${text.trim().length > 60 ? "…" : ""}”` : "";
    return `${head}${genrePart} pick${lengthPart}${textPart}.`;
  }, [mood, genre, length, text]);

  const messages = useMemo(() => {
    const list: string[] = [];
    if (text.trim()) list.push(`Reading your description — “${text.trim().slice(0, 56)}${text.trim().length > 56 ? "…" : ""}”`);
    list.push(`Rephrasing it: ${planSentence}`);
    if (personal.historyCount > 0) {
      list.push(
        `Checking your watch history${personal.topGenres.length ? ` — ${personal.topGenres.join(" & ")} keeps coming up` : ""}`,
      );
    }
    if (personal.highRatedCount > 0) list.push(`Looking at your ${personal.highRatedCount} top star ratings`);
    list.push("Scanning our servers for matches");
    list.push("Ranking tonight's picks by taste and rating");
    return list;
  }, [text, planSentence, personal]);

  const startThinking = () => {
    setStage("thinking");
    setRevealed(0);
    fetchStarted.current = false;
  };

  // Thinking sequence: reveal messages one by one; fetch runs in parallel.
  useEffect(() => {
    if (stage !== "thinking") return;
    if (!fetchStarted.current) {
      fetchStarted.current = true;
      const local = aiMatchFilms(films, composedQuery, 18);
      fetch("/api/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(loadSettings().geminiKey ? { "x-gemini-key": loadSettings().geminiKey } : {}),
        },
        body: JSON.stringify({ query: composedQuery || "popular movies" }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
        .then((data) => {
          const remote = (data.results ?? []) as Film[];
          const merged = [...remote];
          for (const f of local) if (!merged.some((x) => x.slug === f.slug)) merged.push(f);
          setResults(merged.slice(0, 24));
        })
        .catch(() => setResults(local));
    }
    const id = window.setInterval(() => {
      setRevealed((n) => Math.min(n + 1, messages.length));
    }, 650);
    return () => window.clearInterval(id);
  }, [stage, films, composedQuery, messages.length]);

  useEffect(() => {
    if (stage !== "thinking") return;
    if (revealed >= messages.length && results) {
      const id = window.setTimeout(() => setStage("results"), 450);
      return () => window.clearTimeout(id);
    }
  }, [stage, revealed, messages.length, results]);

  const reset = () => {
    setStage("ask");
    setStep(0);
    setResults(null);
    fetchStarted.current = false;
  };

  const optionBtn = (active: boolean) =>
    cn(
      "rounded-2xl border px-4 py-3.5 text-left transition duration-200 active:scale-[0.98]",
      active
        ? "border-white bg-white text-black"
        : "border-white/12 bg-white/[0.04] text-white hover:border-white/35 hover:bg-white/[0.07]",
    );

  return (
    <div className="fade-up fixed inset-0 z-[80] overflow-y-auto bg-black text-white">
      <div aria-hidden className="pointer-events-none fixed -top-32 left-1/2 h-96 w-[640px] -translate-x-1/2 rounded-[10px] bg-sky-500/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none fixed -bottom-40 right-[10%] h-80 w-80 rounded-[10px] bg-violet-600/10 blur-3xl" />

      <div className="relative mx-auto flex min-h-full w-full max-w-[1100px] flex-col px-5 pb-20 pt-6 sm:px-8">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-[15px] font-semibold">
            <Rocket size={18} className="fill-white text-white" aria-hidden />
            Amovies<span className="text-sky-300">.</span>
            <span className="ml-1 inline-flex items-center gap-1.5 rounded-[10px] border border-white/12 bg-white/[0.05] px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-300">
              <Sparkles size={11} className="text-sky-300" /> For You
            </span>
          </span>
          <Link
            href="/discover"
            aria-label="Close For You"
            className="grid h-10 w-10 place-items-center rounded-[10px] border border-white/15 bg-white/[0.04] text-white/80 transition hover:border-white/40 hover:text-white active:scale-95"
          >
            <X size={17} />
          </Link>
        </div>

        {stage === "ask" && (
          <div key={step} className="search-in mx-auto flex w-full max-w-[620px] flex-1 flex-col justify-center py-16">
            <div className="mb-8 flex items-center justify-center gap-1.5" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span
                  key={i}
                  className={cn("h-1.5 rounded-[10px] transition-all duration-500", i === step ? "w-8 bg-white" : i < step ? "w-4 bg-white/50" : "w-4 bg-white/15")}
                />
              ))}
            </div>

            {step === 0 && (
              <>
                <h1 className="text-center text-[30px] font-medium leading-tight tracking-tight sm:text-[36px]">
                  What are we watching tonight?
                </h1>
                <p className="mt-3 text-center text-[14px] leading-relaxed text-neutral-400">
                  Describe a plot, a scene, or just a feeling in your own words — we&rsquo;ll take it from there.
                </p>
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  rows={3}
                  placeholder="a heist where the thief grows a conscience…"
                  aria-label="Describe what you feel like watching"
                  className="mt-6 w-full resize-none rounded-2xl border border-white/12 bg-white/[0.045] p-4 text-[15px] leading-relaxed text-white placeholder:text-neutral-500 outline-none transition focus:border-white/35"
                />
                <div className="mt-3 flex flex-wrap justify-center gap-2">
                  {["dark crime, slow burn", "a heist with a twist", "something sad and beautiful", "feel-good family night"].map((idea) => (
                    <button
                      key={idea}
                      type="button"
                      onClick={() => setText(idea)}
                      className="rounded-[10px] border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-[12.5px] text-neutral-300 transition hover:border-white/30 hover:text-white active:scale-[0.97]"
                    >
                      {idea}
                    </button>
                  ))}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2 className="text-center text-[26px] font-medium tracking-tight sm:text-[30px]">What&rsquo;s the mood?</h2>
                <p className="mt-2 text-center text-[13.5px] text-neutral-500">Pick the one that feels right tonight.</p>
                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  {MOODS.map((m) => {
                    const Icon = m.icon;
                    return (
                      <button key={m.value} type="button" onClick={() => setMood(m.value)} aria-pressed={mood === m.value} className={cn(optionBtn(mood === m.value), "flex items-center gap-3")}>
                        <Icon size={19} className={mood === m.value ? "text-black" : "text-sky-300"} />
                        <span>
                          <span className="block text-[14.5px] font-semibold">{m.label}</span>
                          <span className={cn("block text-[12px]", mood === m.value ? "text-black/60" : "text-neutral-500")}>{m.desc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-center text-[26px] font-medium tracking-tight sm:text-[30px]">Any genre in mind?</h2>
                <p className="mt-2 text-center text-[13.5px] text-neutral-500">Optional — we can mix it up if you&rsquo;re unsure.</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  {["Any genre", ...genreOptions].map((g) => {
                    const active = (genre ?? "Any genre") === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGenre(g)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-[10px] border px-4 py-2 text-[13.5px] font-medium transition duration-200 active:scale-[0.97]",
                          active
                            ? "border-white bg-white text-black"
                            : "border-white/12 bg-white/[0.04] text-neutral-300 hover:border-white/30 hover:text-white",
                        )}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-center text-[26px] font-medium tracking-tight sm:text-[30px]">How long is tonight?</h2>
                <p className="mt-2 text-center text-[13.5px] text-neutral-500">We&rsquo;ll size the picks to your evening.</p>
                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  {LENGTHS.map((l) => (
                    <button key={l.value} type="button" onClick={() => setLength(l.value)} aria-pressed={length === l.value} className={optionBtn(length === l.value)}>
                      <span className="block text-[14.5px] font-semibold">{l.label}</span>
                      <span className={cn("mt-0.5 block text-[12px]", length === l.value ? "text-black/60" : "text-neutral-500")}>
                        {l.value === "any" ? "Surprise me" : l.value === "short" ? "Under ~100 min" : l.value === "long" ? "150+ min epics" : "A comfortable runtime"}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="mt-9 flex items-center justify-between gap-3">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => setStep(step - 1)}
                  aria-label="Previous step"
                  title="Previous step"
                  className="grid h-11 w-11 place-items-center rounded-full border border-white/15 text-neutral-300 transition hover:border-white/35 hover:text-white active:scale-[0.97]"
                >
                  <ArrowLeft size={15} />
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                {step < 3 ? (
                  <button type="button" onClick={() => setStep(step + 1)} className="text-[13px] font-medium text-neutral-500 transition hover:text-white">
                    Skip
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={() => (step < 3 ? setStep(step + 1) : startThinking())}
                  className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-white px-6 text-[14px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98]"
                >
                  {step < 3 ? (
                    <>
                      Continue <ArrowRight size={15} />
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} /> Find my movies
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {stage === "thinking" && (
          <div className="mx-auto flex w-full max-w-[520px] flex-1 flex-col items-center justify-center py-16">
            <div className="relative grid h-36 w-36 place-items-center" aria-hidden>
              <span className="absolute inset-0 animate-pulse rounded-[10px] bg-sky-500/25 blur-2xl" style={{ animationDuration: "2.4s" }} />
              <span className="absolute inset-3 animate-pulse rounded-[10px] bg-violet-500/20 blur-xl" style={{ animationDuration: "3.2s" }} />
              <span className="glass-surface relative grid h-20 w-20 place-items-center rounded-[10px] text-sky-300">
                <Sparkles size={30} className="animate-pulse" />
              </span>
            </div>
            <h2 className="mt-8 text-center text-[22px] font-medium tracking-tight text-white">Finding your tonight-movie…</h2>
            <ul className="mt-8 w-full space-y-3" aria-live="polite">
              {messages.slice(0, revealed).map((msg, i) => {
                const done = i < revealed - 1 || revealed >= messages.length;
                return (
                  <li key={i} className="fade-up flex items-start gap-2.5 text-[14px] leading-snug text-neutral-300">
                    {done ? (
                      <Check size={16} className="mt-0.5 shrink-0 text-emerald-400" />
                    ) : (
                      <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin text-sky-300" />
                    )}
                    <span className={done ? undefined : "text-white"}>{msg}</span>
                  </li>
                );
              })}
            </ul>
            <div className="mt-8 h-1 w-full max-w-[320px] overflow-hidden rounded-[10px] bg-white/[0.08]" aria-hidden>
              <div
                className="h-full rounded-[10px] bg-gradient-to-r from-sky-400 to-violet-400 transition-all duration-500"
                style={{ width: `${Math.round((revealed / Math.max(1, messages.length)) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {stage === "results" && (
          <div className="search-in py-10">
            <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-sky-300">
              <Sparkles size={13} /> Made for tonight
            </p>
            <h2 className="mt-2 text-[28px] font-medium tracking-tight text-white sm:text-[34px]">Here&rsquo;s your plan</h2>
            <div className="mt-4 max-w-2xl rounded-2xl border border-white/[0.09] bg-white/[0.03] p-5">
              <p className="text-[15px] leading-relaxed text-neutral-200">{planSentence}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {[mood ? MOODS.find((m) => m.value === mood)?.label : null, genre && genre !== "Any genre" ? genre : null, LENGTHS.find((l) => l.value === length)?.label]
                  .filter(Boolean)
                  .map((chip) => (
                    <span key={chip as string} className="rounded-[10px] border border-white/12 bg-white/[0.05] px-3 py-1 text-[11.5px] font-medium text-neutral-300">
                      {chip}
                    </span>
                  ))}
                {personal.topGenres.length > 0 ? (
                  <span className="rounded-[10px] border border-sky-300/25 bg-sky-400/10 px-3 py-1 text-[11.5px] font-medium text-sky-200">
                    Tuned to your {personal.topGenres[0]} streak
                  </span>
                ) : null}
              </div>
            </div>

            {(results ?? []).length === 0 ? (
              <p className="mt-10 text-center text-[14px] text-neutral-400">
                Nothing matched that exact mix yet — try widening the mood or genre and run it again.
              </p>
            ) : (
              <div className="mt-8 grid grid-cols-2 gap-x-3.5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
                {(results ?? []).map((film) => (
                  <FilmCard key={film.slug} film={film} />
                ))}
              </div>
            )}

            <div className="mt-10 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={reset}
                className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-white px-6 text-[14px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98]"
              >
                <RotateCcw size={15} /> Start over
              </button>
              <Link
                href="/discover"
                className="inline-flex h-11 items-center rounded-[10px] border border-white/15 px-6 text-[14px] font-medium text-neutral-200 transition hover:border-white/40 hover:text-white"
              >
                Browse everything
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
