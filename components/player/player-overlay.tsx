"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Play, X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/format";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { recordClick } from "@/lib/clicks";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import {
  DEFAULT_EMBED_SOURCE,
  EMBED_SOURCES,
  isTmdbFilmSlug,
  type EmbedSourceId,
} from "@/lib/embeds";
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

/**
 * In-screen player: Play anywhere (hero, cards, modal, detail page) opens
 * this fullscreen overlay instead of navigating. For TMDB titles a quick
 * source chooser appears first (Vidrift default, plus verified embed
 * fallbacks); open-cinema shorts stream straight into the
 * built-in player shell. The screen is the video only — no chrome of ours.
 * Opening it closes whatever was open (e.g. the Media Details modal).
 * The /watch/[slug] route still works for direct links.
 */
export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [film, setFilm] = useState<Film | null>(null);
  const [source, setSource] = useState<EmbedSourceId>(DEFAULT_EMBED_SOURCE);
  const [selection, setSelection] = useState<PlaySelection>({});
  const [pending, setPending] = useState<{ film: Film; selection: PlaySelection } | null>(null);
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);
  const activeRef = useRef(false);
  const hasHistoryEntryRef = useRef(false);
  const closingFromPopRef = useRef(false);

  const start = useCallback((next: Film, sel: PlaySelection, nextSource: EmbedSourceId) => {
    window.clearTimeout(timerRef.current);
    setClosing(false);
    setSelection(sel);
    setSource(nextSource);
    setFilm(next);
  }, []);

  const openPlayer = useCallback(
    (next: Film, sel?: PlaySelection) => {
      window.clearTimeout(timerRef.current);
      setClosing(false);
      recordClick(next.slug);
      closingFromPopRef.current = false;
      if (!activeRef.current) {
        window.history.pushState(
          { ...(window.history.state ?? {}), amoviesPlayerOverlay: true },
          "",
          window.location.href,
        );
        hasHistoryEntryRef.current = true;
      }
      activeRef.current = true;
      // TMDB titles play through the multi-source embed layer — let the
      // viewer pick a source (Vidrift is preselected as the default).
      if (isTmdbFilmSlug(next.slug)) {
        setPending({ film: next, selection: sel ?? {} });
        return;
      }
      start(next, sel ?? {}, DEFAULT_EMBED_SOURCE);
    },
    [start],
  );

  const close = useCallback(() => {
    if (!activeRef.current) return;
    if (hasHistoryEntryRef.current && !closingFromPopRef.current) {
      closingFromPopRef.current = true;
      window.history.back();
      return;
    }
    activeRef.current = false;
    hasHistoryEntryRef.current = false;
    closingFromPopRef.current = false;
    setPending(null);
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      setFilm(null);
      setClosing(false);
    }, 300);
  }, []);

  const cancelPending = useCallback(() => close(), [close]);

  useEffect(() => {
    const onPopState = () => {
      if (!activeRef.current) return;
      closingFromPopRef.current = true;
      hasHistoryEntryRef.current = false;
      activeRef.current = false;
      setPending(null);
      setClosing(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setFilm(null);
        setClosing(false);
        closingFromPopRef.current = false;
      }, 300);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => {
    if (!film && !pending) return;
    lockScroll();
    document.documentElement.classList.add("player-open");
    return () => {
      unlockScroll();
      document.documentElement.classList.remove("player-open");
    };
  }, [film, pending]);

  useEffect(() => {
    if (!film && !pending) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [film, pending, close]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const value = useMemo(() => ({ openPlayer }), [openPlayer]);
  const isTmdb = film ? isTmdbFilmSlug(film.slug) : false;
  const season = selection.season ?? 1;
  const episode = selection.episode ?? 1;

  return (
    <PlayerContext.Provider value={value}>
      {children}
      {pending ? (
        <SourceChooser
          film={pending.film}
          selection={pending.selection}
          onPick={(picked) => {
            const chosen = pending;
            setPending(null);
            start(chosen.film, chosen.selection, picked);
          }}
          onClose={cancelPending}
        />
      ) : null}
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
          <div className="relative h-full w-full" key={`${film.slug}-${season}-${episode}-${source}`}>
            {isTmdb ? (
              <VidriftFrame
                film={film}
                season={season}
                episode={episode}
                source={source}
                onExit={close}
                onFallback={() => {
                  setFilm(null);
                  setPending({ film, selection });
                }}
              />
            ) : (
              <PlayerShell film={film} next={null} onClose={close} />
            )}
          </div>
        </div>
      ) : null}
    </PlayerContext.Provider>
  );
}

