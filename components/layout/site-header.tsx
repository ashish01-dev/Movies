"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Clapperboard,
  Compass,
  Home,
  ListVideo,
  Search,
  Settings,
  Sparkles,
  Tv,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FC } from "react";
import { Logo } from "@/components/layout/logo";
import { PersonAvatar } from "@/components/media/person-avatar";
import { useAuth } from "@/components/auth/auth-provider";
import { useMyList } from "@/components/auth/my-list-provider";
import { useSearchPalette } from "@/components/auth/search-provider";

import { useSettings, updateSettings } from "@/lib/settings";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/format";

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

function DiscordIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515a.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25a.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892a.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892a.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418Z" />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { open, films } = useSearchPalette();
  const { ids } = useMyList();
  const { user } = useAuth();
  const settings = useSettings();
  const [bellOpen, setBellOpen] = useState(false);
  const [profileWanted, setProfileWanted] = useState(false);
  const [ProfileMenuComp, setProfileMenuComp] = useState<ProfileMenuComp | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setBellOpen(false), [pathname]);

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

  const watchlistTitles = ids
    .map((slug) => films.find((f) => f.slug === slug))
    .filter(Boolean)
    .slice(0, 4);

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
        <div className="relative mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-5 sm:h-[72px] sm:px-8 lg:px-12">
          <div
            className={cn(
              "shrink-0 overflow-hidden transition-all duration-300 ease-out",
              scrolled ? "pointer-events-none w-0 -translate-x-3 opacity-0" : "w-auto translate-x-0 opacity-100",
            )}
            aria-hidden={scrolled}
          >
            <Logo />
          </div>

          <nav aria-label="Primary" className="absolute left-1/2 hidden -translate-x-1/2 lg:block">
            {/* 7movies-style pill: frosted blur, hairline border, white active tab */}
            <div className="flex h-[46px] items-center gap-1 rounded-full border border-white/20 bg-black/25 p-1 text-white shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150">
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
            {/* Right-side actions — same frosted pill as the center nav (7movies-style) */}
            <div
              className="flex h-[46px] items-center gap-1 rounded-full border border-white/20 bg-black/25 p-1 text-white shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150 [&_svg]:size-[18px]"
              role="toolbar"
              aria-label="Quick actions"
            >
              <button
                type="button"
                onClick={open}
                aria-label="Search (Ctrl K)"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95"
              >
                <Search />
              </button>
              <button
                type="button"
                onClick={() => setBellOpen((v) => !v)}
                aria-label="New episodes"
                aria-expanded={bellOpen}
                className="relative grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-sm:hidden"
              >
                <Bell />
                {settings.episodeNotifications ? (
                  <span aria-hidden className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-sky-300" />
                ) : null}
              </button>
              <Link
                href="/ai"
                aria-label="Ariia — AI features"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-sm:hidden"
              >
                <Sparkles />
              </Link>
              <Link
                href="/settings"
                aria-label="Settings"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-sm:hidden"
              >
                <Settings />
              </Link>
              <button
                type="button"
                aria-label="Discord community"
                className="grid h-9 w-9 place-items-center rounded-full text-white/80 transition duration-200 hover:bg-white/10 hover:text-white active:scale-95 max-sm:hidden"
                onClick={() => toast("Community Discord", { description: "Your Discord invite link goes here." })}
              >
                <DiscordIcon size={17} />
              </button>
            </div>

            {ProfileMenuComp ? (
              <ProfileMenuComp />
            ) : (
              <button
                type="button"
                aria-label={user ? `Account menu for ${user.name}` : "Account menu — sign in"}
                className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full border border-white/20 bg-black/25 shadow-[0_8px_32px_rgba(0,0,0,0.35)] backdrop-blur-xl backdrop-saturate-150 transition hover:bg-black/40 active:scale-95"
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

        {bellOpen ? (
          <>
            <button
              type="button"
              aria-label="Close notifications"
              className="fixed inset-0 -z-0 cursor-default"
              onClick={() => setBellOpen(false)}
            />
            <div className="fade-up absolute right-4 top-[76px] z-10 w-[min(340px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-white/15 bg-[#0b0b0b]/80 shadow-[0_30px_80px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:right-6 lg:right-10">
              <div className="px-5 pb-3 pt-4">
                <p className="text-[15px] font-semibold text-white">New Episodes</p>
                <p className="mt-0.5 text-[12px] text-neutral-500">From your watchlist this week</p>
              </div>
              <div className="flex items-center justify-between gap-4 border-t border-white/[0.07] px-5 py-3.5">
                <div>
                  <p className="text-[13.5px] font-semibold text-white">Device notifications</p>
                  <p className="mt-0.5 text-[12px] leading-snug text-neutral-500">
                    {user ? "Episode alerts are on for this device." : "Sign in to get new episode alerts on this device."}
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
              <div className="border-t border-white/[0.07] px-5 py-4">
                {watchlistTitles.length > 0 ? (
                  <ul className="flex flex-col gap-2.5">
                    {watchlistTitles.map((f) => (
                      <li key={f!.slug} className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="truncate font-medium text-white">{f!.title}</span>
                        <span className="shrink-0 text-[11px] text-neutral-500">New episode out now</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-3 text-center text-[13px] text-neutral-500">No unread episode notifications</p>
                )}
              </div>
            </div>
          </>
        ) : null}
      </header>

      {/* Mobile/tablet floating tab bar — same plain frosted pill as the top nav */}
      <nav
        aria-label="Mobile"
        className="fixed inset-x-2 bottom-2 z-40 lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="relative mx-auto w-full max-w-[400px]">
          <div className="flex w-full items-center gap-1 rounded-full border border-white/20 bg-black/30 p-1 text-white shadow-[0_8px_32px_rgba(0,0,0,0.4)] backdrop-blur-xl backdrop-saturate-150">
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
