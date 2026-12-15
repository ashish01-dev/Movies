"use client";

import Image from "next/image";
import { Play } from "lucide-react";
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
import type { Film } from "@/lib/types";

/** Trailer preview dialog — dynamically imported so the glass engine
 *  only loads on pages where the trailer is actually opened. */
export function TrailerDialog({ film, onClose }: { film: Film; onClose: () => void }) {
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
