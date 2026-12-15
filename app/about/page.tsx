import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getFilms, volume } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "About",
  description:
    "Amovies is a cinematic streaming front-end — liquid-glass controls, IMDb / Rotten Tomatoes / Metacritic / user scores on every title, and a player shell ready for your streaming server.",
};

const technology = [
  {
    title: "Signed delivery",
    body: "Every self-hosted source is served through a short-lived HMAC-signed URL. Links expire, paths stay private, and hotlinking is pointless.",
  },
  {
    title: "Range streaming",
    body: "HTTP range requests let you seek instantly instead of downloading the whole file. The same route serves HLS playlists with rewritten, signed segments.",
  },
  {
    title: "Adaptive when you want it",
    body: "hls.js unlocks quality levels, automatic switching, and recovery from network hiccups — with a direct-file fallback if a stream fails.",
  },
  {
    title: "A player, not a widget",
    body: "Keyboard shortcuts, resume points, captions, picture-in-picture, playback speed, and controls that get out of the way.",
  },
];

export default async function AboutPage() {
  const films = await getFilms();
  return (
    <main className="pb-28">
      <section className="relative overflow-hidden pb-6 pt-28 sm:pt-40">
        <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[520px] bg-[radial-gradient(60%_70%_at_30%_0%,rgba(216,165,102,0.12),transparent_70%)]" />
        <div className="shell">
          <p className="eyebrow">About Amovies</p>
          <h1 className="mt-4 max-w-4xl font-display text-[clamp(3.4rem,7vw,6.6rem)] leading-[0.88] tracking-[-0.02em] text-bone text-balance">
            A quieter way <span className="italic text-brass-hi">to watch.</span>
          </h1>
          <p className="mt-7 max-w-2xl text-[14.5px] leading-relaxed text-mist">
            Amovies is built around a simple idea: know before you press play.
            Every title carries its IMDb, Rotten Tomatoes, Metacritic and user scores,
            its cast and crew — presented with the same care as a cinema. {volume} mixes
            modern blockbusters and prestige series with seven open films made by the
            Blender Foundation and Studio, which stream for real.
          </p>
        </div>
      </section>

      <div className="shell mt-14">
        <div className="grid gap-14 lg:grid-cols-[200px_1fr] lg:gap-20">
          <nav className="hidden self-start lg:sticky lg:top-28 lg:block" aria-label="About sections">
            <p className="eyebrow text-white/35">On this page</p>
            <ul className="mt-4 space-y-2.5 text-[12px] text-mist">
              <li><a href="#idea" className="transition hover:text-bone">The idea</a></li>
              <li><a href="#technology" className="transition hover:text-bone">How it plays</a></li>
              <li><a href="#ratings" className="transition hover:text-bone">Ratings explained</a></li>
              <li><a href="#licensing" className="transition hover:text-bone">Licensing</a></li>
              <li><a href="#attribution" className="transition hover:text-bone">Film credits</a></li>
            </ul>
          </nav>

          <div className="max-w-3xl space-y-16">
            <section id="idea" className="scroll-mt-28">
              <h2 className="font-display text-3xl text-bone sm:text-4xl">The idea</h2>
              <p className="mt-4 text-[14px] leading-relaxed text-mist">
                Streaming killed the video store and replaced it with a firehose. We
                wanted the opposite: a room with a point of view, where every title is
                there because someone chose it. That means fewer films, better
                presentation, and a player that respects both the work and your
                attention.
              </p>
              <p className="mt-4 text-[14px] leading-relaxed text-mist">
                The catalog here is deliberately open. Each film is published under a
                Creative Commons Attribution licence, which means it can be watched,
                shared, remixed, and studied without a middleman. It is also a working
                demonstration of how to present licensed films properly.
              </p>
              <Link
                href="/films"
                className="group mt-6 inline-flex items-center gap-2 border-b border-brass/40 pb-1 text-[10px] font-medium uppercase tracking-[0.2em] text-brass-hi transition hover:border-brass"
              >
                Watch the collection
                <ArrowRight size={13} className="transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            </section>

            <section id="technology" className="scroll-mt-28">
              <h2 className="font-display text-3xl text-bone sm:text-4xl">How it plays</h2>
              <p className="mt-4 text-[14px] leading-relaxed text-mist">
                The player is custom-built on the native video element, with hls.js for
                adaptive streams. Everything is designed to stay out of the way until
                you need it.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {technology.map((item, index) => (
                  <div key={item.title} className="rounded-xl border border-white/10 bg-panel/50 p-4">
                    <span className="text-[9px] uppercase tracking-[0.22em] text-brass">
                      0{index + 1}
                    </span>
                    <p className="mt-2 text-[13px] font-medium text-bone">{item.title}</p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-mist">{item.body}</p>
                  </div>
                ))}
              </div>
            </section>

            <section id="ratings" className="scroll-mt-28">
              <h2 className="font-display text-3xl text-bone sm:text-4xl">Ratings explained</h2>
              <p className="mt-4 text-[14px] leading-relaxed text-mist">
                Four scores, four temperaments. <strong className="text-bone">IMDb</strong> is the crowd
                verdict out of ten. <strong className="text-bone">Rotten Tomatoes</strong> is the critics&rsquo;
                percentage. <strong className="text-bone">Metacritic</strong> compresses reviewers into a
                hundred-point scale — green is praise, yellow is mixed, red is a warning. And{" "}
                <strong className="text-bone">User Score</strong> is our own community rating, served
                straight from our servers. When sources disagree — a 9.0 on IMDb and a 73% on
                Rotten Tomatoes, say — that gap is usually the most interesting thing about a film.
              </p>
            </section>

            <section id="licensing" className="scroll-mt-28">
              <h2 className="font-display text-3xl text-bone sm:text-4xl">Licensing</h2>
              <p className="mt-4 text-[14px] leading-relaxed text-mist">
                Every film in this demonstration catalog is a Blender open movie,
                released under Creative Commons Attribution. You are free to watch,
                share, and adapt them, provided you credit the filmmakers. No
                unlicensed content is hosted here.
              </p>
              <div className="mt-5 rounded-xl border border-brass/20 bg-brass/[0.04] p-5">
                <p className="text-[12px] leading-relaxed text-brass-hi/80">
                  Deploying this site with your own catalog? Replace the demo entries in{" "}
                  <code className="rounded bg-white/5 px-1.5 py-0.5 text-[11px] text-bone">lib/movies-data.ts</code>{" "}
                  with content you own or have licensed, and set{" "}
                  <code className="rounded bg-white/5 px-1.5 py-0.5 text-[11px] text-bone">MEDIA_SECRET</code>{" "}
                  and <code className="rounded bg-white/5 px-1.5 py-0.5 text-[11px] text-bone">MEDIA_ROOT</code>.
                  The README covers the pipeline end to end.
                </p>
              </div>
              <p className="mt-4 text-[12px] leading-relaxed text-dim">
                Poster art remains the property of the respective productions and is used
                under the same licences. “Blender” and the individual film titles are the
                marks of their owners; nothing here implies endorsement.
              </p>
            </section>

            <section id="attribution" className="scroll-mt-28">
              <h2 className="font-display text-3xl text-bone sm:text-4xl">Film credits</h2>
              <ul className="mt-5 divide-y divide-white/10 border-y border-white/10">
                {films.map((film) => (
                  <li key={film.slug} className="flex items-center gap-4 py-4">
                    <div className="relative h-[66px] w-[44px] shrink-0 overflow-hidden rounded ring-1 ring-white/10">
                      <Image
                        src={film.poster}
                        alt=""
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/film/${film.slug}`}
                        className="font-display text-xl text-bone transition hover:text-brass-hi"
                      >
                        {film.title}
                      </Link>
                      <p className="mt-0.5 truncate text-[11px] text-mist">
                        {film.year} · {film.director} · {film.studio}
                      </p>
                    </div>
                    <a
                      href={film.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="shrink-0 text-[9px] uppercase tracking-[0.16em] text-dim transition hover:text-brass"
                    >
                      {film.license}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
