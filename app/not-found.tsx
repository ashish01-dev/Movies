import Image from "next/image";
import Link from "next/link";
import { Clapperboard, Home, Search } from "lucide-react";
import { getFilms } from "@/lib/server/catalog";

export default async function NotFound() {
  const posters = (await getFilms().catch(() => [])).slice(0, 8);

  return (
    <main className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden px-6 py-32 text-center">
      {/* Faint poster strip behind the message */}
      {posters.length > 0 ? (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-[54%] flex -translate-y-1/2 justify-center gap-3 opacity-[0.16] [mask-image:linear-gradient(90deg,transparent,black_25%,black_75%,transparent)]">
          {posters.map((film, i) => (
            <div
              key={film.slug}
              className="relative aspect-[2/3] w-[104px] shrink-0 overflow-hidden rounded-xl sm:w-[130px]"
              style={{ transform: `rotate(${[-4, 2, -2, 3, -3, 2, -1, 4][i % 8]}deg) translateY(${[10, -14, 6, -8, 12, -10, 4, -6][i % 8]}px)` }}
            >
              <Image src={film.poster} alt="" fill sizes="130px" className="object-cover" />
            </div>
          ))}
        </div>
      ) : null}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_45%_at_50%_45%,transparent_40%,#000_88%)]" />

      <div className="relative">
        <p className="text-[13px] font-semibold uppercase tracking-[0.24em] text-neutral-500">Error · Reel missing</p>
        <p className="mt-4 text-[clamp(6rem,18vw,11rem)] font-medium leading-none tracking-tight text-white">404</p>
        <h1 className="mx-auto mt-2 max-w-md text-[26px] font-medium leading-snug text-white sm:text-[30px]">
          This one isn&rsquo;t in the archive.
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-[14px] leading-relaxed text-neutral-400">
          The page you were looking for has been recut, moved, or never existed.
          The collection is still where you left it.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-white px-6 text-[14.5px] font-semibold text-black transition hover:bg-white/85 active:scale-[0.98]"
          >
            <Home size={16} /> Back home
          </Link>
          <Link
            href="/discover"
            className="inline-flex h-11 items-center gap-2 rounded-[10px] border border-white/20 bg-white/[0.04] px-6 text-[14.5px] font-semibold text-white transition hover:border-white/45 hover:bg-white/[0.08] active:scale-[0.98]"
          >
            <Clapperboard size={16} /> Browse movies
          </Link>
          <Link
            href="/search"
            aria-label="Search titles"
            className="grid h-11 w-11 place-items-center rounded-[10px] border border-white/20 bg-white/[0.04] text-white transition hover:border-white/45 hover:bg-white/[0.08] active:scale-95"
          >
            <Search size={17} />
          </Link>
        </div>
      </div>
    </main>
  );
}
