"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { getClickCounts } from "@/lib/clicks";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

/**
 * Top 10 rail: big outlined rank numerals sit in the left gutter beside
 * each poster's top-left corner (never painted over the artwork). Order
 * is by this device's click history (most-opened first); rating order
 * breaks ties and is the initial server-rendered order (no hydration
 * mismatch).
 */
export function RankedRow({ films, title }: { films: Film[]; eyebrow?: string; title: string }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canBack, setCanBack] = useState(false);
  const [canForward, setCanForward] = useState(false);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    setCounts(getClickCounts());
  }, []);

  const ranked = films
    .map((film, i) => ({ film, i }))
    .sort((a, b) => (counts[b.film.slug] ?? 0) - (counts[a.film.slug] ?? 0) || a.i - b.i)
    .slice(0, 10)
    .map((x) => x.film);

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanBack(el.scrollLeft > 8);
    setCanForward(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    update();
    const el = scrollerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [update, films.length]);

  // Static row: arrow buttons (or swipe) navigate, mouse wheel scrolls the page.

  const scroll = (dir: -1 | 1) =>
    scrollerRef.current?.scrollBy({ left: dir * scrollerRef.current.clientWidth * 0.8, behavior: "smooth" });

  if (films.length === 0) return null;

  return (
    <section className="group/row overflow-x-clip">
      <div className="shell">
        <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">{title}</h2>
      </div>

      <div className="relative mx-auto mt-2 max-w-[1600px]">
        <div
          ref={scrollerRef}
          onScroll={update}
          className="no-scrollbar flex items-start gap-2 overflow-x-auto overflow-y-hidden px-5 pb-4 pt-7 sm:gap-3 sm:px-8 sm:pt-8 lg:px-12 lg:pt-10"
        >
          {ranked.map((film, index) => (
            <div key={film.slug} className="group/rank relative flex shrink-0 items-start">
              {/* Numeral sits in its natural-width gutter just left of the
                  poster, top edge peeking slightly above the top-left corner
                  — never painted over the artwork. Two-digit ranks simply
                  widen their own gutter without shifting the poster grid. */}
              <span
                aria-hidden
                className={cn(
                  "rank-number pointer-events-none relative z-20 -mt-[4px] shrink-0 pr-1 text-right text-[86px] transition-opacity duration-200 sm:-mt-[6px] sm:text-[108px] lg:-mt-[8px] lg:text-[124px]",
                  index < 3 && "rank-number-brass",
                )}
              >
                {index + 1}
              </span>
              <div className="relative z-10 w-[132px] shrink-0 sm:w-[164px] lg:w-[184px]">
                <FilmCard film={film} />
              </div>
            </div>
          ))}
        </div>

        {canBack ? (
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label={`Scroll ${title} backward`}
            className="absolute left-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-[10px] border border-white/15 bg-black/70 text-white opacity-70 backdrop-blur transition duration-200 hover:bg-black hover:opacity-100 focus-visible:opacity-100 md:grid"
          >
            <ChevronLeft size={18} />
          </button>
        ) : null}
        {canForward ? (
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label={`Scroll ${title} forward`}
            className="absolute right-3 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-[10px] border border-white/15 bg-black/70 text-white opacity-70 backdrop-blur transition duration-200 hover:bg-black hover:opacity-100 focus-visible:opacity-100 md:grid"
          >
            <ChevronRight size={18} />
          </button>
        ) : null}
      </div>
    </section>
  );
}
