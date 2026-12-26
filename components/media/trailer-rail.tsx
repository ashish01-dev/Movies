"use client";

import { Play, X } from "lucide-react";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import type { FilmVideo } from "@/lib/types";

/** 7movies-style trailer rail: thumbnail cards that open a YouTube modal. */
export function TrailerRail({ videos, title }: { videos: FilmVideo[]; title: string }) {
  const [active, setActive] = useState<FilmVideo | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef);

  useEffect(() => {
    if (!active) return;
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlockScroll();
      window.removeEventListener("keydown", onKey);
    };
  }, [active]);

  if (videos.length === 0) return null;

  return (
    <>
      <div className="no-scrollbar -mx-5 mt-5 flex gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
        {videos.map((video) => (
          <button
            key={video.key}
            type="button"
            onClick={() => setActive(video)}
            aria-label={`Play trailer: ${video.name}`}
            className="group w-[220px] shrink-0 text-left sm:w-[250px]"
          >
            <span className="relative block aspect-video overflow-hidden rounded-2xl bg-[#121114] ring-1 ring-white/10 transition duration-200 group-hover:ring-white/35">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://i.ytimg.com/vi/${video.key}/hqdefault.jpg`}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.04]"
              />
              <span className="absolute inset-0 grid place-items-center bg-black/25 transition group-hover:bg-black/15">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-black shadow-[0_8px_24px_rgba(0,0,0,0.5)] transition group-hover:scale-110">
                  <Play size={18} className="ml-0.5 fill-current" />
                </span>
              </span>
              <span className="absolute left-2.5 top-2.5 rounded-md bg-black/65 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-white/85 backdrop-blur">
                {video.type}
              </span>
            </span>
            <span className="mt-2.5 line-clamp-2 block text-[13px] font-semibold leading-snug text-white">
              {video.name}
            </span>
          </button>
        ))}
      </div>

      {active && typeof document !== "undefined"
        ? createPortal(
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-label={`${title}: ${active.name}`}
              tabIndex={-1}
              className="fixed inset-0 z-[10000] grid place-items-center bg-black/70 p-4 backdrop-blur-xl modal-backdrop-in outline-none"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setActive(null);
              }}
            >
              <div className="relative w-full max-w-[980px]">
                <button
                  type="button"
                  onClick={() => setActive(null)}
                  aria-label="Close trailer"
                  className="absolute -top-12 right-0 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur transition hover:bg-black/90"
                >
                  <X size={18} />
                </button>
                <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-white/15 shadow-[0_40px_120px_rgba(0,0,0,0.8)]">
                  <iframe
                    src={`https://www.youtube-nocookie.com/embed/${active.key}?autoplay=1&rel=0&playsinline=1`}
                    title={active.name}
                    allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
