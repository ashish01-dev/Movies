"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AmbientBackdrop } from "@/components/layout/ambient-backdrop";
import { FilmActions } from "@/components/media/film-actions";
import { RatingChips } from "@/components/media/rating-chip";
import { Spoiler } from "@/components/media/spoiler";
import { backdropOf, getRatings, hasRatings } from "@/lib/ratings";
import { cn, formatRuntime } from "@/lib/format";
import type { Film, FilmVideo } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytPromise: Promise<any> | null = null;

/** Loads the YouTube IFrame API once per page session. */
function loadYouTubeApi(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytPromise) return ytPromise;
  ytPromise = new Promise<any>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT);
    };
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        ytPromise = null;
        reject(new Error("YouTube API failed to load"));
      };
      document.head.appendChild(script);
    }
    window.setTimeout(() => {
      if (window.YT?.Player) resolve(window.YT);
    }, 8000);
  });
  return ytPromise;
}

/** Prefer an official trailer before any other YouTube video for the hero. */
function pickBackgroundVideo(videos: FilmVideo[] | undefined): FilmVideo | undefined {
  if (!videos?.length) return undefined;
  const usable = videos.filter((video) => Boolean(video.key));
  const typeIs = (video: FilmVideo, type: string) => video.type.trim().toLowerCase() === type;
  return (
    usable.find((video) => video.official && typeIs(video, "trailer")) ??
    usable.find((video) => video.official && typeIs(video, "teaser")) ??
    usable.find((video) => typeIs(video, "trailer")) ??
    usable.find((video) => typeIs(video, "teaser")) ??
    usable[0]
  );
}

/**
 * 7movies-style movie detail hero: full-bleed backdrop with the official
 * trailer playing muted in the background (autoplay, looped, paused when
 * off-screen or the tab is hidden), title logo, facts, genres, overview
 * and the action buttons. Falls back to the still backdrop when there is
 * no trailer or the viewer prefers reduced motion.
 */
