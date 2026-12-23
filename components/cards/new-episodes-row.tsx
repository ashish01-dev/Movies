"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import { ScrollRow } from "@/components/cards/scroll-row";
import { usePlayer } from "@/components/player/player-overlay";
import { backdropOf } from "@/lib/ratings";
import type { NewEpisodeRelease } from "@/lib/types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Deterministic (UTC-safe) short date for an ISO air date. */
function shortDate(iso?: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return "";
  const month = MONTHS[Number(m[2]) - 1];
  return month ? `${Number(m[3])} ${month}` : "";
}

/**
 * Homepage "New episodes" rail: current-season episode stills with the
 * show title, episode number/name and air date. Clicking opens the Play
 * source chooser at that exact season/episode.
 */
export function NewEpisodesRow({ episodes }: { episodes: NewEpisodeRelease[] }) {
  const { openPlayer } = usePlayer();
  if (episodes.length === 0) return null;

  return (
    <ScrollRow title="New episodes" href="/series">
      {episodes.map((item) => {
        const { film } = item;
        const image = item.still ?? backdropOf(film);
        const date = shortDate(item.airDate);
        return (
          <button
            key={`${film.slug}-s${item.season}e${item.episode}`}
            type="button"
            onClick={() => openPlayer(film, { season: item.season, episode: item.episode })}
            aria-label={`Play ${film.title} season ${item.season} episode ${item.episode}: ${item.episodeName}`}
            className="group relative block aspect-video w-[300px] shrink-0 snap-start overflow-hidden rounded-md bg-[#121114] text-left transition-transform duration-200 hover:-translate-y-1 active:scale-[0.98] sm:w-[360px] sm:rounded-lg lg:w-[400px]"
          >
            <Image
              src={image}
              alt=""
              fill
              loading="lazy"
              quality={75}
              sizes="(max-width: 640px) 300px, (max-width: 1024px) 360px, 400px"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-transparent" />

            <span className="absolute left-3 top-3 rounded-[10px] bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
              S{item.season} E{item.episode}
            </span>
            {date ? (
              <span className="absolute right-3 top-3 rounded-[10px] bg-sky-300 px-2.5 py-1 text-[11px] font-semibold text-black">
                {date}
              </span>
            ) : null}

            <span
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-1/2 grid h-11 w-11 -translate-x-1/2 -translate-y-1/2 scale-90 place-items-center rounded-full bg-white/95 text-black opacity-0 shadow-[0_10px_30px_rgba(0,0,0,0.55)] transition duration-200 group-hover:scale-100 group-hover:opacity-100"
            >
              <Play size={17} className="ml-0.5 fill-current" />
            </span>

            <span className="absolute inset-x-0 bottom-0 block p-4">
              {film.logo ? (
                <span className="relative block h-[24px] w-full max-w-[220px]" aria-hidden>
                  <Image
                    src={film.logo}
                    alt=""
                    fill
                    loading="lazy"
                    quality={75}
                    sizes="(max-width: 640px) 200px, 220px"
                    className="object-contain object-left-bottom drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
                  />
                </span>
              ) : (
                <span className="block truncate text-[16px] font-semibold leading-tight text-white">{film.title}</span>
              )}
              <span className="mt-1 block truncate text-[12.5px] text-white/70">
                {item.episodeName}
              </span>
            </span>
          </button>
        );
      })}
    </ScrollRow>
  );
}
