import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Award, ChevronDown, Quote } from "lucide-react";
import { EpisodePicker } from "@/components/media/episode-picker";
import { FilmActions, YourRating } from "@/components/media/film-actions";
import { FilmRow } from "@/components/cards/film-row";
import { Reveal } from "@/components/media/reveal";
import { PersonAvatar } from "@/components/media/person-avatar";
import { RatingChips, RatingsPanel } from "@/components/media/rating-chip";
import { Spoiler } from "@/components/media/spoiler";
import { WatchProviders } from "@/components/media/watch-providers";
import { getFilm, getFilms, getRelated } from "@/lib/server/catalog";
import { backdropOf, getRatings, hasRatings } from "@/lib/ratings";
import { formatRuntime, initials } from "@/lib/format";
import type { CastMember, Film } from "@/lib/types";

export async function generateStaticParams() {
  const films = await getFilms();
  return films.map((film) => ({ slug: film.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const film = await getFilm(slug);
  if (!film) return { title: "Not found" };
  const r = getRatings(film);
  const ratingLabel =
    r.imdb !== undefined ? ` — IMDb ${r.imdb.toFixed(1)}` : r.tmdb !== undefined ? ` — TMDB ${r.tmdb.toFixed(1)}` : "";

  return {
    title: `${film.title} (${film.year})`,
    description: film.synopsis,
    openGraph: {
      title: `${film.title} (${film.year})${ratingLabel}`,
      description: film.synopsis,
      type: "video.movie",
      images: [{ url: backdropOf(film), width: 1280, height: 720, alt: `${film.title} backdrop` }],
    },
  };
}

function portraitStyle(name: string): React.CSSProperties {
  const palettes = [
    ["#b98a4e", "#3d2c17"],
    ["#8aa9c9", "#24344a"],
    ["#a8b48a", "#2e3a22"],
    ["#c98a7a", "#3d2721"],
    ["#a99ac9", "#2e2742"],
    ["#7fb8a8", "#1d3430"],
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % palettes.length;
  const [light, dark] = palettes[hash] ?? palettes[0];
  return {
    background: `radial-gradient(130% 110% at 30% 15%, ${light}66, transparent 60%), linear-gradient(160deg, ${dark}, #0a0a0a)`,
  };
}

function castOf(film: Film): CastMember[] {
  if (film.castDetails && film.castDetails.length > 0) return film.castDetails;
  return film.cast.map((name) => ({ name }));
}

export default async function FilmPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [allFilms, film] = await Promise.all([getFilms(), getFilm(slug)]);
  if (!film) notFound();

  const related = getRelated(allFilms, film);
  const ratings = getRatings(film);
  const isSeries = film.contentKind === "series";
  const cast = castOf(film);
  const isOpenShort = film.sources.length > 0;
  const writers = film.writers?.length ? film.writers : [film.director];

  const details: Array<[string, string]> = [
    ["Director", film.director],
    ["Writers", writers.join(", ")],
    ["Studio", film.studio],
    ["Release date", film.releaseDate ?? String(film.year)],
    ["Country", film.country ?? "—"],
    ["Language", film.language ?? "English"],
    [
      "Runtime",
      isSeries
        ? `${film.episodes ?? "—"} episodes · ${formatRuntime(film.runtime)} each`
        : formatRuntime(film.runtime),
    ],
    ["Certification", film.certification],
    ["Quality", film.quality ?? "HD"],
  ];

  const faqs = [
    {
      q: `Where can I watch ${film.title}?`,
      a: isOpenShort
        ? "Right here — this is an open-cinema short that streams from the archive in HD. Press Play above, pop the sound up, and enjoy."
        : "Streaming arrives with the playing server (next step). For now this page is a full metadata preview: ratings, cast, reviews and recommendations — Play opens the player shell so you can see the experience end to end.",
    },
    {
      q: "Which quality and formats?",
      a: `${film.quality ?? "HD"} presentation with 5.1 surround where the source allows, English subtitles, and resume-points across devices once accounts sync. The player shell already supports seek, volume and fullscreen — the server just plugs into it.`,
    },
    {
      q: "Can I download or take it offline?",
      a: isOpenShort
        ? `Yes — as a Creative Commons release (${film.license}) you can download, share and remix ${film.title} with attribution.`
        : "Offline downloads land with the streaming server. On this device today, My List and your ratings are saved in your browser.",
    },
  ];

  return (
    <main className="relative overflow-x-clip pb-24">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[82vh] overflow-hidden">
        <Image src={backdropOf(film)} alt="" fill priority sizes="100vw" className="object-cover object-[50%_18%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-black/55 to-black" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/30 to-transparent" />
      </div>

      <div className="shell relative pt-24 sm:pt-32">
        <Link
          href="/discover"
          className="inline-flex items-center gap-2 rounded-[10px] border border-white/15 bg-black/40 px-4 py-2 text-[12px] font-medium text-white/80 backdrop-blur transition hover:border-white/40 hover:text-white"
        >
          <ArrowLeft size={14} /> All titles
        </Link>

        <div className="mt-10 grid items-start gap-10 md:grid-cols-[248px_minmax(0,1fr)] lg:grid-cols-[288px_minmax(0,1fr)] lg:gap-14">
          <div className="mx-auto w-full max-w-[288px] md:mx-0">
            <div className="relative aspect-[2/3] overflow-hidden rounded-xl ring-1 ring-white/15 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]">
              <Image
                src={film.poster.replace("/w500/", "/w780/")}
                alt={`${film.title} poster`}
                fill
                priority
                sizes="(max-width: 768px) 288px, 288px"
                className="object-cover"
              />
              {ratings.imdb !== undefined ? (
                <span className="absolute bottom-3 left-3 rounded-md bg-[#f5c518] px-2 py-1 text-[11px] font-bold tabular-nums text-black">
                  IMDb {ratings.imdb.toFixed(1)}
                </span>
              ) : null}
              {ratings.rottenTomatoes !== undefined ? (
                <span className="absolute bottom-3 right-3 rounded-md bg-black/65 px-2 py-1 text-[11px] font-semibold tabular-nums text-white">
                  {ratings.rottenTomatoes}% RT
                </span>
              ) : null}
            </div>

            <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-4">
              <YourRating slug={film.slug} title={film.title} />
            </div>
          </div>

          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
              {isSeries ? "Series" : "Movie"}
              <span className="mx-2 text-white/25">•</span>
              {film.collection ?? "Amovies"}
              {film.awards ? (
                <span className="ml-3 inline-flex items-center gap-1.5 normal-case tracking-normal text-white/70">
                  <Award size={13} className="text-[#f5c518]" /> {film.awards.split("·")[0]}
                </span>
              ) : null}
            </p>

            <h1 className="sr-only">{film.title}</h1>
            {film.logo ? (
              <div className="relative mt-3 h-[84px] w-[min(520px,82vw)] sm:h-[100px]" aria-hidden>
                <Image
                  src={film.logo}
                  alt=""
                  fill
                  priority
                  sizes="(max-width: 768px) 82vw, 520px"
                  className="object-contain object-left-bottom drop-shadow-[0_6px_24px_rgba(0,0,0,0.55)]"
                />
              </div>
            ) : (
              <p aria-hidden className="mt-3 max-w-[18ch] text-[clamp(2.3rem,5.5vw,4.4rem)] font-extrabold leading-[1.02] tracking-[-0.02em] text-white">
                {film.title}
              </p>
            )}
            <p className="mt-3 max-w-xl text-[16px] text-white/65">{film.tagline}</p>

            <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-2">
              {hasRatings(ratings) ? (
                <>
                  <RatingChips film={film} />
                  <span aria-hidden className="text-white/35">•</span>
                </>
              ) : null}
              <span className="text-[13px] font-semibold text-white">{film.year}</span>
              <span aria-hidden className="text-white/35">•</span>
              <span className="text-[13px] font-semibold text-white">
                {isSeries ? `${film.seasons ?? 1} Season${(film.seasons ?? 1) === 1 ? "" : "s"} · ${film.episodes ?? "—"} Episodes` : formatRuntime(film.runtime)}
              </span>
              <span aria-hidden className="text-white/35">•</span>
              <span className="text-[13px] font-medium text-white/85">{film.genres.join(", ")}</span>
              <span className="rounded-md border border-white/25 px-1.5 py-0.5 text-[10px] font-bold text-white/80">
                {film.certification}
              </span>
            </div>

            <p className="mt-6 max-w-2xl text-pretty text-[15px] leading-relaxed text-neutral-300">
              <Spoiler>{film.longSynopsis ?? film.synopsis}</Spoiler>
            </p>

            <div className="mt-8">
              <FilmActions film={film} />
            </div>

            {isSeries ? <EpisodePicker film={film} /> : null}

            <WatchProviders film={film} className="mt-10 max-w-2xl border-t border-white/10 pt-7" />

            {hasRatings(ratings) ? (
              <section aria-label="Ratings" className="mt-10 max-w-2xl">
                <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">Ratings</h2>
                <div className="mt-4">
                  <RatingsPanel film={film} />
                </div>
                {film.awards ? (
                  <p className="mt-3 inline-flex items-center gap-2 text-[12.5px] text-white/70">
                    <Award size={13} className="text-[#f5c518]" /> {film.awards}
                  </p>
                ) : null}
              </section>
            ) : film.awards ? (
              <p className="mt-10 inline-flex items-center gap-2 text-[12.5px] text-white/70">
                <Award size={13} className="text-[#f5c518]" /> {film.awards}
              </p>
            ) : null}

            <dl className="mt-10 grid max-w-2xl grid-cols-1 gap-x-10 gap-y-5 border-t border-white/10 pt-7 text-[13px] sm:grid-cols-2">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-500">{label}</dt>
                  <dd className="mt-1.5 leading-relaxed text-neutral-200">{value}</dd>
                </div>
              ))}
              {isOpenShort ? (
                <div className="sm:col-span-2">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-500">Licence</dt>
                  <dd className="mt-1.5 leading-relaxed text-neutral-200">
                    <a
                      href={film.licenseUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline decoration-white/25 underline-offset-4 transition hover:decoration-white"
                    >
                      {film.license}
                    </a>
                    <span className="text-neutral-500"> · free to watch, share, and remix with attribution.</span>
                  </dd>
                </div>
              ) : null}
            </dl>
          </div>
        </div>
      </div>

      {/* Cast — circular avatars, Shuttle-style */}
      <Reveal>
      <section className="shell relative mt-20" aria-label="Cast">
        <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
          {cast.length > 0 ? "Top cast" : "Made without dialogue"}
        </h2>

        {cast.length > 0 ? (
          <div className="mt-8 flex flex-wrap gap-4">
            {cast.map((member) => (
              <Link
                key={member.name}
                href={member.tmdbId ? `/person/${member.tmdbId}` : `/search?q=${encodeURIComponent(member.name)}`}
                className="group w-[116px] sm:w-[124px]"
              >
                {member.photo ? (
                  <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-[#121114] ring-1 ring-white/[0.08] transition duration-200 group-hover:ring-white/30">
                    <Image src={member.photo} alt="" fill sizes="124px" className="object-cover object-top" />
                  </div>
                ) : (
                  <div
                    className="grid aspect-[2/3] w-full place-items-center overflow-hidden rounded-lg ring-1 ring-white/[0.08] transition duration-200 group-hover:ring-white/30"
                    style={portraitStyle(member.name)}
                    aria-hidden
                  >
                    <span className="font-display text-[26px] font-bold text-white/90">{initials(member.name)}</span>
                  </div>
                )}
                <p className="mt-2.5 line-clamp-2 text-[13.5px] font-semibold leading-tight text-white">{member.name}</p>
                <p className="mt-0.5 line-clamp-1 text-[12px] text-neutral-400">
                  {member.character ?? (isSeries ? "Series cast" : "Cast")}
                </p>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-6 max-w-xl text-[14px] leading-relaxed text-neutral-400">
            An ensemble piece told entirely in movement and music — no dialogue, no cast list.
            Directed by {film.director} for {film.studio}.
          </p>
        )}

        <div className="mt-10 grid gap-4 border-t border-white/[0.08] pt-7 sm:grid-cols-3">
          {[
            { name: film.director, role: "Director" },
            { name: writers.join(", "), role: "Written by", avatarName: writers[0] ?? film.director },
            { name: film.studio, role: "Studio", avatarName: film.studio },
          ].map((person) => (
            <div key={person.role} className="flex items-center gap-3.5">
              <PersonAvatar name={person.avatarName ?? person.name} className="h-11 w-11 text-[13px]" />
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-white">{person.name}</p>
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-neutral-500">{person.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      </Reveal>

      {/* Reviews */}
      {film.reviews && film.reviews.length > 0 ? (
        <Reveal>
        <section className="shell mt-20" aria-label="Reviews">
          <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">Reviews</h2>
          <div className="mt-6 grid gap-3.5 md:grid-cols-3">
            {film.reviews.map((review) => (
              <figure
                key={`${review.source}-${review.author}`}
                className="flex flex-col rounded-xl border border-white/[0.08] bg-white/[0.03] p-5 transition-colors hover:border-white/[0.16]"
              >
                <Quote size={17} className="text-white/40" />
                <blockquote className="mt-3.5 flex-1 text-[14.5px] leading-relaxed text-neutral-200">
                  “{review.quote}”
                </blockquote>
                <figcaption className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
                  <span>
                    <span className="block text-[12.5px] font-semibold text-white">{review.source}</span>
                    <span className="block text-[11px] text-neutral-500">{review.author}</span>
                  </span>
                  {review.score ? (
                    <span className="rounded-md bg-white/[0.07] px-2 py-1 text-[11px] font-bold tabular-nums text-white ring-1 ring-white/15">
                      {review.score}
                    </span>
                  ) : null}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
        </Reveal>
      ) : null}

      {/* FAQ — native details, zero canvas/JS cost */}
      <Reveal>
      <section className="shell mt-20" aria-label="Good to know">
        <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">Before you press play</h2>
        <div className="mt-6 max-w-3xl">
          {faqs.map((faq, i) => (
            <details key={faq.q} className="group border-t border-white/10 last:border-b" open={i === 0}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-white transition-colors hover:text-white/80 [&::-webkit-details-marker]:hidden">
                {faq.q}
                <ChevronDown size={17} className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="max-w-2xl pb-5 text-[14px] leading-relaxed text-neutral-400">{faq.a}</p>
            </details>
          ))}
        </div>
        <p className="mt-6 text-[11.5px] leading-relaxed text-neutral-500">
          {isOpenShort
            ? `${film.title} is released by ${film.studio} under ${film.license}. Poster art © ${film.studio}.`
            : "Demo catalog preview — titles, scores and cast refresh from our servers automatically. Poster art © the respective productions."}
        </p>
      </section>
      </Reveal>

      <Reveal className="relative mt-20">
        <FilmRow title="More like this" films={related} href="/films" />
      </Reveal>
    </main>
  );
}
