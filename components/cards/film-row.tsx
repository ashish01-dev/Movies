"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import type { Film } from "@/lib/types";

/**
 * Horizontal poster rail, ShuttleTV-style: 24px semibold heading,
 * quiet "View all" link, snap scrolling with subtle arrow buttons.
 */
export function FilmRow({
  title,
  films,
  href,
  progressBySlug,
  priorityCount = 0,
  brandTitle = false,
}: {
  eyebrow?: string;
  title: string;
  films: Film[];
  href?: string;
  progressBySlug?: Record<string, number>;
  priorityCount?: number;
  brandTitle?: boolean;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canBack, setCanBack] = useState(false);
  const [canForward, setCanForward] = useState(false);

  const update = useCallback(() => {
    const element = scrollerRef.current;
    if (!element) return;
    setCanBack(element.scrollLeft > 8);
    setCanForward(element.scrollLeft + element.clientWidth < element.scrollWidth - 8);
  }, []);

  useEffect(() => {
    update();
    const element = scrollerRef.current;
    if (!element) return;
    const observer = new ResizeObserver(update);
    observer.observe(element);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [update, films.length]);

  // Rows are static: no mouse-wheel hijacking. Navigate with the side
  // arrows (or swipe on touch).

  const scroll = (direction: -1 | 1) => {
    const element = scrollerRef.current;
    if (!element) return;
    element.scrollBy({ left: direction * element.clientWidth * 0.85, behavior: "smooth" });
  };

  if (films.length === 0) return null;

  return (
    <section className="group/row overflow-x-clip">
      <div className="shell flex items-baseline justify-between gap-6">
        <h2 className="text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">{title}</h2>
        {href ? (
          <Link
            href={href}
            className="group/link inline-flex shrink-0 items-center gap-0.5 text-[13px] font-medium text-white/55 transition-colors hover:text-white"
          >
            View all
            <ChevronRight size={15} className="transition-transform duration-200 group-hover/link:translate-x-0.5" />
          </Link>
        ) : null}
      </div>

      <div className="relative mx-auto mt-4 max-w-[1600px]">
        <div
          ref={scrollerRef}
          onScroll={update}
          className="no-scrollbar flex gap-2.5 overflow-x-auto px-5 pb-2 pt-1 sm:gap-3 sm:px-8 lg:px-12"
        >
          {films.map((film, index) => (
            <div key={film.slug} className="w-[132px] shrink-0 snap-start sm:w-[164px] lg:w-[184px]">
              <FilmCard
                film={film}
                priority={index < priorityCount}
                progress={progressBySlug?.[film.slug]}
                brandTitle={brandTitle}
              />
            </div>
          ))}
        </div>

        {canBack ? (
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label={`Scroll ${title} backward`}
            className="absolute left-3 top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-[10px] border border-white/15 bg-black/70 text-white opacity-70 backdrop-blur transition duration-200 hover:bg-black hover:opacity-100 focus-visible:opacity-100 md:grid"
          >
            <ChevronLeft size={18} />
          </button>
        ) : null}
        {canForward ? (
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label={`Scroll ${title} forward`}
            className="absolute right-3 top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-[10px] border border-white/15 bg-black/70 text-white opacity-70 backdrop-blur transition duration-200 hover:bg-black hover:opacity-100 focus-visible:opacity-100 md:grid"
          >
            <ChevronRight size={18} />
          </button>
        ) : null}
      </div>
    </section>
  );
}
