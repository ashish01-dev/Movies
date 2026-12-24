"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/layout/logo";

const columns = [
  {
    title: "Browse",
    links: [
      { href: "/films", label: "Movies" },
      { href: "/films?type=series", label: "Series" },
      { href: "/films?tab=list", label: "My List" },
    ],
  },
  {
    title: "About",
    links: [
      { href: "/about", label: "About Amovies" },
      { href: "/about#ratings", label: "Ratings explained" },
      { href: "/about#technology", label: "How it plays" },
    ],
  },
];

export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/watch")) return null;

  return (
    <footer className="relative z-10 border-t border-white/[0.06] bg-black">
      <div className="shell pb-10 pt-14">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-neutral-500">
              Movies and series with IMDb, Rotten Tomatoes, Metacritic and user scores on every
              title — so you know before you press play.
            </p>
          </div>

          {columns.map((col) => (
            <div key={col.title}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">{col.title}</p>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((item) => (
                  <li key={item.href + item.label}>
                    <Link href={item.href} className="text-[13.5px] text-neutral-400 transition-colors hover:text-white">
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-white/[0.06] pt-6 text-[11.5px] leading-relaxed text-neutral-500">
          <p className="max-w-2xl">
            Amovies does not host any media files — titles play through third-party sources. The
            open-cinema shorts stream under Creative Commons licences; title metadata and artwork
            come from TMDB.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>© {new Date().getFullYear()} Amovies</span>
            <Link href="/about#licensing" className="transition hover:text-white">Licensing</Link>
            <Link href="/settings" className="transition hover:text-white">Settings</Link>
          </div>
        </div>
        <div className="h-20 lg:hidden" style={{ height: "calc(5rem + env(safe-area-inset-bottom))" }} aria-hidden />
      </div>
    </footer>
  );
}
