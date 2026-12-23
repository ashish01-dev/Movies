"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Top-edge progressive blur + fade (ShuttleTV-style): content approaching
 * the top of the viewport softens in layered bands beneath the floating
 * header. Only two backdrop layers + one gradient, pointer-transparent,
 * and it switches fully off while a modal/player is open.
 */
export function ScrollBlur() {
  const pathname = usePathname();
  const hiddenRoute = pathname.startsWith("/watch");
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (hiddenRoute) return;
    let raf = 0;
    const measure = () => {
      raf = 0;
      setActive(window.scrollY > 18);
    };
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [hiddenRoute]);

  if (hiddenRoute) return null;
  return (
    <div aria-hidden className={active ? "scroll-blur is-active" : "scroll-blur"}>
      <div className="scroll-blur-layer scroll-blur-a" />
      <div className="scroll-blur-layer scroll-blur-b" />
      <div className="scroll-blur-fade" />
    </div>
  );
}
