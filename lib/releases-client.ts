import type { Film } from "@/lib/types";

export interface ReleasesPayload {
  hero: Film[];
  newReleases: Film[];
}

let inflight: Promise<ReleasesPayload> | null = null;

/**
 * One shared request for the live hero + Newly released rows. Both the
 * hero and the row call this on mount, so the network is hit once.
 */
export function loadReleases(): Promise<ReleasesPayload> {
  if (!inflight) {
    inflight = fetch("/api/releases")
      .then((res): Promise<Partial<ReleasesPayload>> => (res.ok ? res.json() : Promise.resolve({})))
      .then((data) => ({ hero: data.hero ?? [], newReleases: data.newReleases ?? [] }))
      .catch(() => {
        inflight = null;
        return { hero: [], newReleases: [] };
      });
  }
  return inflight;
}
