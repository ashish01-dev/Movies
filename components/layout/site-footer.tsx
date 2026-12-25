"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Clapperboard, Compass, Settings } from "lucide-react";
import { Logo } from "@/components/layout/logo";

const linkGroups = [
  {
    title: "Explore",
    links: [
      { href: "/movies", label: "Movies" },
      { href: "/series", label: "Series" },
      { href: "/discover", label: "Discover" },
      { href: "/films", label: "Full catalog" },
    ],
  },
  {
    title: "Your space",
    links: [
      { href: "/list", label: "My list" },
      { href: "/for-you", label: "For you" },
      { href: "/search", label: "Search" },
      { href: "/settings", label: "Settings" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "About Amovies" },
      { href: "/about#ratings", label: "Ratings guide" },
      { href: "/about#licensing", label: "Licensing" },
      { href: "/about#technology", label: "How it plays" },
    ],
  },
];

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/watch")) return null;

  return (
    <footer className="relative z-10 mt-20 overflow-hidden border-t border-white/[0.08] bg-[#08090b]">
      <div aria-hidden className="pointer-events-none absolute -top-48 left-[12%] h-[340px] w-[520px] rounded-full bg-sky-500/[0.08] blur-[110px]" />
      <div aria-hidden className="pointer-events-none absolute -right-24 top-20 h-[300px] w-[420px] rounded-full bg-violet-500/[0.07] blur-[100px]" />
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />

      <div className="shell relative pb-8 pt-12 sm:pt-16">
        <section className="flex flex-col gap-3 border-b border-white/[0.08] py-7 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brass/80">The Amovies collection</p>
            <h2 className="mt-1.5 font-display text-[20px] font-semibold tracking-tight text-white sm:text-[23px]">
              Find your next film.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link href="/discover" className="inline-flex items-center gap-2 text-[13px] font-medium text-white/75 transition hover:text-white">
              <Compass size={15} /> Discover
            </Link>
            <Link href="/search" className="inline-flex items-center gap-2 text-[13px] font-medium text-white/75 transition hover:text-white">
              <Clapperboard size={15} /> Search films
            </Link>
            <Link href="/films" className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-white transition hover:text-brass">
              Browse all <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        <div className="grid gap-10 border-b border-white/[0.08] py-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_repeat(3,1fr)] lg:gap-8 lg:py-12">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-[13px] leading-relaxed text-white/50">
              A calmer way to choose what to watch. Curated picks, useful ratings, and a little more care around every title.
            </p>
            <Link href="/about" className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-white/65 transition hover:text-white">
              The story behind Amovies <ArrowRight size={13} />
            </Link>
          </div>

          {linkGroups.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/35">{group.title}</h3>
              <ul className="mt-4 grid gap-3">
                {group.links.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="text-[13px] text-white/60 transition hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="flex flex-col gap-4 pt-5 text-[11px] text-white/35 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Amovies. Made for movie nights.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>Metadata and artwork by TMDB</span>
            <Link href="/about#licensing" className="transition hover:text-white/70">Open cinema & licensing</Link>
            <Link href="/settings" aria-label="Settings" className="inline-flex items-center gap-1.5 transition hover:text-white/70">
              <Settings size={12} /> Settings
            </Link>
          </div>
        </div>
        <div className="h-20 lg:hidden" style={{ height: "calc(5rem + env(safe-area-inset-bottom))" }} aria-hidden />
      </div>
    </footer>
  );
}
