"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Static horizontal rail for landscape cards: no wheel hijacking —
 * navigate with the side arrow buttons (or swipe on touch).
 */
export function ScrollRow({
  title,
  href,
  children,
}: {
  title: string;
  href?: string;
  children: React.ReactNode;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canBack, setCanBack] = useState(false);
  const [canForward, setCanForward] = useState(false);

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
  }, [update]);

  const scroll = (dir: -1 | 1) =>
    scrollerRef.current?.scrollBy({ left: dir * scrollerRef.current.clientWidth * 0.85, behavior: "smooth" });

  const arrow =
    "absolute top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-[10px] border border-white/15 bg-black/70 text-white opacity-70 backdrop-blur transition duration-200 hover:bg-black hover:opacity-100 focus-visible:opacity-100 md:grid";

  return (
    <section className="group/row overflow-x-clip" aria-label={title}>
      <div className="shell flex items-baseline justify-between gap-6">
        <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">{title}</h2>
        {href ? (
          <Link
            href={href}
            className="group/link inline-flex shrink-0 items-center gap-0.5 text-[13px] font-medium text-white/70 transition-colors hover:text-white"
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
          {children}
        </div>
        {canBack ? (
          <button type="button" onClick={() => scroll(-1)} aria-label={`Scroll ${title} backward`} className={`${arrow} left-3`}>
            <ChevronLeft size={18} />
          </button>
        ) : null}
        {canForward ? (
          <button type="button" onClick={() => scroll(1)} aria-label={`Scroll ${title} forward`} className={`${arrow} right-3`}>
            <ChevronRight size={18} />
          </button>
        ) : null}
      </div>
    </section>
  );
}
