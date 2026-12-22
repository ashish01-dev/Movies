"use client";

import { useEffect, useRef } from "react";
import { useSettings } from "@/lib/settings";

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  alpha: number;
}

/**
 * Subtle falling snow (ShuttleTV-style seasonal effect).
 * One lightweight canvas, capped flakes, paused when the tab is hidden,
 * and fully off when Reduce Motion is on (Settings → Appearance → Snowfall).
 */
export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const settings = useSettings();

  const seasonalOff = settings.seasonalTheme === "Off";
  const enabled = settings.snowfall && !seasonalOff;

  useEffect(() => {
    if (!enabled || settings.reduceMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let running = true;
    let last = 0;
    let flakes: Flake[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Fewer flakes, half the frame rate — same calm drift at a fraction
      // of the paint cost on low-end devices.
      const count = Math.min(58, Math.max(22, Math.floor(window.innerWidth / 26)));
      flakes = Array.from({ length: count }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 0.6 + Math.random() * 1.7,
        speed: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.55,
      }));
    };

    const tick = (now: number) => {
      if (!running) return;
      raf = requestAnimationFrame(tick);
      if (now - last < 33) return;
      last = now;
      const w = window.innerWidth;
      const h = window.innerHeight;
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
        ctx.fillStyle = `rgba(255,255,255,${flake.alpha})`;
        ctx.fill();
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    resize();
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled, settings.reduceMotion]);

  if (!enabled || settings.reduceMotion) return null;
  return <canvas ref={canvasRef} aria-hidden className="snow-canvas pointer-events-none fixed inset-0 z-[35]" />;
}
