/**
 * On-device click history that powers the ranked Top 10 row: every time
 * a title is opened (card → details, Play, or the film page), its count
 * increments. The Top 10 reorders by these counts on this device,
 * falling back to rating order for ties/never-clicked titles.
 */
const KEY = "nocturne:clicks:v1";
const MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;
const MAX_ENTRIES = 600;

interface ClickEntry {
  n: number;
  at: number;
}

function readAll(): Record<string, ClickEntry> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ClickEntry>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function recordClick(slug: string): void {
  if (typeof window === "undefined" || !slug) return;
  try {
    const all = readAll();
    const now = Date.now();
    const prev = all[slug];
    all[slug] = { n: (prev?.n ?? 0) + 1, at: now };
    // Prune stale/overflow entries so storage stays small forever.
    const entries = Object.entries(all)
      .filter(([, e]) => now - e.at <= MAX_AGE_MS)
      .sort((a, b) => b[1].at - a[1].at)
      .slice(0, MAX_ENTRIES);
    window.localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // Storage blocked — ranking simply falls back to ratings.
  }
}

export function getClickCounts(): Record<string, number> {
  const all = readAll();
  const counts: Record<string, number> = {};
  for (const [slug, entry] of Object.entries(all)) counts[slug] = entry.n;
  return counts;
}
