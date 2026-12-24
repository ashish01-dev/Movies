"use client";

import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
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
  season,
  episode,
  onDismiss,
  className,
}: {
  film: Film;
  href?: string;
  pillLeft?: string;
  pillRight?: string;
  sub?: string;
  corner?: string;
  progress?: number;
  season?: number;
  episode?: number;
  onDismiss?: () => void;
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
          <span className="shrink-0 text-[11px] font-medium uppercase tracking-wide text-white/70">{corner}</span>
        ) : null}
      </div>

      {progress !== undefined ? (
        <span className="absolute inset-x-0 bottom-0 h-[3px] bg-white/25">
          <span className="block h-full bg-white" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
        </span>
      ) : null}
    </>
  );

  const dismiss = onDismiss ? (
    <span
      role="button"
      tabIndex={0}
      aria-label={`Remove ${film.title} from Continue watching`}
      className="absolute right-3 top-3 z-20 grid h-8 w-8 cursor-pointer place-items-center rounded-[10px] bg-black/65 text-white/85 opacity-0 backdrop-blur-sm transition duration-200 hover:bg-black/85 hover:text-white focus-visible:opacity-100 group-hover:opacity-100 max-lg:opacity-100"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onDismiss();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onDismiss();
        }
      }}
    >
      <X size={15} />
    </span>
  ) : null;

  if (playsInScreen) {
    return (
      <span className={cn(cls, "block")}>
        {inner}
        <button
          type="button"
          onClick={() => openPlayer(film, { season, episode })}
          aria-label={`Play ${film.title}`}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer"
        />
        {dismiss}
      </span>
    );
  }

  return (
    <Link href={target} aria-label={film.title} className={cls}>
      {inner}
    </Link>
  );
}