export function FilmDetailHero({ film }: { film: Film }) {
  const router = useRouter();
  const isSeries = film.contentKind === "series";
  const video = useMemo(() => pickBackgroundVideo(film.videos), [film.videos]);
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const [trailerReady, setTrailerReady] = useState(false);
  const [muted, setMuted] = useState(true);
  const [metaHidden, setMetaHidden] = useState(false);
  const hideTimer = useRef<number | undefined>(undefined);

  // Mount the muted, looping trailer behind the hero copy.
  useEffect(() => {
    if (!video?.key) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.classList.contains("reduce-motion")
    ) {
      return;
    }
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const container = hostRef.current;
    if (!container) return;
    // YT.Player replaces its target node with an iframe — give it a
    // throwaway child so React keeps ownership of the outer element.
    const host = document.createElement("div");
    container.replaceChildren(host);

    void loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !YT?.Player || !host.isConnected) return;
        const player = new YT.Player(host, {
          videoId: video.key,
          playerVars: {
            autoplay: 1,
            mute: 1,
            vq: "hd1080",
            controls: 0,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            disablekb: 1,
            playsinline: 1,
            fs: 0,
            loop: 1,
            playlist: video.key,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              try {
                player.mute();
                player.playVideo();
                // Ask YouTube for a crisp desktop hero stream. The player may
                // still adapt down when the connection cannot sustain 1080p.
                player.setPlaybackQuality?.("hd1080");
              } catch {
                // autoplay blocked — the backdrop still shows
              }
              playerRef.current = player;
              // Play/pause with viewport visibility + tab visibility.
              const sync = () => {
                try {
                  if (!document.hidden && visible) player.playVideo();
                  else player.pauseVideo();
                } catch {
                  // ignore
                }
              };
              let visible = true;
              let observer: IntersectionObserver | null = null;
              if (typeof IntersectionObserver !== "undefined") {
                observer = new IntersectionObserver(([entry]) => {
                  visible = entry?.isIntersecting ?? true;
                  sync();
                });
                observer.observe(container);
              }
              document.addEventListener("visibilitychange", sync);
              cleanup = () => {
                observer?.disconnect();
                document.removeEventListener("visibilitychange", sync);
              };
            },
            onError: () => {
              if (!cancelled) setTrailerReady(false);
            },
            onStateChange: (event: { data?: number }) => {
              if (cancelled) return;
              // Fade in only after YouTube confirms that the preferred trailer
              // has started playing, rather than after an optimistic timer.
              if (event.data === 1) {
                window.setTimeout(() => {
                  if (!cancelled) setTrailerReady(true);
                }, 250);
              }
              // Loop the trailer instead of showing YouTube end cards.
              if (event.data === 0) {
                try {
                  player.seekTo(0, true);
                  player.playVideo();
                } catch {
                  // ignore
                }
              }
            },
          },
        });
        playerRef.current = player;
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
      cleanup?.();
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      playerRef.current = null;
      container.replaceChildren();
    };
  }, [video?.key]);

  // While the trailer plays, the text block softly hides and returns on any
  // pointer movement (7movies behaviour). Touch screens keep the text visible
  // because there is no hover to bring it back reliably.
  const wakeMeta = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    setMetaHidden(false);
    if (!trailerReady) return;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!finePointer) return;
    hideTimer.current = window.setTimeout(() => setMetaHidden(true), 4500);
  }, [trailerReady]);

  useEffect(() => {
    if (!trailerReady) {
      setMetaHidden(false);
      return;
    }
    wakeMeta();
    return () => window.clearTimeout(hideTimer.current);
  }, [trailerReady, wakeMeta]);

  const toggleSound = () => {
    const player = playerRef.current;
    if (!player) return;
    try {
      if (muted) player.unMute();
      else player.mute();
      setMuted((m) => !m);
    } catch {
      // ignore
    }
  };

  const ratings = getRatings(film);
  const facts = [
    String(film.year),
    isSeries
      ? `${film.seasons ?? 1} Season${(film.seasons ?? 1) === 1 ? "" : "s"}`
      : formatRuntime(film.runtime),
  ];

  const logoHeight = "clamp(84px, 15vh, 150px)";
  const logoStyle = film.logoRatio
    ? {
        height: logoHeight,
        width: `min(clamp(220px, 29vw, 420px), calc(clamp(84px, 15vh, 150px) * ${film.logoRatio}))`,
      }
    : { height: logoHeight, width: "min(440px, 68vw)" };

  return (
    <>
      <AmbientBackdrop src={backdropOf(film)} />
      <section
        className="relative isolate flex h-[100svh] min-h-[560px] items-end overflow-hidden sm:h-[100dvh] sm:min-h-[620px]"
        onPointerMove={wakeMeta}
        onPointerDown={wakeMeta}
      >
        <div className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(#000_72%,transparent)] [-webkit-mask-image:linear-gradient(#000_72%,transparent)]">
          <Image
            src={backdropOf(film)}
            alt=""
            fill
            priority
            sizes="100vw"
            quality={90}
            className="object-cover object-[50%_18%]"
          />
          {video?.key ? (
            <div ref={hostRef} aria-hidden className={cn("dp-trailer", trailerReady && "ready")} />
          ) : null}
          <div
            aria-hidden
            className={cn(
              "pointer-events-none absolute inset-0 transition-colors duration-700",
              trailerReady ? "dp-shade-ready" : "dp-shade",
            )}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) router.back();
            else router.push("/");
          }}
          aria-label="Go back"
          className="absolute left-4 top-[72px] z-20 inline-flex h-10 items-center gap-1.5 rounded-full border border-white/20 bg-black/45 px-3.5 text-[13px] font-semibold text-white backdrop-blur-md transition hover:border-white/50 hover:bg-black/70 active:scale-95 sm:left-8 sm:top-[88px]"
        >
          <ArrowLeft size={16} />
        </button>

        {video?.key ? (
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? "Unmute trailer" : "Mute trailer"}
            title={muted ? "Unmute trailer" : "Mute trailer"}
            className="absolute right-5 top-[72px] z-20 grid h-10 w-10 place-items-center rounded-full border border-white/20 bg-black/45 text-white backdrop-blur-md transition hover:border-white/50 hover:bg-black/70 sm:right-8 sm:top-[88px]"
          >
            {muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
        ) : null}

        <div className="relative z-10 w-full pb-24 pt-28 sm:pb-16 sm:pt-32">
          <div className="shell">
            <div className="max-w-[min(600px,94vw)] sm:max-w-[min(600px,52vw)] [text-shadow:0_1px_14px_rgba(0,0,0,0.75)]">
              <h1 className="sr-only">{film.title}</h1>
              {film.logo ? (
                <div className="relative mb-5" style={logoStyle} aria-hidden>
                  <Image
                    src={film.logo}
                    alt=""
                    fill
                    priority
                    sizes="(max-width: 768px) 68vw, 420px"
                    className="object-contain object-left-bottom drop-shadow-[0_12px_40px_rgba(0,0,0,0.6)]"
                  />
                </div>
              ) : (
                <p
                  aria-hidden
                  className="mb-5 max-w-[16ch] text-balance text-[clamp(2.4rem,5.5vw,5rem)] font-medium leading-[0.92] tracking-[-0.03em] text-white"
                >
                  {film.title}
                </p>
              )}

              <div
                className={cn(
                  "grid transition-all duration-500 ease-out",
                  metaHidden ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
                )}
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-[15px] font-semibold text-white">
                    {facts.map((fact) => (
                      <span key={fact} className="inline-flex items-center gap-3.5">
                        <span aria-hidden className="h-1 w-1 rounded-full bg-white/50" />
                        {fact}
                      </span>
                    ))}
                    {film.certification ? (
                      <span className="inline-flex h-6 items-center rounded-[4px] border border-white/55 bg-black/25 px-1.5 text-[12px] font-semibold">
                        {film.certification}
                      </span>
                    ) : null}
                    {hasRatings(ratings) ? <RatingChips film={film} hideTmdbLabel /> : null}
                  </div>

                  <p className="mt-2.5 flex flex-wrap items-center gap-x-2.5 text-[15px] font-semibold text-white">
                    {film.genres.slice(0, 4).map((g, i) => (
                      <span key={g} className="inline-flex items-center gap-2.5">
                        {i > 0 ? <span aria-hidden className="text-white/70">•</span> : null}
                        {g}
                      </span>
                    ))}
                  </p>

                  <p className="mt-3 line-clamp-3 text-[15px] font-medium leading-relaxed text-white/90 sm:text-[16px]">
                    <Spoiler>{film.synopsis}</Spoiler>
                  </p>

                  {film.director || film.writers?.length ? (
                    <p className="mt-2.5 text-[13.5px] font-medium text-white/70">
                      {isSeries ? "Created by " : film.director ? "Director: " : "Written by: "}
                      <span className="font-semibold text-white">
                        {(isSeries ? film.writers?.length ? film.writers : [film.director] : [film.director])
                          .filter(Boolean)
                          .slice(0, 3)
                          .join(", ")}
                      </span>
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="mt-5 text-shadow-none sm:mt-6">
                <FilmActions film={film} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
