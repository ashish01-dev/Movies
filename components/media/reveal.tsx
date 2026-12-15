"use client";

import { useEffect, useRef } from "react";
import { useSettings } from "@/lib/settings";
import { cn } from "@/lib/format";

/** Fades/rises content into view once when it scrolls into the viewport. */
export function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const settings = useSettings();

  useEffect(() => {
    const el = ref.current;
    if (!el || settings.reduceMotion) return;
    el.classList.add("reveal");
    const reveal = () => el.classList.add("revealed");
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.94) {
      reveal();
      return;
    }
    let raf = 0;
    const check = () => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.94) reveal();
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(check);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const safety = window.setTimeout(reveal, 4000);
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(safety);
    };
  }, [settings.reduceMotion]);

  return (
    <div ref={ref} className={cn(className)}>
      {children}
    </div>
  );
}