/** Pre-play source chooser for TMDB titles — Vidrift is the default. */
function SourceChooser({
  film,
  selection,
  onPick,
  onClose,
}: {
  film: Film;
  selection: PlaySelection;
  onPick: (source: EmbedSourceId) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);
  const isSeries = film.contentKind === "series";
  const season = selection.season ?? 1;
  const episode = selection.episode ?? 1;
  const backdrop = film.backdrop ?? film.poster;

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-[120] flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Choose a source for ${film.title}`}
      tabIndex={-1}
    >
      <button
        type="button"
        aria-label="Close source picker"
        data-dialog-dismiss
        onClick={onClose}
        className="modal-backdrop-in absolute inset-0 cursor-default bg-black/80 backdrop-blur-sm"
      />
      <div className="source-sheet media-sheet relative w-full max-w-[560px] overflow-hidden rounded-t-[22px] border border-white/10 bg-[#09090b] shadow-[0_40px_120px_rgba(0,0,0,0.85)] sm:rounded-[22px]">
        <div className="relative h-28 overflow-hidden sm:h-32">
          <Image
            src={backdrop}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 560px"
            quality={70}
            className="object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/45 to-black/20" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-[10px] bg-black/65 text-white transition hover:bg-black/85 active:scale-95"
          >
            <X size={17} />
          </button>
          <div className="absolute inset-x-0 bottom-0 px-5 pb-4 sm:px-6">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/65">
              Choose a source
            </p>
            <h2 className="mt-0.5 truncate text-[20px] font-semibold tracking-tight text-white">{film.title}</h2>
            <p className="text-[12.5px] text-white/70">
              {isSeries ? `Season ${season} · Episode ${episode}` : `${film.year} · Movie`}
            </p>
          </div>
        </div>

        <div className="no-scrollbar max-h-[56vh] space-y-1.5 overflow-y-auto p-3 sm:max-h-[min(580px,calc(100dvh-190px))] sm:p-4">
          {EMBED_SOURCES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onPick(item.id)}
              className={cn(
                "group flex w-full items-center gap-3 rounded-xl border p-3 text-left transition duration-150 active:scale-[0.985]",
                item.default
                  ? "border-white/30 bg-white/[0.08] hover:border-white/50 hover:bg-white/[0.13]"
                  : "border-white/[0.07] bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.06]",
              )}
            >
              <span
                className={cn(
                  "grid h-10 w-10 shrink-0 place-items-center rounded-[10px] text-[15px] font-bold",
                  item.default
                    ? "bg-white text-black"
                    : "bg-white/10 text-white/80 group-hover:bg-white/15",
                )}
                aria-hidden
              >
                {item.name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-[14.5px] font-semibold text-white">
                  {item.name}
                  {item.default ? (
                    <span className="rounded-full bg-sky-300 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-black">
                      Default
                    </span>
                  ) : null}
                </span>
                <span className="mt-0.5 block truncate text-[12px] text-white/65">{item.hint}</span>
              </span>
              <Play
                size={15}
                className={cn(
                  "shrink-0 transition",
                  item.default ? "fill-white text-white" : "text-white/35 group-hover:text-white",
                )}
              />
            </button>
          ))}
          <p className="px-1 pt-1.5 text-[11px] leading-relaxed text-white/60">
            Vidrift is the default player and is ad-free. Backup sources are third-party players; Pop-ups are blocked where the player allows it.
          </p>
        </div>
      </div>
    </div>
  );
}
