"use client";

import { usePathname } from "next/navigation";

/**
 * Top-edge progressive blur + fade: three stacked blur bands give a smooth
 * blur ramp under the floating header, always on for every page except the
 * fullscreen watch route. It switches off while a modal/player is open.
 */
export function ScrollBlur() {
  const pathname = usePathname();
  if (pathname.startsWith("/watch")) return null;
  return (
    <div aria-hidden className="scroll-blur">
      <div className="scroll-blur-layer scroll-blur-a" />
      <div className="scroll-blur-layer scroll-blur-b" />
      <div className="scroll-blur-layer scroll-blur-c" />
      <div className="scroll-blur-fade" />
    </div>
  );
}
