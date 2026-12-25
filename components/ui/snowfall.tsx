"use client";

import { useEffect, useRef, useState } from "react";
import { useSettings } from "@/lib/settings";
import { isWinterWindow } from "@/lib/seasonal";

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  color: string;
}

/**
 * Subtle falling snow (ShuttleTV-style seasonal effect).
 * One lightweight canvas, capped flakes, pre-baked colours (no per-frame
 * string allocations), DPR 1 backing store, paused when the tab is hidden,
 * a details sheet/player is open, or Reduce Motion is on.
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useSettings();
  const [winterWindow, setWinterWindow] = useState(false);
  const enabled = settings.snowfall && settings.seasonalTheme === "Auto" && winterWindow;

  useEffect(() => {
    const syncWindow = () => {
      setWinterWindow(isWinterWindow(new Date()));
    };
    syncWindow();
    window.addEventListener("focus", syncWindow);
    return () => window.removeEventListener("focus", syncWindow);
  }, []);

  useEffect(() => {
    if (!enabled || settings.reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;

    let raf = 0;
    let active = false;
    let last = 0;
    let flakes: Flake[] = [];

    const suspended = () =>
      document.hidden ||
      document.documentElement.classList.contains("player-open") ||
      document.documentElement.classList.contains("has-modal");

    const resize = () => {
      // DPR 1 keeps the full-viewport clear/fill buffer quarter-size on
      // retina screens; the flakes are soft dots so no one can tell.
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w;
      canvas.height = h;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const count = Math.min(42, Math.max(18, Math.floor(w / 34)));
      flakes = Array.from({ length: count }, () => {
        const alpha = 0.18 + Math.random() * 0.5;
        return {
          x: Math.random() * w,
          y: Math.random() * h,
          r: 0.6 + Math.random() * 1.6,
          speed: 0.25 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
          color: `rgba(255,255,255,${alpha.toFixed(2)})`,
        };
      });
    };

    const tick = (now: number) => {
      if (!active) return;
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const flake of flakes) {
        flake.y += flake.speed;
        flake.x += Math.sin(now * 0.001 + flake.phase) * 0.35;
        if (flake.y > h + 4) {
          flake.y = -4;
          flake.x = Math.random() * w;
        }
        if (flake.x > w + 4) flake.x = -4;
        if (flake.x < -4) flake.x = w + 4;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fillStyle = flake.color;
        ctx.fill();
      }
    };

    const start = () => {
      if (active || suspended() || motion.matches) return;
      active = true;
      last = 0;
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      active = false;
      cancelAnimationFrame(raf);
    };

    const sync = () => {
      if (suspended() || motion.matches) stop();
      else start();
    };

    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    resize();
    sync();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", sync);
    motion.addEventListener("change", sync);
    return () => {
      stop();
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
      motion.removeEventListener("change", sync);
    };
  }, [enabled, settings.reduceMotion]);

  if (!enabled || settings.reduceMotion) return null;
  return <canvas ref={canvasRef} aria-hidden className="snow-canvas pointer-events-none fixed inset-0 z-[35]" />;
}
