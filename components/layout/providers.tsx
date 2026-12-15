"use client";

import { useEffect } from "react";
import { AuthProvider } from "@/components/auth/auth-provider";
import { MediaModalProvider } from "@/components/media/media-modal";
import { PlayerProvider } from "@/components/player/player-overlay";
import { MyListProvider } from "@/components/auth/my-list-provider";
import { SearchProvider } from "@/components/auth/search-provider";
import { Toaster } from "@/components/ui/toaster";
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
