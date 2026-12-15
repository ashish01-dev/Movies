"use client";

import dynamic from "next/dynamic";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/format";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { recordClick } from "@/lib/clicks";
import type { Film } from "@/lib/types";

// Player implementations are heavy (embed logic / custom shell) and only
// needed on an actual Play — code-split them out of the initial bundle.
const PlayerShell = dynamic(() => import("@/components/player/player-shell").then((m) => m.PlayerShell), {
  ssr: false,
});
const VidriftFrame = dynamic(() => import("@/components/player/vidrift-player").then((m) => m.VidriftFrame), {
  ssr: false,
});

export interface PlaySelection {
  season?: number;
  episode?: number;
}

const PlayerContext = createContext<{ openPlayer: (film: Film, selection?: PlaySelection) => void } | null>(null);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}

/** Local slug parse (mirrors vidrift-player) so the overlay bundle stays light. */
function isTmdbSlug(slug: string): boolean {
  return /^tmdb-(movie|series)-\d+$/.test(slug);
}

/**
 * In-screen player: Play anywhere (hero, cards, modal, detail page)
 * opens this fullscreen overlay instead of navigating. The screen is
 * the video only — no chrome of ours. Close via the player's own exit
 * arrow (Vidrift `exit=1`), the short-film player's back button, or Esc.
 * Opening it closes whatever was open (e.g. the Media Details modal).
 * The /watch/[slug] route still works for direct links.
 */
export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [film, setFilm] = useState<Film | null>(null);
  const [selection, setSelection] = useState<PlaySelection>({});
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  const openPlayer = useCallback((next: Film, sel?: PlaySelection) => {
    window.clearTimeout(timerRef.current);
    setClosing(false);
    setSelection(sel ?? {});
    setFilm(next);
    recordClick(next.slug);
  }, []);

  const close = useCallback(() => {
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      setFilm(null);
      setClosing(false);
    }, 190);
  }, []);

  useEffect(() => {
    if (!film) return;
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlockScroll();
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timerRef.current);
    };
  }, [film, close]);

  const value = useMemo(() => ({ openPlayer }), [openPlayer]);
  const isTmdb = film ? isTmdbSlug(film.slug) : false;
  const season = selection.season ?? 1;
  const episode = selection.episode ?? 1;

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {film ? (
        <div
          className={cn(
            "fixed inset-0 z-[110] bg-black transition-opacity duration-200",
            closing ? "opacity-0" : "opacity-100",
          )}
          role="dialog"
          aria-modal="true"
          aria-label={`${film.title} player`}
        >
          <div className="relative h-full w-full" key={`${film.slug}-${season}-${episode}`}>
            {isTmdb ? (
              <VidriftFrame film={film} season={season} episode={episode} onExit={close} />
            ) : (
              <PlayerShell film={film} next={null} onClose={close} />
            )}
          </div>
        </div>
      ) : null}
    </PlayerContext.Provider>
  );
}
