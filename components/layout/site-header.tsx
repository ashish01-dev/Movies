"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Clapperboard,
  Compass,
  Ellipsis,
  Home,
  ListVideo,
  Play,
  Search,
  Settings,
  Sparkles,
  Tv,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useState, type FC } from "react";
import { Logo } from "@/components/layout/logo";
import { PersonAvatar } from "@/components/media/person-avatar";
import { useAuth } from "@/components/auth/auth-provider";
import { useMyList } from "@/components/auth/my-list-provider";
import { useSearchPalette } from "@/components/auth/search-provider";
import { usePlayer } from "@/components/player/player-overlay";

import { loadReleases } from "@/lib/releases-client";
import { useSettings, updateSettings } from "@/lib/settings";
import { cn } from "@/lib/format";
import type { NewEpisodeRelease } from "@/lib/types";

// The liquid-glass profile menu (and its WebGL engine) loads only when the
// avatar is first hovered/focused/clicked — zero glass cost on page load.
// The placeholder button stays mounted until the chunk is ready, so the
// avatar never disappears between click and menu mount.
type ProfileMenuComp = FC;

const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/movies", label: "Movies", icon: Clapperboard },
  { href: "/series", label: "Series", icon: Tv },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/list", label: "List", icon: ListVideo },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { open } = useSearchPalette();
  const { ids } = useMyList();
  const { user } = useAuth();
  const settings = useSettings();
  const { openPlayer } = usePlayer();
  const [bellOpen, setBellOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [profileWanted, setProfileWanted] = useState(false);
  const [ProfileMenuComp, setProfileMenuComp] = useState<ProfileMenuComp | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [newEpisodes, setNewEpisodes] = useState<NewEpisodeRelease[]>([]);
  const [episodesLoaded, setEpisodesLoaded] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setBellOpen(false);
    setMoreOpen(false);
  }, [pathname]);

  // Real new-episode feed (same /api/releases cache the home rows use).
  // Loaded lazily: immediately when a panel opens, or in the background
  // when the bell indicator is on and the watchlist has shows.
  useEffect(() => {
    const shouldLoad = bellOpen || moreOpen || (settings.episodeNotifications && ids.length > 0);
    if (!shouldLoad) return;
    let alive = true;
    const load = () => {
      void loadReleases().then((data) => {
        if (!alive) return;
        setNewEpisodes(data.newEpisodes);
        setEpisodesLoaded(true);
      });
    };
    const timer = window.setTimeout(load, bellOpen || moreOpen ? 0 : 1500);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [bellOpen, moreOpen, settings.episodeNotifications, ids.length]);

  // After the lazy profile menu mounts, open it for the click that woke it.
  useEffect(() => {
    if (!profileWanted || !ProfileMenuComp) return;
    const id = window.setInterval(() => {
      const trigger = document.querySelector<HTMLButtonElement>('button[aria-label^="Account menu"]');
      if (trigger) {
        trigger.click();
        window.clearInterval(id);
      }
    }, 80);
    const stop = window.setTimeout(() => window.clearInterval(id), 2500);
    return () => {
      window.clearInterval(id);
      window.clearTimeout(stop);
    };
  }, [profileWanted, ProfileMenuComp]);

  if (pathname.startsWith("/watch")) return null;

  const preloadProfile = () => {
    if (ProfileMenuComp) return;
    void import("@/components/auth/profile-menu")
      .then((m) => setProfileMenuComp(() => m.ProfileMenu))
      .catch(() => undefined);
  };

  const isActive = (href: string, label: string) => {
    if (label === "Home") return pathname === "/";
    if (label === "Movies") return pathname === "/movies";
    if (label === "Series") return pathname === "/series";
    if (label === "Discover") return pathname === "/discover";
    if (label === "List") return pathname === "/list";
    void href;
    return false;
  };

  // Only episodes from shows that are actually in this device's list.
  const watchlistNew = newEpisodes.filter((episode) => ids.includes(episode.film.slug));
  const hasNewEpisodes = settings.episodeNotifications && watchlistNew.length > 0;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        {/* Soft top scrim fades in on scroll so the floating pills stay legible
            over bright ambient artwork. */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-black/70 via-black/25 to-transparent transition-opacity duration-500",
            scrolled ? "opacity-100" : "opacity-0",
          )}
        />
        <div className="relative px-3 pt-2.5 sm:px-4 sm:pt-3 lg:mx-auto lg:max-w-[1600px] lg:px-10 lg:pt-3">
          {/* On phones/tablets the whole top bar floats as one glass capsule
              (like the bottom tab bar); desktop keeps its separate pills. */}
          <div className="site-nav-frost relative mx-auto flex h-[54px] max-w-[1600px] items-center justify-between gap-3 rounded-full border-0 bg-black/30 px-2.5 shadow-[0_10px_34px_rgba(0,0,0,0.42)] backdrop-blur-xl backdrop-saturate-150 sm:h-[56px] sm:px-3 lg:mx-auto lg:h-[58px] lg:max-w-[1440px] lg:rounded-full lg:bg-black/25 lg:px-3 lg:shadow-[0_12px_36px_rgba(0,0,0,0.24)] lg:backdrop-blur-2xl lg:backdrop-saturate-150">
          {/* Brand stays visible: full wordmark at the top, compact mark on scroll. */}
          <div className="flex shrink-0 items-center">
            <Logo compact={scrolled} />
          </div>

          <nav aria-label="Primary" className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
            {/* 7movies-style pill: frosted blur, hairline border, white active tab */}
            <div className="flex h-[46px] items-center gap-1 rounded-full bg-black/35 p-1 text-white shadow-[0_8px_32px_rgba(0,0,0,0.28)] backdrop-blur-2xl backdrop-saturate-150">
              {NAV.map((link) => {
                const active = isActive(link.href, link.label);
                return (
                  <Link
                    key={link.label}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "grid h-9 w-[74px] place-items-center rounded-full text-[13px] font-semibold transition duration-200 active:scale-[0.97]",
                      active ? "bg-white text-neutral-900" : "text-white/80 hover:bg-white/10 hover:text-white",
                    )}
                  >
                    <span className="inline-flex items-center">
                      {link.label}
                      {link.label === "List" && ids.length > 0 ? (
                        <span
                          className={cn(
                            "ml-1.5 inline-grid h-4 min-w-4 place-items-center rounded-full px-1 text-[9px] font-bold",
                            active ? "bg-neutral-900 text-white" : "bg-white text-black",
                          )}
                        >
                          {ids.length}
                        </span>
                      ) : null}
                    </span>
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {/* Right-side actions — frosted pill on desktop; inside the floating
                capsule on phones the outer surface provides the glass. */}
            <div
              className="flex h-10 items-center gap-0.5 rounded-full text-white [&_svg]:size-[18px] lg:h-[46px] lg:gap-1 lg:bg-black/35 lg:p-1 lg:shadow-[0_8px_32px_rgba(0,0,0,0.28)] lg:backdrop-blur-2xl lg:backdrop-saturate-150"
              role="toolbar"
              aria-label="Quick actions"
            >
              <button
                type="button"
                onClick={open}
                aria-label="Search (Ctrl K)"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-lg:h-10 max-lg:w-10"
              >
                <Search />
              </button>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setBellOpen((v) => !v);
                }}
                aria-label="New episodes"
                aria-expanded={bellOpen}
                className="relative grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-lg:h-10 max-lg:w-10 max-sm:hidden"
              >
                <Bell />
                {hasNewEpisodes ? (
                  <span aria-hidden className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-sky-300" />
                ) : null}
              </button>
              <Link
                href="/ai"
                aria-label="Ariia — AI features"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-lg:h-10 max-lg:w-10 max-sm:hidden"
              >
                <Sparkles />
              </Link>
              <Link
                href="/settings"
                aria-label="Settings"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-lg:h-10 max-lg:w-10 max-sm:hidden"
              >
                <Settings />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setBellOpen(false);
                  setMoreOpen((v) => !v);
                }}
                aria-label="More options"
                aria-expanded={moreOpen}
                className="relative grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-lg:h-10 max-lg:w-10 sm:hidden"
              >
                <Ellipsis />
                {hasNewEpisodes ? (
                  <span aria-hidden className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-sky-300" />
                ) : null}
              </button>
            </div>

            {ProfileMenuComp ? (
              <ProfileMenuComp />
            ) : (
              <button
                type="button"
                aria-label={user ? `Account menu for ${user.name}` : "Account menu — sign in"}
                className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-white/25 bg-black/40 shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-2xl backdrop-saturate-150 transition hover:bg-black/50 active:scale-95"
                onPointerEnter={preloadProfile}
                onFocus={preloadProfile}
                onClick={() => {
                  setProfileWanted(true);
                  preloadProfile();
                }}
              >
                <span className="relative grid place-items-center">
                  {user ? (
                    <PersonAvatar name={user.name} className="h-8 w-8 text-[11px]" />
                  ) : (
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-brass to-brass-dim text-void">
                      <UserRound size={15} strokeWidth={2.2} />
                    </span>
                  )}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-black/40",
                      user ? "bg-emerald-400" : "bg-white/40",
                    )}
                  />
                </span>
              </button>
            )}
          </div>
          </div>
        </div>

        {bellOpen ? (
          <>
            <button
              type="button"
              aria-label="Close notifications"
              className="fixed inset-0 -z-0 cursor-default"
              onClick={() => setBellOpen(false)}
            />
            <div className="fade-up absolute right-3 top-[72px] z-10 w-[min(340px,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-white/15 bg-[#0b0b0b]/90 shadow-[0_30px_80px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:right-6 sm:top-[80px] lg:right-10 lg:top-[76px]">
              <div className="px-5 pb-3 pt-4">
                <p className="text-[15px] font-semibold text-white">New Episodes</p>
                <p className="mt-0.5 text-[12px] text-white/65">From your watchlist this week</p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-white/[0.07] px-5 py-3.5">
                <div>
                  <p className="text-[13.5px] font-semibold text-white">Device notifications</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-white/65">
                    {settings.episodeNotifications
                      ? "Episode alerts are on for this device."
                      : "Episode alerts are off. Turn them on to see the bell."}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.episodeNotifications}
                  aria-label="New episode notifications"
                  onClick={() => updateSettings({ episodeNotifications: !settings.episodeNotifications })}
                  className={cn(
                    "relative h-7 w-[46px] shrink-0 rounded-[10px] transition duration-200",
                    settings.episodeNotifications ? "bg-white" : "bg-white/[0.15]",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-1 h-5 w-5 rounded-[10px] transition-all duration-200",
                      settings.episodeNotifications ? "left-[24px] bg-black" : "left-1 bg-neutral-300",
                    )}
                  />
                </button>
              </div>
              <div className="border-t border-white/[0.07] px-3 py-3">
                {watchlistNew.length > 0 ? (
                  <ul className="flex flex-col gap-0.5">
                    {watchlistNew.slice(0, 5).map((episode) => (
                      <li key={`${episode.film.slug}-s${episode.season}e${episode.episode}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            openPlayer(episode.film, { season: episode.season, episode: episode.episode });
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-[10px] px-2 py-2 text-left transition hover:bg-white/[0.07]"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-[13px] font-medium text-white">
                              {episode.film.title}
                            </span>
                            <span className="block truncate text-[11.5px] text-white/65">
                              S{episode.season} E{episode.episode} · {episode.episodeName}
                            </span>
                          </span>
                          <Play size={14} className="shrink-0 fill-white text-white" aria-hidden />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-2 py-4 text-center text-[13px] text-white/65">
                    {ids.length === 0
                      ? "Add series to My List to get episode alerts."
                      : !episodesLoaded
                        ? "Checking for new episodes…"
                        : "No new episodes from your watchlist."}
                  </p>
                )}
              </div>
            </div>
          </>
        ) : null}
      </header>

      {/* Phone "More" sheet: AI, Settings and Notifications live here on
          small screens, where the top bar only has room for search. */}
      {moreOpen ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
            className="modal-backdrop-in fixed inset-0 z-[60] cursor-default bg-black/60 backdrop-blur-sm sm:hidden"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More options"
            className="fade-up fixed inset-x-0 bottom-0 z-[61] rounded-t-[22px] border-t border-white/15 bg-[#0b0b0b]/95 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-20px_60px_rgba(0,0,0,0.7)] backdrop-blur-2xl sm:hidden"
          >
            <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-[10px] bg-white/30" />
            <div className="flex items-center justify-between px-1 pb-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/65">More</p>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="grid h-8 w-8 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid gap-1 pb-1">
              <Link
                href="/ai"
                onClick={() => setMoreOpen(false)}
                className="flex h-12 items-center gap-3 rounded-[10px] px-3 text-[15px] font-semibold text-white transition hover:bg-white/[0.07]"
              >
                <Sparkles size={18} className="text-sky-300" aria-hidden />
                Ariia AI
              </Link>
              <Link
                href="/settings"
                onClick={() => setMoreOpen(false)}
                className="flex h-12 items-center gap-3 rounded-[10px] px-3 text-[15px] font-semibold text-white transition hover:bg-white/[0.07]"
              >
                <Settings size={18} aria-hidden />
                Settings
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  setBellOpen(true);
                }}
                className="flex h-12 items-center gap-3 rounded-[10px] px-3 text-left text-[15px] font-semibold text-white transition hover:bg-white/[0.07]"
              >
                <span className="relative grid place-items-center">
                  <Bell size={18} aria-hidden />
                  {hasNewEpisodes ? (
                    <span aria-hidden className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-sky-300" />
                  ) : null}
                </span>
                New episodes
                {watchlistNew.length > 0 ? (
                  <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold tabular-nums text-white/80">
                    {watchlistNew.length}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </>
      ) : null}

      {/* Mobile/tablet floating tab bar — same plain frosted pill as the top nav */}
      <nav
        aria-label="Mobile"
        className="fixed inset-x-3 bottom-5 z-40 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="relative mx-auto w-full max-w-[400px]">
          <div className="flex w-full items-center gap-1 rounded-full bg-black/35 p-1 text-white shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl backdrop-saturate-150">
            {NAV.map((link) => {
              const Icon = link.icon;
              const active = isActive(link.href, link.label);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex flex-1 flex-col items-center justify-center gap-[3px] rounded-full py-1.5 text-[9px] font-semibold leading-none transition duration-200 active:scale-[0.97]",
                    active ? "bg-white text-neutral-900" : "text-white/70 hover:text-white",
                  )}
                >
                  <span className="relative">
                    <Icon size={17} className={active ? "fill-neutral-900/25" : undefined} />
                    {link.label === "List" && ids.length > 0 ? (
                      <span
                        className={cn(
                          "absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[8px] font-bold",
                          active ? "bg-neutral-900 text-white" : "bg-white text-black",
                        )}
                      >
                        {ids.length}
                      </span>
                    ) : null}
                  </span>
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}
