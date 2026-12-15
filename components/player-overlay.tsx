"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { PlayerShell } from "@/components/player-shell";
import { VidriftFrame, parseTmdbSlug } from "@/components/vidrift-player";
import { cn } from "@/lib/format";
import type { Film } from "@/lib/types";

const PlayerContext = createContext<{ openPlayer: (film: Film) => void } | null>(null);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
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
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);

  const openPlayer = useCallback((next: Film) => {
    window.clearTimeout(timerRef.current);
    setClosing(false);
    setFilm(next);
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
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(timerRef.current);
    };
  }, [film, close]);

  const value = useMemo(() => ({ openPlayer }), [openPlayer]);
  const isTmdb = film ? parseTmdbSlug(film.slug) : null;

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
          <div className="relative h-full w-full" key={film.slug}>
            {isTmdb ? (
              <VidriftFrame film={film} onExit={close} />
            ) : (
              <PlayerShell film={film} next={null} onClose={close} />
            )}
          </div>
        </div>
      ) : null}
    </PlayerContext.Provider>
  );
}
