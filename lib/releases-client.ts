import type { Film, NewEpisodeRelease, PlatformRow } from "@/lib/types";

export interface ReleasesPayload {
  hero: Film[];
  newReleases: Film[];
  newEpisodes: NewEpisodeRelease[];
  trendingMovies: { today: Film[]; week: Film[] };
  trendingSeries: { today: Film[]; week: Film[] };
  providers: PlatformRow[];
}

let cached: ReleasesPayload | null = null;
let cachedAt = 0;
let inflight: Promise<ReleasesPayload> | null = null;
let restoredFromSession = false;
/** Successful payloads stay fresh for five minutes; failures retry on next mount. */
const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 9000;
const SESSION_KEY = "nocturne:releases:v1";

function normalise(data: Partial<ReleasesPayload>): ReleasesPayload {
  return {
    hero: Array.isArray(data.hero) ? data.hero : [],
    newReleases: Array.isArray(data.newReleases) ? data.newReleases : [],
    newEpisodes: Array.isArray(data.newEpisodes) ? data.newEpisodes : [],
    trendingMovies: {
      today: data.trendingMovies?.today ?? [],
      week: data.trendingMovies?.week ?? [],
    },
    trendingSeries: {
      today: data.trendingSeries?.today ?? [],
      week: data.trendingSeries?.week ?? [],
    },
    providers: Array.isArray(data.providers) ? data.providers : [],
  };
}

/** Reuse the fresh feed after a reload/return in the same browser tab. */
function restoreSessionCache() {
  if (restoredFromSession || typeof window === "undefined") return;
  restoredFromSession = true;
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw) as { at?: unknown; payload?: unknown };
    if (typeof saved.at !== "number" || Date.now() - saved.at >= CACHE_TTL_MS) return;
    if (!saved.payload || typeof saved.payload !== "object") return;
    cached = normalise(saved.payload as Partial<ReleasesPayload>);
    cachedAt = saved.at;
  } catch {
    // Storage unavailable/corrupt — fall back to the network.
  }
}

function saveSessionCache() {
  if (!cached) return;
  try {
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ at: cachedAt, payload: cached }));
  } catch {
    // Storage full/blocked — the in-memory cache still works for this page.
  }
}

/**
 * One shared request for every live TMDB homepage row (hero, Newly
 * released, New episodes, trending tabs, Top 10 by platform). Every
 * consumer calls this on mount, so the network is hit once per session;
 * successful payloads stay cached, failures reset so a later mount retries.
 */
export function loadReleases(): Promise<ReleasesPayload> {
  restoreSessionCache();
  if (cached && Date.now() - cachedAt < CACHE_TTL_MS) return Promise.resolve(cached);
  if (!inflight) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    inflight = fetch("/api/releases", {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`releases ${res.status}`);
        return res.json() as Promise<Partial<ReleasesPayload>>;
      })
      .then((data) => {
        const payload = normalise(data);
        cached = payload;
        cachedAt = Date.now();
        saveSessionCache();
        inflight = null;
        window.clearTimeout(timer);
        return payload;
      })
      .catch(() => {
        inflight = null;
        window.clearTimeout(timer);
        // Serve the last good payload (if any) on a transient failure.
        return cached ?? normalise({});
      });
  }
  return inflight;
}
