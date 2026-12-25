"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Info, Play, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMyList } from "@/components/auth/my-list-provider";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { usePlayer } from "@/components/player/player-overlay";
import { RatingChips } from "@/components/media/rating-chip";
import { toast } from "@/lib/toast";
import { loadSettings } from "@/lib/settings";
import { backdropOf, getRatings, hasRatings } from "@/lib/ratings";
import { cn, formatRuntime } from "@/lib/format";
import type { Film } from "@/lib/types";

const AUTO_ADVANCE_MS = 9000;

/** Full-resolution TMDB backdrop for the hero (optimizer still sizes it per device). */
function heroBackdrop(film: Film): string {
  return backdropOf(film);
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("reduce-motion") ||
    loadSettings().reduceMotion
  );
}

/**
 * 7movies-style boxed hero: the artwork sits in a rounded box (not
 * full-bleed) over a fixed ambient gradient that re-tints with every
 * slide. Inline scores, plain white Play pill + frosted More info +
 * circular list button, segment indicators. No canvas glass and no
 * motion library here — the backdrop crossfades with a one-shot CSS
 * animation so scrolling stays at 60fps.
 */
export function Hero({ films }: { films: Film[]; volume?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabHidden, setTabHidden] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
  const touchRef = useRef<{ x: number; y: number } | null>(null);
  // Time left on the current slide + when the running timer started, so a
  // hover pause freezes both the timer and the progress bar in place.
  const remainingRef = useRef(AUTO_ADVANCE_MS);
  const startedAtRef = useRef<number | null>(null);
  const { has, toggle, hydrated } = useMyList();
  const { openPlayer } = usePlayer();
  const film = films[index] ?? films[0];
  const held = paused || !inView || tabHidden;

  // Pause rotation + progress bar whenever the hero is scrolled out of view
  // or the tab is hidden — no timers or CSS animations ticking offscreen.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? true),
      { threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (held || films.length <= 1) return;
    if (prefersReducedMotion()) return;
    if (startedAtRef.current == null) startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      startedAtRef.current = null;
      remainingRef.current = AUTO_ADVANCE_MS;
      setIndex((c) => (c + 1) % films.length);
    }, Math.max(60, remainingRef.current));
    return () => {
      window.clearTimeout(timer);
      if (startedAtRef.current != null) {
        remainingRef.current = Math.max(
          0,
          remainingRef.current - (Date.now() - startedAtRef.current),
        );
        startedAtRef.current = null;
      }
    };
  }, [index, held, films.length]);

  useEffect(() => {
    if (index >= films.length && films.length > 0) setIndex(0);
  }, [films.length, index]);

  // Brand-title guarantee: if the current slide arrived without logo
  // artwork, fetch it on demand so the hero never settles for plain text
  // when TMDB has the title's real lettering.
  const [logoOverrides, setLogoOverrides] = useState<Record<string, string>>({});
  const currentSlug = film?.slug;
  const currentHasLogo = !!film?.logo;
  useEffect(() => {
    if (!currentSlug || currentHasLogo || !currentSlug.startsWith("tmdb-")) return;
    let alive = true;
    fetch(`/api/title/${currentSlug}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { logo?: string } | null) => {
        if (alive && json?.logo) setLogoOverrides((prev) => ({ ...prev, [currentSlug]: json.logo! }));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [currentSlug, currentHasLogo]);

  const select = (next: number) => {
    if (films.length === 0) return;
    const normalized = ((next % films.length) + films.length) % films.length;
    if (normalized === index) return;
    startedAtRef.current = null;
    remainingRef.current = AUTO_ADVANCE_MS;
    setIndex(normalized);
  };

  // Desktop keyboard: Left / Right arrows change slides while the hero is on screen.
  useEffect(() => {
    if (!inView || films.length < 2) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (
        document.documentElement.classList.contains("has-modal") ||
        document.documentElement.classList.contains("player-open") ||
        document.documentElement.classList.contains("has-sheet")
      ) {
        return;
      }
      event.preventDefault();
      const next = index + (event.key === "ArrowRight" ? 1 : -1);
      startedAtRef.current = null;
      remainingRef.current = AUTO_ADVANCE_MS;
      setIndex(((next % films.length) + films.length) % films.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inView, index, films.length]);

  if (!film) return null;
  const heroLogo = film.logo ?? logoOverrides[film.slug];

  const isSeries = film.contentKind === "series";
  const inList = hydrated && has(film.slug);
  const rank = film.heroRank;

  const toggleList = () => {
    toggle(film.slug);
    toast(inList ? "Removed from My List" : "Added to My List", { description: film.title });
  };

  const onTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    const touch = event.touches[0];
    if (touch) touchRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const onTouchEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = touchRef.current;
    touchRef.current = null;
    if (!start || films.length < 2) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Horizontal swipe only (ignore vertical page scrolls and small jitters).
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    select(index + (dx < 0 ? 1 : -1));
  };

  return (
    <>
      {/* Fixed blurred gradient behind the page — re-tints with every slide. */}
      <AmbientBackdrop src={heroBackdrop(film)} />
      <section
        ref={sectionRef}
        className="relative z-10 px-4 pt-[74px] sm:px-[4.5vw] sm:pt-[80px]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setPaused(false);
        }}
      >
        <div
          className="relative isolate mx-auto flex h-[calc(85svh-74px)] min-h-[500px] w-full max-w-[1680px] flex-col justify-end overflow-hidden rounded-[24px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] sm:h-[calc(85svh-80px)] sm:min-h-[540px] sm:rounded-[26px]"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          <div className="absolute inset-0">
            <div className="hero-media-mask hero-media-scroll absolute inset-0">
              <Image
                key={film.slug}
                src={heroBackdrop(film)}
                alt=""
                fill
                priority={index === 0}
                loading={index === 0 ? undefined : "eager"}
                quality={88}
                sizes="100vw"
                className="hero-in object-cover object-[50%_22%]"
              />
              {/* Pre-mounted next slide (transparent) so advances never flash a black frame */}
              {films.length > 1 ? (
                <Image
                  key={`next-${films[(index + 1) % films.length].slug}`}
                  src={heroBackdrop(films[(index + 1) % films.length])}
                  alt=""
                  fill
                  quality={75}
                  fetchPriority="low"
                  sizes="100vw"
                  aria-hidden
                  className="pointer-events-none absolute inset-0 object-cover object-[50%_22%] opacity-0!"
                />
              ) : null}
            </div>
            <div className="hero-wash pointer-events-none absolute inset-0" />
          </div>

          <div className="shell hero-copy-scroll relative z-10 w-full pb-7 pt-20 sm:pb-12 sm:pt-32">
            <div key={film.slug} className="fade-up max-w-[min(560px,46vw)] max-sm:max-w-none">
              <h1 className="sr-only">{film.title}</h1>
              {typeof rank === "number" && rank <= 10 ? (
                <p className="mb-4 text-[13px] font-semibold text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.7)]">
                  #{rank} trending {isSeries ? "series today" : "today"}
                </p>
              ) : null}
              {heroLogo ? (
                <div className="relative h-[64px] w-[min(420px,60vw)] sm:h-[92px] lg:h-[112px]" aria-hidden>
                  <Image
                    src={heroLogo}
                    alt=""
                    fill
                    priority={index === 0}
                    loading={index === 0 ? undefined : "eager"}
                    sizes="(max-width: 768px) 82vw, 460px"
                    className="object-contain object-left-bottom drop-shadow-[0_8px_28px_rgba(0,0,0,0.6)]"
                  />
                </div>
              ) : (
                <p aria-hidden className="max-w-[16ch] break-words text-[clamp(2.1rem,7.5vw,5rem)] font-extrabold leading-[0.95] tracking-[-0.03em] text-white [text-shadow:0_4px_30px_rgba(0,0,0,0.45)]">
                  {film.title}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
                {hasRatings(getRatings(film)) ? (
                  <span className="hero-ratings">
                    <RatingChips film={film} />
                    <span aria-hidden className="text-white/55">•</span>
                  </span>
                ) : null}
                <span className="text-[13px] font-semibold text-white">{film.year}</span>
                <span aria-hidden className="text-white/55">•</span>
                <span className="text-[13px] font-semibold text-white">
                  {isSeries ? `${film.seasons ?? 1} Season${(film.seasons ?? 1) === 1 ? "" : "s"}` : formatRuntime(film.runtime)}
                </span>
                {film.certification ? (
                  <>
                    <span aria-hidden className="text-white/55">•</span>
                    <span className="rounded-[4px] border border-white/45 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      {film.certification}
                    </span>
                  </>
                ) : null}
              </div>

              <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 text-[13.5px] font-semibold text-white/90 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
                {film.genres.slice(0, 4).map((g, i) => (
                  <span key={g} className="inline-flex items-center gap-2.5">
                    {i > 0 ? <span aria-hidden className="text-white/55">•</span> : null}
                    {g}
                  </span>
                ))}
              </p>

              <p className="mt-3 line-clamp-2 max-w-[520px] text-[14px] leading-relaxed text-white/85 [text-shadow:0_2px_16px_rgba(0,0,0,0.85)] sm:text-[15px]">
                {film.synopsis}
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => openPlayer(film)}
                  aria-label={`Play ${film.title}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-[14px] font-bold text-black transition duration-200 hover:bg-white/85 active:scale-[0.98] sm:px-6 sm:text-[15px]"
                >
                  <Play size={17} className="fill-current" />
                  {isSeries ? "Play S1 E1" : "Play"}
                </button>
                <Link
                  href={`/film/${film.slug}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/[0.17] px-4 text-[14px] font-bold text-white backdrop-blur-md transition duration-200 hover:border-white/50 hover:bg-white/25 active:scale-[0.98] sm:px-5 sm:text-[15px]"
                >
                  <Info size={17} />
                  More info
                </Link>
                <button
                  type="button"
                  onClick={toggleList}
                  aria-pressed={inList}
                  aria-label={inList ? `Remove ${film.title} from your list` : `Add ${film.title} to your list`}
                  title={inList ? "In My List" : "Add to My List"}
                  className={cn(
                    "grid h-11 w-11 place-items-center rounded-full border backdrop-blur-md transition duration-200 active:scale-95",
                    inList
                      ? "border-white bg-white text-black"
                      : "border-white/25 bg-white/[0.17] text-white hover:border-white/50 hover:bg-white/25",
                  )}
                >
                  {inList ? <Check size={18} strokeWidth={2.5} /> : <Plus size={18} strokeWidth={2.5} />}
                </button>
              </div>

              <p className="mt-3 text-[11.5px] text-white/65 sm:hidden">Swipe left or right for more titles</p>
            </div>

            {/* Segments + arrows */}
            <div className="mt-6 flex items-center justify-between gap-4 sm:mt-10">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Featured titles">
                {films.map((item, itemIndex) => {
                  const active = itemIndex === index;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      aria-label={`Show ${item.title}`}
                      onClick={() => select(itemIndex)}
                      className={cn(
                        "relative h-[3px] overflow-hidden rounded-[10px] bg-white/30 transition-all duration-300",
                        active ? "w-14" : "w-8 hover:bg-white/50",
                      )}
                    >
                      {active ? (
                        <span
                          key={film.slug}
                          className="absolute inset-y-0 left-0 origin-left bg-white"
                          style={{
                            animation: `hero-line ${AUTO_ADVANCE_MS}ms linear forwards`,
                            animationPlayState: held ? "paused" : "running",
                            width: "100%",
                          }}
                        />
                      ) : null}
                    </button>
                  );
                })}
              </div>

              <div className="hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => select(index - 1)}
                  aria-label="Previous featured title"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/35 text-white/80 backdrop-blur transition hover:border-white/50 hover:text-white"
                >
                  <ChevronLeft size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => select(index + 1)}
                  aria-label="Next featured title"
                  className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-black/35 text-white/80 backdrop-blur transition hover:border-white/50 hover:text-white"
                >
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>

            {films.length > 1 ? (
              <div className="absolute bottom-12 right-12 z-20 hidden flex-col items-end gap-2.5 xl:flex">
                <span className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/70">
                  Featured
                </span>
                {films.slice(0, 5).map((item, itemIndex) => {
                  const active = itemIndex === index;
                  return (
                    <button
                      key={item.slug}
                      type="button"
                      onClick={() => select(itemIndex)}
                      aria-label={`Show ${item.title}`}
                      aria-current={active ? "true" : undefined}
                      className={cn(
                        "relative h-[68px] w-[46px] overflow-hidden rounded-lg border shadow-[0_10px_28px_rgba(0,0,0,0.55)] transition-all duration-300",
                        active
                          ? "scale-105 border-white/90 opacity-100"
                          : "border-white/15 opacity-55 hover:scale-105 hover:opacity-100",
                      )}
                    >
                      <Image
                        src={item.poster}
                        alt=""
                        fill
                        sizes="46px"
                        quality={60}
                        className="object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
