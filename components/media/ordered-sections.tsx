"use client";

import { useEffect, useRef } from "react";
import { useSettings } from "@/lib/settings";

/**
 * Renders home sections in the order saved from Settings → Home Layout,
 * hiding any the user turned off. Server-rendered children are simply
 * re-ordered client-side after mount (defaults = the curated order).
 * Sections also fade-rise into view once (subtle, IntersectionObserver).
 */
export function OrderedSections({ sections }: { sections: Array<{ id: string; node: React.ReactNode }> }) {
  const settings = useSettings();
  const containerRef = useRef<HTMLDivElement>(null);

  const order = settings.homeLayout;
  const sorted = [...sections].sort((a, b) => {
    const ai = order.findIndex((s) => s.id === a.id);
    const bi = order.findIndex((s) => s.id === b.id);
    return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
  });
  const visible = sorted.filter((s) => !order.find((o) => o.id === s.id)?.hidden);
  const visibleKey = visible.map((s) => s.id).join(",");

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    if (settings.reduceMotion) return;
    const els = [...root.querySelectorAll<HTMLElement>("[data-reveal]")];
    if (els.length === 0) return;
    els.forEach((el) => el.classList.add("reveal"));

    const revealEl = (el: HTMLElement) => el.classList.add("revealed");
    const checkRects = () => {
      for (const el of els) {
        if (el.classList.contains("revealed")) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.94) revealEl(el);
      }
    };

    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("revealed");
              io?.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.06, rootMargin: "0px 0px -6% 0px" },
      );
      els.forEach((el) => io?.observe(el));
    }

    checkRects();
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(checkRects);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // Safety net: never leave a section invisible if observers are throttled.
    const safety = window.setTimeout(checkRects, 3500);

    return () => {
      io?.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey, settings.reduceMotion]);

  return (
    <div ref={containerRef} className="flex flex-col gap-14 pb-20 pt-6 sm:gap-16 sm:pt-8">
      {visible.map((section) => (
        <div key={section.id} data-reveal className="[content-visibility:auto] [contain-intrinsic-size:auto_360px]">
          {section.node}
        </div>
      ))}
    </div>
  );
}
