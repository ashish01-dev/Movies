"use client";

import { useEffect, useState } from "react";

export interface HomeSectionSetting {
  id: string;
  hidden: boolean;
}

export type SeasonalTheme = "Auto" | "Off";

export interface Settings {
  quality: string;
  seekTime: number;
  autoNext: boolean;
  prioritizeServer: boolean;
  accent: string;
  hideWatched: boolean;
  spoilerMode: boolean;
  reduceMotion: boolean;
  seasonalTheme: SeasonalTheme;
  snowfall: boolean;
  episodeNotifications: boolean;
  liquidGlass: boolean;
  homeLayout: HomeSectionSetting[];
  subtitlesEnabled: boolean;
  subtitleLang: string;
  geminiKey: string;
}

export const HOME_SECTIONS: Array<{ id: string; label: string }> = [
  { id: "continue", label: "Continue Watching" },
  { id: "newly-released", label: "Newly Released" },
  { id: "new-episodes", label: "New Episodes" },
  { id: "trending-movies", label: "Trending Movies" },
  { id: "top10", label: "Top 10 on Amovies" },
  { id: "platforms", label: "Top 10 on Streaming" },
  { id: "trending-series", label: "Trending Series" },
  { id: "upcoming", label: "Upcoming Seasons" },
  { id: "certified", label: "Certified Fresh" },
  { id: "popular", label: "Popular Movies" },
  { id: "mylist", label: "My List" },
];

export const DEFAULT_SETTINGS: Settings = {
  quality: "Auto",
  seekTime: 10,
  autoNext: true,
  prioritizeServer: false,
  accent: "#a78bfa",
  hideWatched: false,
  spoilerMode: false,
  reduceMotion: false,
  seasonalTheme: "Auto",
  snowfall: false,
  episodeNotifications: true,
  liquidGlass: false,
  homeLayout: HOME_SECTIONS.map((s) => ({ id: s.id, hidden: false })),
  subtitlesEnabled: true,
  subtitleLang: "English",
  geminiKey: "",
};

const KEY = "nocturne:settings:v1";
export const SETTINGS_EVENT = "nocturne:settings";

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<Settings>;
    // Merge home-layout by id so newly added sections appear (visible) in
    // their curated position even for settings saved by older versions.
    const homeLayout = HOME_SECTIONS.map(
      (s) => parsed.homeLayout?.find((o) => o.id === s.id) ?? { id: s.id, hidden: false },
    );
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      // Older versions stored named seasonal themes, but only seasonal
      // effects are supported now. Normalize those values instead of
      // leaving a select with no matching option.
      seasonalTheme: parsed.seasonalTheme === "Off" ? "Off" : "Auto",
      homeLayout,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(next: Settings) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage unavailable — settings live in memory for this tab via event below
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

export function resetSettings() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT));
  return DEFAULT_SETTINGS;
}

export function useSettings(): Settings {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    const sync = () => setSettings(loadSettings());
    sync();
    window.addEventListener(SETTINGS_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(SETTINGS_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return settings;
}

export function updateSettings(patch: Partial<Settings>) {
  saveSettings({ ...loadSettings(), ...patch });
}
