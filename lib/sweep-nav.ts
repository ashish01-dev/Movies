"use client";

/**
 * Whole-page Liquid Glass sweep transition (glass-sweep.ts):
 * a wave of colour gathers at the pressed control, crosses the screen
 * bending/blurring the old page, and the new page is there behind it.
 * The module is dynamically imported so its engine only loads when a
 * sweep is actually triggered (or warmed on hover). Falls back to a
 * plain navigation when WebGL/view-transitions are unavailable.
 */
function motionReduced(): boolean {
  return (
    document.documentElement.classList.contains("reduce-motion") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export async function sweepTo(control: HTMLElement, navigate: () => void): Promise<void> {
  // Respect Reduce Motion (Settings or OS): navigate straight away.
  if (motionReduced()) {
    navigate();
    return;
  }
  try {
    const { sweepPage, sweepFrom } = await import("@/components/liquid-glass/glass-sweep");
    const played = sweepPage({
      ...sweepFrom(control),
      work: new Promise((resolve) => window.setTimeout(resolve, 550)),
      change: navigate,
    });
    if (!played) navigate();
  } catch {
    navigate();
  }
}

/** Preload the sweep engine on hover/focus so the click feels instant. */
export function warmSweep(control: HTMLElement) {
  if (motionReduced()) return;
  void import("@/components/liquid-glass/glass-sweep")
    .then((m) => m.warmSweep(control))
    .catch(() => undefined);
}
