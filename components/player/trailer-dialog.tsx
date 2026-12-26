"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog";
import { toast } from "@/lib/toast";
import { backdropOf } from "@/lib/ratings";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import type { Film } from "@/lib/types";

/** Trailer dialog — plays the title's YouTube trailer when TMDB has one
 *  (dynamically imported so the glass engine only loads on demand). */
export function TrailerDialog({ film, onClose }: { film: Film; onClose: () => void }) {
  const video = film.videos?.find((v) => v.type === "Trailer") ?? film.videos?.[0];
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);

  useEffect(() => {
    if (!video) return;
    lockScroll();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      unlockScroll();
    };
  }, [onClose, video]);

  if (video) {
    if (typeof document === "undefined") return null;
    return createPortal(
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${film.title} trailer`}
        tabIndex={-1}
        className="fixed inset-0 z-[10000] grid place-items-center bg-black/70 p-4 backdrop-blur-xl modal-backdrop-in outline-none"
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="relative w-full max-w-[980px]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="absolute -top-12 right-0 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur transition hover:bg-black/90"
          >
            <span aria-hidden>×</span>
          </button>
          <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/15 shadow-[0_40px_120px_rgba(0,0,0,0.8)]">
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1&rel=0&playsinline=1`}
              title={`${film.title} — ${video.name}`}
              allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          </div>
        </div>
      </div>,
      document.body,
    );
  }
  return (
    <GlassDialog open onOpenChange={(next) => !next && onClose()}>
      <GlassDialogContent>
        <div className="flex flex-col gap-4">
          <div>
            <GlassDialogTitle>{film.title} — Trailer</GlassDialogTitle>
            <GlassDialogDescription className="!mt-2">
              Trailer playback arrives with the streaming server. This preview uses the film&rsquo;s key art.
            </GlassDialogDescription>
          </div>

          <div className="relative aspect-video overflow-hidden rounded-2xl ring-1 ring-white/15">
            <Image src={backdropOf(film)} alt={`${film.title} backdrop`} fill sizes="(max-width: 768px) 90vw, 448px" className="object-cover" />
            <div className="absolute inset-0 bg-black/35" />
            <span className="absolute left-3 top-3 rounded-[10px] bg-[#e50914] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
              Soon
            </span>
            <span className="absolute inset-0 grid place-items-center">
              <button
                type="button"
                aria-label="Play trailer (coming soon)"
                onClick={() =>
                  toast("Trailer server coming soon", {
                    description: "Wire the playing server in lib/movies-data.ts and trailers stream here.",
                  })
                }
                className="grid h-16 w-16 place-items-center rounded-[10px] bg-white text-black transition hover:scale-105 active:scale-95"
              >
                <Play size={24} className="ml-0.5 fill-current" />
              </button>
            </span>
            <p className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white/80">
              Trailer · {film.year} · {film.genres.slice(0, 2).join(" / ")}
            </p>
          </div>

          <GlassDialogFooter>
            <GlassDialogClose>Close</GlassDialogClose>
            <GlassDialogClose
              variant="solid"
              onClick={() => toast.success("Opening preview player", { description: film.title })}
            >
              Got it
            </GlassDialogClose>
          </GlassDialogFooter>
        </div>
      </GlassDialogContent>
    </GlassDialog>
  );
}
