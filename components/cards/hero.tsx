"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, Info, Play, Plus, Rocket, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useMyList } from "@/components/auth/my-list-provider";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { usePlayer } from "@/components/player/player-overlay";
import { RatingChips } from "@/components/media/rating-chip";
import { toast } from "@/lib/toast";
import { backdropOf, getRatings, hasRatings } from "@/lib/ratings";
import { cn, formatRuntime } from "@/lib/format";
import type { Film } from "@/lib/types";

const AUTO_ADVANCE_MS = 9000;

/** Full-resolution TMDB backdrop for the hero (optimizer still sizes it per device). */
function heroBackdrop(film: Film): string {
  return backdropOf(film);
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
  const [noticeOff, setNoticeOff] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);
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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => setIndex((c) => (c + 1) % films.length), AUTO_ADVANCE_MS);
    return () => window.clearTimeout(timer);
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

  if (!film) return null;
  const heroLogo = film.logo ?? logoOverrides[film.slug];

  const select = (next: number) => setIndex(((next % films.length) + films.length) % films.length);
  const isSeries = film.contentKind === "series";
  const inList = hydrated && has(film.slug);
  const rank = film.heroRank;

  const toggleList = () => {
    toggle(film.slug);
    toast(inList ? "Removed from My List" : "Added to My List", { description: film.title });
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
        <div className="relative isolate mx-auto flex h-[calc(85svh-74px)] min-h-[540px] w-full max-w-[1680px] flex-col justify-end overflow-hidden rounded-[24px] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] sm:h-[calc(85svh-80px)] sm:rounded-[26px]">
          <div className="absolute inset-0">
            <div className="hero-media-mask hero-media-scroll absolute inset-0">
              <Image
                key={film.slug}
                src={heroBackdrop(film)}
                alt=""
                fill
                priority={index === 0}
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
                  sizes="100vw"
                  aria-hidden
                  className="pointer-events-none absolute inset-0 object-cover object-[50%_22%] opacity-0!"
                />
              ) : null}
            </div>
            <div className="hero-wash pointer-events-none absolute inset-0" />
          </div>

          {!noticeOff ? (
            <div className="absolute bottom-6 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-3 rounded-[10px] border border-white/[0.14] bg-black/60 py-2.5 pl-5 pr-3 text-[13px] text-white/85 backdrop-blur-xl xl:flex">
              <Rocket size={15} className="fill-white text-white" aria-hidden />
              <span>
                <strong className="font-semibold text-white">Demo catalog</strong> — connect your streaming server to go live
              </span>
              <button
                type="button"
                onClick={() => setNoticeOff(true)}
                aria-label="Dismiss notice"
                className="grid h-7 w-7 place-items-center rounded-[10px] text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          ) : null}

          <div className="shell hero-copy-scroll relative z-10 w-full pb-7 pt-20 sm:pb-12 sm:pt-32">
            <div key={film.slug} className="fade-up max-w-[min(560px,46vw)] max-sm:max-w-none">
              <h1 className="sr-only">{film.title}</h1>
              {typeof rank === "number" && rank <= 10 ? (
                <div className="mb-4 flex items-center gap-2.5 text-white [text-shadow:0_1px_10px_rgba(0,0,0,0.7)]">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[5px] bg-[#e50914] text-center text-[8px] font-extrabold uppercase leading-[0.95] tracking-[0.04em]">
                    Top
                    <br />
                    10
                  </span>
                  <span className="text-[13px] font-semibold">#{rank} trending today</span>
                </div>
              ) : null}
              {heroLogo ? (
                <div className="relative h-[64px] w-[min(420px,60vw)] sm:h-[92px] lg:h-[112px]" aria-hidden>
                  <Image
                    src={heroLogo}
                    alt=""
                    fill
                    priority={index === 0}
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
                  <>
                    <RatingChips film={film} />
                    <span aria-hidden className="text-white/40">•</span>
                  </>
                ) : null}
                <span className="text-[13px] font-semibold text-white">{film.year}</span>
                <span aria-hidden className="text-white/40">•</span>
                <span className="text-[13px] font-semibold text-white">
                  {isSeries ? `${film.seasons ?? 1} Season${(film.seasons ?? 1) === 1 ? "" : "s"}` : formatRuntime(film.runtime)}
                </span>
                {film.certification ? (
                  <>
                    <span aria-hidden className="text-white/40">•</span>
                    <span className="rounded-[4px] border border-white/45 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      {film.certification}
                    </span>
                  </>
                ) : null}
              </div>

              <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 text-[13.5px] font-semibold text-white/90 [text-shadow:0_2px_12px_rgba(0,0,0,0.8)]">
                {film.genres.slice(0, 4).map((g, i) => (
                  <span key={g} className="inline-flex items-center gap-2.5">
                    {i > 0 ? <span aria-hidden className="text-white/40">•</span> : null}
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
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-bold text-black transition duration-200 hover:bg-white/85 active:scale-[0.98]"
                >
                  <Play size={17} className="fill-current" />
                  {isSeries ? "Play S1 E1" : "Play"}
                </button>
                <Link
                  href={`/film/${film.slug}`}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/[0.17] px-5 text-[15px] font-bold text-white backdrop-blur-md transition duration-200 hover:border-white/50 hover:bg-white/25 active:scale-[0.98]"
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
            </div>

            {/* Segments + arrows */}
            <div className="mt-8 flex items-center justify-between gap-4 sm:mt-10">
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
                          key={`${film.slug}-${held}`}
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
                <span className="mb-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-white/55">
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
