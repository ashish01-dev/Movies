"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Download,
  Play,
  Plus,
  Check,
  X,
} from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { EpisodePicker } from "@/components/media/episode-picker";
import { FilmCard } from "@/components/cards/film-card";
import { useMyList } from "@/components/auth/my-list-provider";
import { usePlayer } from "@/components/player/player-overlay";
import { RatingChips } from "@/components/media/rating-chip";
import { Spoiler } from "@/components/media/spoiler";
import { WatchProviders } from "@/components/media/watch-providers";
import { toast } from "@/lib/toast";
import { backdropOf, getRatings, hasRatings, rankScore } from "@/lib/ratings";
import { cn, formatRuntime, initials } from "@/lib/format";
import { lockScroll, unlockScroll } from "@/lib/scroll-lock";
import { recordClick } from "@/lib/clicks";
import { useDialogFocus } from "@/lib/use-dialog-focus";
import type { CastMember, Film } from "@/lib/types";

// Inline embed for the Download action — loaded only when requested.
const VidriftFrame = dynamic(() => import("@/components/player/vidrift-player").then((m) => m.VidriftFrame), {
  ssr: false,
});

const ModalContext = createContext<{ open: (slug: string) => void } | null>(null);

export function useMediaModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) throw new Error("useMediaModal must be used inside MediaModalProvider");
  return ctx;
}

const PORTRAIT_PALETTES = [
  ["#b98a4e", "#3d2c17"],
  ["#8aa9c9", "#24344a"],
  ["#a8b48a", "#2e3a22"],
  ["#c98a7a", "#3d2721"],
  ["#a99ac9", "#2e2742"],
  ["#7fb8a8", "#1d3430"],
];

function portraitStyle(name: string): React.CSSProperties {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % PORTRAIT_PALETTES.length;
  const [light, dark] = PORTRAIT_PALETTES[hash] ?? PORTRAIT_PALETTES[0];
  return {
    background: `radial-gradient(130% 110% at 30% 15%, ${light}66, transparent 60%), linear-gradient(160deg, ${dark}, #0a0a0a)`,
  };
}

export function MediaModalProvider({ children }: { children: React.ReactNode }) {
  const [films, setFilms] = useState<Film[]>([]);
  const catalogPromiseRef = useRef<Promise<Film[]> | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const timerRef = useRef<number | undefined>(undefined);
  const originCleanupRef = useRef<number | undefined>(undefined);

  const loadCatalog = useCallback(() => {
    if (catalogPromiseRef.current) return catalogPromiseRef.current;
    catalogPromiseRef.current = fetch("/api/catalog")
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("catalog unavailable"))))
      .then((data: { results?: Film[] }) => {
        const results = Array.isArray(data.results) ? data.results : [];
        setFilms(results);
        return results;
      })
      .catch(() => {
        catalogPromiseRef.current = null;
        return [];
      });
    return catalogPromiseRef.current;
  }, []);

  const open = useCallback((next: string) => {
    window.clearTimeout(timerRef.current);
    setClosing(false);
    setSlug(next);
    recordClick(next);
    void loadCatalog();
  }, [loadCatalog]);

  // Smooth exit first (fade + sink + shadow fade), then unmount — like
  // Shuttle's sheet. The page shell stays receded until the sheet is gone.
  // Wait slightly longer than the 340ms exit animation so the sheet never
  // unmounts on its final frame (which reads as a vertical snap).
  const close = useCallback(() => {
    if (document.documentElement.classList.contains("has-modal-closing")) return;
    window.clearTimeout(timerRef.current);
    const root = document.documentElement;
    root.classList.add("has-modal-closing");
    root.classList.remove("has-modal");
    setClosing(true);
    timerRef.current = window.setTimeout(() => {
      setSlug(null);
      setClosing(false);
    }, 380);
  }, []);

  // Push the page shell back while the details sheet is open. The scale
  // origin is pinned to the current viewport centre (in document pixels) so
  // the recede always hugs what the viewer is looking at, even mid-scroll.
  useLayoutEffect(() => {
    const root = document.documentElement;
    window.clearTimeout(originCleanupRef.current);
    if (!slug) {
      root.classList.remove("has-modal", "has-modal-closing");
      originCleanupRef.current = window.setTimeout(() => root.style.removeProperty("--push-origin"), 460);
      return;
    }
    root.style.setProperty("--push-origin", `${Math.round(window.scrollY + window.innerHeight / 2)}px`);
    root.classList.remove("has-modal-closing");
    root.classList.add("has-modal");
  }, [slug]);

  const value = useMemo(() => ({ open }), [open]);

  return (
    <ModalContext.Provider value={value}>
      {children}
      {slug ? <MediaModal films={films} slug={slug} closing={closing} onClose={close} onOpen={open} /> : null}
    </ModalContext.Provider>
  );
}

