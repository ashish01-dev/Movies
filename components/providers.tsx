"use client";

import { useEffect } from "react";
import { AuthProvider } from "@/components/auth-provider";
import { MediaModalProvider } from "@/components/media-modal";
import { PlayerProvider } from "@/components/player-overlay";
import { MyListProvider } from "@/components/my-list-provider";
import { SearchProvider } from "@/components/search-provider";
import { Toaster } from "@/components/toaster";
import { useSettings } from "@/lib/settings";
import type { Film, SearchItem } from "@/lib/types";

/** Applies saved appearance settings once, globally. */
function SettingsEffects() {
  const settings = useSettings();

  useEffect(() => {
    document.documentElement.classList.toggle("reduce-motion", settings.reduceMotion);
    document.documentElement.classList.toggle("no-glass", !settings.liquidGlass);
    document.documentElement.style.setProperty("--accent", settings.accent);
  }, [settings.reduceMotion, settings.accent, settings.liquidGlass]);

  return null;
}

export function Providers({
  films,
  catalog,
  children,
}: {
  films: SearchItem[];
  catalog: Film[];
  children: React.ReactNode;
}) {
  return (
    <AuthProvider>
      <MyListProvider>
        <PlayerProvider>
          <MediaModalProvider films={catalog}>
            <SearchProvider films={films}>{children}</SearchProvider>
            <Toaster />
            <SettingsEffects />
          </MediaModalProvider>
        </PlayerProvider>
      </MyListProvider>
    </AuthProvider>
  );
}
