/**
 * Streaming platforms featured on the homepage ("Top 10 on Disney+" etc.).
 * TMDB watch-provider ids for the US region. Shared by server queries and
 * the client tab UI, so there is a single source of truth.
 */
export interface PlatformMeta {
  id: number;
  name: string;
  /** Accent tint used for the platform tab dot / badge. */
  tint: string;
}

export const PLATFORMS: PlatformMeta[] = [
  { id: 337, name: "Disney+", tint: "#38bdf8" },
  { id: 8, name: "Netflix", tint: "#ef4444" },
  { id: 9, name: "Prime Video", tint: "#22d3ee" },
  { id: 1899, name: "Max", tint: "#a855f7" },
  { id: 350, name: "Apple TV+", tint: "#e5e7eb" },
];
