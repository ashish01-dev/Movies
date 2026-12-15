export interface ProgressEntry {
  /** Current playhead, in seconds. */
  t: number;
  /** Duration, in seconds. */
  d: number;
  /** Last updated, epoch ms. */
  at: number;
  /** Season/episode this position belongs to (series only). */
  season?: number;
  episode?: number;
}

const KEY = "nocturne:progress:v1";
export const PROGRESS_EVENT = "nocturne:progress";

function readAll(): Record<string, ProgressEntry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ProgressEntry>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeAll(value: Record<string, ProgressEntry>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Storage full or blocked — playback should never break over this.
  }
  window.dispatchEvent(new Event(PROGRESS_EVENT));
}

export function getAllProgress() {
  return readAll();
}

export function getProgress(slug: string): ProgressEntry | null {
  return readAll()[slug] ?? null;
}

export function saveProgress(slug: string, time: number, duration: number, season?: number, episode?: number) {
  if (!Number.isFinite(time) || !Number.isFinite(duration) || duration <= 0) return;
  if (time < 5) return;

  const ratio = time / duration;
  const all = readAll();

  if (ratio >= 0.98 || ratio <= 0.01) {
    delete all[slug];
  } else {
    const prev = all[slug];
    all[slug] = {
      t: Math.floor(time),
      d: Math.floor(duration),
      at: Date.now(),
      season: season ?? prev?.season,
      episode: episode ?? prev?.episode,
    };
  }

  writeAll(all);
}

export function clearProgress(slug: string) {
  const all = readAll();
  if (!(slug in all)) return;
  delete all[slug];
  writeAll(all);
}