function MediaModal({
  films,
  slug,
  closing = false,
  onClose,
  onOpen,
}: {
  films: Film[];
  slug: string;
  closing?: boolean;
  onClose: () => void;
  onOpen: (slug: string) => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const castRef = useRef<HTMLDivElement>(null);
  const { has, toggle, hydrated } = useMyList();
  const { openPlayer } = usePlayer();
  const filmFromList = films.find((f) => f.slug === slug);
  const [fetched, setFetched] = useState<Film | null>(null);
  const [embedOpen, setEmbedOpen] = useState(false);
  useDialogFocus(dialogRef);

  // Load full details for every title; catalog rows are only the fast
  // first-paint snapshot and omit heavy detail-only fields.
  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    fetch(`/api/title/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (alive && json) setFetched(json as Film);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      controller.abort();
    };
  }, [slug]);

  const film = filmFromList
    ? fetched?.slug === slug
      ? {
          ...filmFromList,
          ...fetched,
          featured: filmFromList.featured,
          badge: filmFromList.badge,
          collection: filmFromList.collection ?? fetched.collection,
        }
      : filmFromList
    : fetched?.slug === slug
      ? fetched
      : undefined;

  useEffect(() => {
    panelRef.current?.scrollTo({ top: 0 });
    setEmbedOpen(false);
  }, [slug]);

  useEffect(() => {
    lockScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlockScroll();
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const related = useMemo(() => {
    if (!film) return [];
    return films
      .filter((f) => f.slug !== film.slug)
      .map((f) => ({ f, overlap: f.genres.filter((g) => film.genres.includes(g)).length }))
      .sort((a, b) => b.overlap - a.overlap || rankScore(b.f) - rankScore(a.f))
      .slice(0, 12)
      .map((x) => x.f);
  }, [film, films]);

  const collectionMembers = useMemo(() => {
    if (!film?.collection) return [];
    const members = films.filter((f) => f.collection === film.collection);
    return members.length >= 2 ? members : [];
  }, [film, films]);

  if (!film) {
    return (
      <div ref={dialogRef} className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label="Loading title details" tabIndex={-1}>
        <button type="button" aria-label="Close details" data-dialog-dismiss onClick={onClose} className={cn("media-backdrop absolute inset-0 cursor-default bg-black/75 backdrop-blur-[2px]", closing && "is-closing")} />
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center p-0 sm:items-start sm:p-6">
          <div className={cn("media-sheet pointer-events-auto relative max-h-[92dvh] w-full max-w-[1000px] overflow-hidden rounded-t-[22px] bg-[#050505] ring-1 ring-white/10 sm:max-h-[calc(100dvh-3rem)] sm:rounded-[22px]", closing ? "is-closing" : "is-entering")}>
            <div aria-hidden className="absolute inset-x-0 top-0 z-20 flex justify-center pt-2.5 sm:hidden">
              <span className="h-1 w-10 rounded-[10px] bg-white/35" />
            </div>
            <div className="aspect-[16/9] max-h-[540px] w-full animate-pulse bg-white/[0.04]" />
            <div className="space-y-3 px-5 py-6 sm:px-8" aria-hidden>
              <div className="h-8 w-2/5 animate-pulse rounded-lg bg-white/[0.06]" />
              <div className="h-3.5 w-3/5 animate-pulse rounded bg-white/[0.05]" />
              <div className="h-3.5 w-1/2 animate-pulse rounded bg-white/[0.05]" />
              <div className="flex gap-2.5 pt-3">
                <div className="h-11 w-28 animate-pulse rounded-[10px] bg-white/[0.06]" />
                <div className="h-11 w-32 animate-pulse rounded-[10px] bg-white/[0.05]" />
                <div className="h-11 w-11 animate-pulse rounded-[10px] bg-white/[0.05]" />
              </div>
            </div>
            <p className="sr-only">Loading title details…</p>
          </div>
        </div>
      </div>
    );
  }

  const isSeries = film.contentKind === "series";
  const inList = hydrated && has(film.slug);
  const cast: CastMember[] = film.castDetails?.length ? film.castDetails : film.cast.map((name) => ({ name }));
  const source = film.sources[0];

  const toggleList = () => {
    toggle(film.slug);
    toast(inList ? "Removed from My List" : "Added to My List", { description: film.title });
  };

  const circleBtn =
    "grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-white/25 bg-black/50 text-white backdrop-blur-md transition duration-200 hover:border-white/60 hover:bg-black/70 active:scale-95 sm:h-11 sm:w-11";

  return (
    <div ref={dialogRef} className="fixed inset-0 z-[90]" role="dialog" aria-modal="true" aria-label={`${film.title} details`} tabIndex={-1}>
      <button
        type="button"
        aria-label="Close details"
        data-dialog-dismiss
        onClick={onClose}
        className={cn(
          "media-backdrop absolute inset-0 cursor-default bg-black/75 backdrop-blur-[2px]",
          closing && "is-closing",
        )}
      />
      <div className="pointer-events-none absolute inset-0 flex items-end justify-center p-0 sm:items-start sm:p-6">
        <div
          ref={panelRef}
          className={cn(
            "media-sheet pointer-events-auto relative max-h-[92dvh] w-full max-w-[1000px] overflow-y-auto rounded-t-[22px] bg-[#050505] shadow-[0_40px_120px_rgba(0,0,0,0.8)] ring-1 ring-white/10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:max-h-[calc(100dvh-3rem)] sm:rounded-[22px]",
            closing ? "is-closing" : "is-entering",
          )}
        >
          <div aria-hidden className="sticky top-0 z-20 flex justify-center pt-2.5 sm:hidden">
            <span className="h-1 w-10 rounded-[10px] bg-white/35 shadow-[0_1px_6px_rgba(0,0,0,0.5)]" />
          </div>
          {/* Hero — swaps to the inline Vidrift embed when Download is tapped */}
          <div className="relative">
            {embedOpen ? (
              <div className="relative aspect-video max-h-[540px] w-full bg-black">
                <VidriftFrame film={film} season={1} episode={1} onExit={onClose} />
                <button
                  type="button"
                  onClick={() => setEmbedOpen(false)}
                  aria-label="Back to details"
                  className="absolute left-3 top-3 z-20 grid h-9 w-9 place-items-center rounded-full bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85 active:scale-95 sm:left-4 sm:top-4"
                >
                  <ChevronLeft size={15} />
                </button>
                <p className="absolute bottom-3 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-[10px] bg-black/65 px-3 py-1.5 text-[11.5px] text-white/85 backdrop-blur-md">
                  Use the download button inside the player
                </p>
              </div>
            ) : (
              <div className="relative aspect-[16/10] max-h-[540px] min-h-[232px] w-full overflow-hidden bg-[#111] sm:aspect-[16/9] sm:min-h-0">
                <Image src={backdropOf(film)} alt="" fill priority sizes="(max-width: 1000px) 100vw, 1000px" quality={88} className="object-cover object-[50%_18%]" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-transparent to-black/20" />
              </div>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-[10px] bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85 active:scale-95 sm:right-4 sm:top-4 sm:h-10 sm:w-10"
            >
              <X size={18} />
            </button>

            <div className={cn("absolute inset-x-0 bottom-0 px-4 pb-4 sm:px-8 sm:pb-5", embedOpen && "hidden")}>
              <h2 className="sr-only">{film.title}</h2>
              {film.logo ? (
                <div className="relative h-[46px] w-[min(440px,74vw)] sm:h-[88px]" aria-hidden>
                  <Image
                    src={film.logo}
                    alt=""
                    fill
                    sizes="(max-width: 768px) 72vw, 440px"
                    className="object-contain object-left-bottom drop-shadow-[0_6px_22px_rgba(0,0,0,0.6)]"
                  />
                </div>
              ) : (
                <p aria-hidden className="max-w-[20ch] break-words text-[clamp(1.35rem,6.5vw,3.4rem)] font-extrabold leading-[1.04] tracking-tight text-white [text-shadow:0_4px_24px_rgba(0,0,0,0.6)]">
                  {film.title}
                </p>
              )}
              <p className="mt-2 line-clamp-1 text-[12.5px] font-semibold leading-snug text-white/90 [text-shadow:0_2px_10px_rgba(0,0,0,0.8)] sm:mt-3 sm:text-[13.5px]">
                {film.genres.map((g, i) => (
                  <span key={g}>
                    {i > 0 ? <span className="mx-1.5 text-white/40">•</span> : null}
                    {g}
                  </span>
                ))}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 [text-shadow:0_2px_10px_rgba(0,0,0,0.8)]">
                <span className="text-[13px] font-semibold text-white">{film.year}</span>
                <span aria-hidden className="text-white/40">•</span>
                <span className="text-[13px] font-semibold text-white">
                  {isSeries ? `${film.seasons} Season${film.seasons === 1 ? "" : "s"}` : formatRuntime(film.runtime)}
                </span>
                <span aria-hidden className="text-white/40">•</span>
                <span className="text-[13px] font-medium text-white/85">{film.certification}</span>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:mt-5 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openPlayer(film);
                  }}
                  aria-label={`Play ${film.title}`}
                  className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-white bg-white px-4 text-[14px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98] sm:h-11 sm:px-6 sm:text-[15px]"
                >
                  <Play size={16} className="fill-current" />
                  {isSeries ? "Play S1 E1" : "Play"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toast("Trailer server coming soon", { description: "Trailers stream here once the playing server is wired in." })
                  }
                  className="hidden h-10 items-center gap-2 rounded-[10px] border border-white/25 bg-black/60 px-4 text-[14px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] backdrop-blur-md transition hover:border-white/60 hover:bg-black/80 active:scale-[0.98] sm:inline-flex sm:h-11 sm:px-5 sm:text-[15px]"
                >
                  <Clapperboard size={16} />
                  Trailer
                </button>
                <button
                  type="button"
                  onClick={toggleList}
                  aria-pressed={inList}
                  aria-label={inList ? `Remove ${film.title} from your list` : `Save ${film.title} to list`}
                  className={cn(circleBtn, inList && "border-white bg-white text-black hover:bg-white")}
                >
                  {inList ? <Check size={18} strokeWidth={2.5} /> : <Plus size={18} strokeWidth={2.5} />}
                </button>
                {/^tmdb-(movie|series)-\d+$/.test(film.slug) ? (
                  <button
                    type="button"
                    aria-label={`Download ${film.title}`}
                    title="Download"
                    className={circleBtn}
                    onClick={() => setEmbedOpen(true)}
                  >
                    <Download size={17} />
                  </button>
                ) : source?.src ? (
                  <a href={source.src} target="_blank" rel="noreferrer" aria-label={`Download ${film.title}`} className={circleBtn}>
                    <Download size={17} />
                  </a>
                ) : (
                  <button
                    type="button"
                    aria-label={`Download ${film.title}`}
                    className={circleBtn}
                    onClick={() => toast("Downloads coming soon", { description: "Offline files arrive with the streaming server." })}
                  >
                    <Download size={17} />
                  </button>
                )}
                <Link
                  href={`/film/${film.slug}`}
                  onClick={onClose}
                  className="ml-auto hidden items-center gap-1 text-[13px] font-medium text-white/60 underline-offset-4 transition hover:text-white hover:underline sm:inline-flex"
                >
                  View full details <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </div>

          <div className="px-4 pb-10 sm:px-8">
            {hasRatings(getRatings(film)) ? (
              <div className="flex flex-wrap items-center pb-3 pt-4 sm:pt-5">
                <RatingChips film={film} />
              </div>
            ) : null}
            <p className="max-w-3xl text-[14px] leading-relaxed text-neutral-300 sm:text-[15px]">
              <Spoiler>{film.longSynopsis ?? film.synopsis}</Spoiler>
            </p>
            {film.director ? (
              <p className="mt-3 text-[12.5px] text-neutral-500">Directed by {film.director}</p>
            ) : null}

            <WatchProviders film={film} compact className="mt-6" />

            {isSeries ? (
              <EpisodePicker
                film={film}
                onPlay={(season, episode) => {
                  onClose();
                  openPlayer(film, { season, episode });
                }}
              />
            ) : null}

            {cast.length > 0 ? (
              <section className="mt-7" aria-label="Cast">
                <div className="flex items-center justify-between">
                  <h3 className="section-title text-[18px] font-semibold text-white sm:text-[20px]">Cast</h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      aria-label="Scroll cast left"
                      onClick={() => castRef.current?.scrollBy({ left: -420, behavior: "smooth" })}
                      className="hidden h-8 w-8 place-items-center rounded-lg border border-white/15 text-white/70 transition hover:border-white/40 hover:text-white sm:grid"
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label="Scroll cast right"
                      onClick={() => castRef.current?.scrollBy({ left: 420, behavior: "smooth" })}
                      className="hidden h-8 w-8 place-items-center rounded-lg border border-white/15 text-white/70 transition hover:border-white/40 hover:text-white sm:grid"
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>
                <div ref={castRef} className="no-scrollbar -mx-4 mt-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:-mx-8 sm:gap-3.5 sm:px-8">
                  {cast.map((member) => {
                    const inner = (
                      <>
                        {member.photo ? (
                          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#121114] ring-1 ring-white/[0.08]">
                            <Image src={member.photo} alt="" fill sizes="(max-width: 640px) 104px, 118px" className="object-cover object-top" />
                          </div>
                        ) : (
                          <div
                            className="grid aspect-[2/3] w-full place-items-center rounded-lg ring-1 ring-white/[0.08]"
                            style={portraitStyle(member.name)}
                            aria-hidden
                          >
                            <span className="font-display text-[26px] font-bold text-white/90">{initials(member.name)}</span>
                          </div>
                        )}
                        <p className="mt-2 truncate text-left text-[13px] font-semibold text-white">{member.name}</p>
                        <p className="truncate text-left text-[12px] text-neutral-400">{member.character ?? "Cast"}</p>
                      </>
                    );
                    return member.tmdbId ? (
                      <button
                        key={member.name}
                        type="button"
                        onClick={() => {
                          onClose();
                          router.push(`/person/${member.tmdbId}`);
                        }}
                        className="group w-[104px] shrink-0 text-left sm:w-[118px]"
                        aria-label={`${member.name} — view cast details`}
                      >
                        {inner}
                      </button>
                    ) : (
                      <div key={member.name} className="w-[104px] shrink-0 sm:w-[118px]">
                        {inner}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {collectionMembers.length >= 2 ? (
              <section className="mt-10" aria-label={`${film.collection} Collection`}>
                <h3 className="text-[18px] font-semibold text-white sm:text-[20px]">{film.collection} Collection</h3>
                <div className="no-scrollbar -mx-4 mt-5 flex items-start overflow-x-auto px-4 pb-1 sm:-mx-8 sm:px-8">
                  {collectionMembers.map((member, i) => {
                    const current = member.slug === film.slug;
                    return (
                      <div key={member.slug} className="flex shrink-0 items-start">
                        {i > 0 ? <span aria-hidden className="mx-1 mt-[86px] h-px w-5 bg-white/15" /> : null}
                        <button
                          type="button"
                          onClick={() => onOpen(member.slug)}
                          aria-label={`${member.title}${current ? " (viewing)" : ""}`}
                          className="group w-[118px] text-center"
                        >
                          <div
                            className={cn(
                              "relative aspect-[2/3] overflow-hidden rounded-md bg-[#121114] ring-1 transition duration-200 sm:rounded-lg",
                              current ? "ring-2 ring-sky-300" : "ring-white/[0.08] group-hover:ring-white/30",
                            )}
                          >
                            <Image src={member.poster} alt="" fill sizes="118px" className="object-cover" />
                          </div>
                          <p className="mt-2 line-clamp-2 min-h-[2.2em] text-[12.5px] font-medium leading-tight text-white">{member.title}</p>
                          <p className={cn("mt-0.5 text-[11.5px]", current ? "text-neutral-300" : "text-neutral-500")}>
                            {member.year}
                            {current ? <span className="text-sky-300"> · Viewing</span> : null}
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <section className="mt-10" aria-label="More like this">
              <h3 className="section-title text-[20px] font-semibold text-white">More like this</h3>
              <div className="mt-5 grid grid-cols-2 gap-x-3 gap-y-6 min-[420px]:grid-cols-3 sm:grid-cols-4 sm:gap-3.5 lg:grid-cols-6">
                {related.slice(0, 12).map((rel) => (
                  <FilmCard key={rel.slug} film={rel} />
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
