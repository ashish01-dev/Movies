"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FilmCard } from "@/components/cards/film-card";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

export interface RowTab {
  id: string;
  label: string;
  /** Optional title override while this tab is active (e.g. "Top 10 on Disney+"). */
  title?: string;
  films: Film[];
  /** Small colour dot before the tab label. */
  tint?: string;
}

/**
 * Underlined section heading with selectable tabs (Today / This week,
 * platform tabs, …). Switching tabs swaps the rail in place with a quick
 * one-shot fade, no layout animation and no extra requests.
 */
export function TabbedFilmRow({
  title,
  tabs,
  href,
  priorityCount = 0,
  defaultTabId,
}: {
  title: string;
  tabs: RowTab[];
  href?: string;
  priorityCount?: number;
  defaultTabId?: string;
}) {
  const available = tabs.filter((t) => t.films.length > 0);
  const [activeId, setActiveId] = useState<string>(() => {
    if (defaultTabId && available.some((t) => t.id === defaultTabId)) return defaultTabId;
    return available[0]?.id ?? tabs[0]?.id ?? "";
  });
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [canBack, setCanBack] = useState(false);
  const [canForward, setCanForward] = useState(false);

  const active = available.find((t) => t.id === activeId) ?? available[0];

  const update = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanBack(el.scrollLeft > 8);
    setCanForward(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    if (!available.some((t) => t.id === activeId) && available[0]) setActiveId(available[0].id);
  }, [available, activeId]);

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
  }, [update, activeId, active?.films.length]);

  const selectTab = (id: string) => {
    setActiveId(id);
    scrollerRef.current?.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    setCanBack(false);
  };

  const scroll = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  if (!active) return null;
  const heading = active.title ?? title;

  return (
    <section className="group/row overflow-x-clip" aria-label={heading}>
      <div className="shell flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
            {heading}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label={`${title} options`}
            className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-white/10 bg-black/25 p-1 backdrop-blur-md"
          >
            {tabs.map((tab) => {
              if (tab.films.length === 0) return null;
              const selected = tab.id === active.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectTab(tab.id)}
                  className={cn(
                    "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition duration-200 active:scale-[0.96]",
                    selected ? "bg-white text-black shadow" : "text-white/70 hover:bg-white/10 hover:text-white",
                  )}
                >
                  {tab.tint ? (
                    <span
                      aria-hidden
                      className="h-2 w-2 rounded-full"
                      style={{ background: tab.tint }}
                    />
                  ) : null}
                  {tab.label}
                </button>
              );
            })}
          </div>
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
      </div>

      <div className="relative mx-auto mt-4 max-w-[1600px]">
        <div
          key={active.id}
          ref={scrollerRef}
          onScroll={update}
          className="row-swap no-scrollbar flex gap-2.5 overflow-x-auto px-5 pb-2 pt-1 sm:gap-3 sm:px-8 lg:px-12"
        >
          {active.films.map((film, index) => (
            <div key={`${active.id}-${film.slug}`} className="w-[132px] shrink-0 snap-start sm:w-[164px] lg:w-[184px]">
              <FilmCard film={film} priority={index < priorityCount} />
            </div>
          ))}
        </div>

        {canBack ? (
          <button
            type="button"
            onClick={() => scroll(-1)}
            aria-label={`Scroll ${heading} backward`}
            className="absolute left-3 top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-[10px] border border-white/15 bg-black/70 text-white opacity-70 backdrop-blur transition duration-200 hover:bg-black hover:opacity-100 focus-visible:opacity-100 md:grid"
          >
            <ChevronLeft size={18} />
          </button>
        ) : null}
        {canForward ? (
          <button
            type="button"
            onClick={() => scroll(1)}
            aria-label={`Scroll ${heading} forward`}
            className="absolute right-3 top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-[10px] border border-white/15 bg-black/70 text-white opacity-70 backdrop-blur transition duration-200 hover:bg-black hover:opacity-100 focus-visible:opacity-100 md:grid"
          >
            <ChevronRight size={18} />
          </button>
        ) : null}
      </div>
    </section>
  );
}
