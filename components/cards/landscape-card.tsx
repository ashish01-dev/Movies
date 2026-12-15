"use client";

import Image from "next/image";
import Link from "next/link";
import { usePlayer } from "@/components/player/player-overlay";
import { cn } from "@/lib/format";
import { backdropOf } from "@/lib/ratings";
import type { Film } from "@/lib/types";

/**
 * ShuttleTV-style 16:9 card (Airing / Upcoming / Continue Watching).
 * Cards linking to /watch open the in-screen player overlay instead
 * of navigating; everything else navigates normally.
 */
export function LandscapeCard({
  film,
  href,
  pillLeft,
  pillRight,
  sub,
  corner,
  progress,
  className,
}: {
  film: Film;
  href?: string;
  pillLeft?: string;
  pillRight?: string;
  sub?: string;
  corner?: string;
  progress?: number;
  className?: string;
}) {
  const { openPlayer } = usePlayer();
  const target = href ?? `/film/${film.slug}`;
  const playsInScreen = target.startsWith("/watch/");

  const cls = cn(
    "group relative block aspect-video w-[300px] shrink-0 snap-start overflow-hidden rounded-md bg-[#121114] text-left sm:rounded-lg sm:w-[360px] lg:w-[400px]",
    className,
  );

  const inner = (
    <>
      <Image
        src={backdropOf(film)}
        alt=""
        fill
        loading="lazy"
        quality={75}
        sizes="(max-width: 640px) 300px, (max-width: 1024px) 360px, 400px"
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />

      {pillLeft ? (
        <span className="absolute left-3 top-3 rounded-[10px] bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
          {pillLeft}
        </span>
      ) : null}
      {pillRight ? (
        <span className="absolute right-3 top-3 rounded-[10px] bg-sky-300 px-2.5 py-1 text-[11px] font-semibold text-black">
          {pillRight}
        </span>
      ) : null}

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <div className="min-w-0">
          {film.logo ? (
            <div className="relative h-[26px] w-full max-w-[240px]" aria-hidden>
              <Image
                src={film.logo}
                alt=""
                fill
                loading="lazy"
                quality={75}
                sizes="(max-width: 640px) 200px, 240px"
                className="object-contain object-left-bottom drop-shadow-[0_2px_10px_rgba(0,0,0,0.7)]"
              />
            </div>
          ) : (
            <p className="truncate text-[16px] font-semibold leading-tight text-white">{film.title}</p>
          )}
          {sub ? <p className="mt-0.5 truncate text-[12.5px] text-white/65">{sub}</p> : null}
        </div>
        {corner ? (
          <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-white/55">{corner}</span>
        ) : null}
      </div>

      {progress !== undefined ? (
        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
          <span className="block h-full bg-white" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </span>
      ) : null}
    </>
  );

  if (playsInScreen) {
    return (
      <button type="button" onClick={() => openPlayer(film)} aria-label={`Play ${film.title}`} className={cls}>
        {inner}
      </button>
    );
  }

  return (
    <Link href={target} aria-label={film.title} className={cls}>
      {inner}
    </Link>
  );
}
