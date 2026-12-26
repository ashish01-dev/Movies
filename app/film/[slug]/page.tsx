import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, ChevronDown, ChevronRight, Quote } from "lucide-react";
import { EpisodePicker } from "@/components/media/episode-picker";
import { FilmDetailHero } from "@/components/media/film-detail-hero";
import { FilmCard } from "@/components/cards/film-card";
import { FilmRow } from "@/components/cards/film-row";
import { Reveal } from "@/components/media/reveal";
import { PersonAvatar } from "@/components/media/person-avatar";
import { RatingsPanel } from "@/components/media/rating-chip";
import { Spoiler } from "@/components/media/spoiler";
import { TrailerRail } from "@/components/media/trailer-rail";
import { WatchProviders } from "@/components/media/watch-providers";
import { getFilm, getFilms, getRelated } from "@/lib/server/catalog";
import { backdropOf, getRatings, hasRatings } from "@/lib/ratings";
import { formatRuntime, initials } from "@/lib/format";
import type { CastMember, Film } from "@/lib/types";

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
    r.imdb !== undefined ? ` — IMDb ${r.imdb.toFixed(1)}` : r.tmdb !== undefined ? ` — ${r.tmdb.toFixed(1)} audience score` : "";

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

const LANGUAGES: Record<string, string> = {
  en: "English",
  hi: "Hindi",
  es: "Spanish",
  fr: "French",
  de: "German",
  it: "Italian",
  ja: "Japanese",
  ko: "Korean",
  zh: "Chinese",
  pt: "Portuguese",
  ru: "Russian",
  ar: "Arabic",
  tr: "Turkish",
  ta: "Tamil",
  te: "Telugu",
  ml: "Malayalam",
  kn: "Kannada",
  bn: "Bengali",
  pa: "Punjabi",
  ur: "Urdu",
  th: "Thai",
  id: "Indonesian",
  nl: "Dutch",
  sv: "Swedish",
  no: "Norwegian",
  da: "Danish",
  fi: "Finnish",
  pl: "Polish",
  cs: "Czech",
  he: "Hebrew",
  fa: "Persian",
};

function languageName(film: Film): string {
  if (film.language) return film.language;
  if (film.languageCode) return LANGUAGES[film.languageCode] ?? film.languageCode.toUpperCase();
  return "English";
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
  const isTmdbTitle = /^tmdb-(movie|series)-\d+$/.test(slug);
  const [film, allFilms] = await Promise.all([
    getFilm(slug),
    isTmdbTitle ? Promise.resolve([] as Film[]) : getFilms(),
  ]);
  if (!film) notFound();

  const related = isTmdbTitle
    ? (film.recommendations ?? []).filter((item) => item.poster && item.slug !== film.slug).slice(0, 6)
    : getRelated(allFilms, film);
  const ratings = getRatings(film);
  const isSeries = film.contentKind === "series";
  const cast = castOf(film);
  const isOpenShort = film.sources.length > 0;
  const writers = film.writers?.length ? film.writers : [film.director];
  const videos = film.videos ?? [];
  const recommendations = (film.recommendations ?? []).filter((item) => item.poster && item.slug !== film.slug);
  const collection = film.tmdbCollection;
  const collectionParts = collection?.parts ?? [];
  const studio = (isSeries ? film.networks : film.productionCompanies)?.slice(0, 2).join(", ") || film.studio;

  // 7movies-style info card: only the facts that actually exist.
  const info: Array<[string, string]> = (
    [
      isSeries
        ? ["Status", film.status ?? "Returning Series"]
        : ["Runtime", formatRuntime(film.runtime)],
      ["Language", languageName(film)],
      isSeries
        ? ["First aired", film.releaseDate ?? String(film.year)]
        : ["Release date", film.releaseDate ?? String(film.year)],
      isSeries
        ? [
            "Episodes",
            `${film.episodes ?? "—"}${film.seasons ? ` · ${film.seasons} Season${film.seasons === 1 ? "" : "s"}` : ""}`,
          ]
        : ["Budget", film.budget ? `$${film.budget.toLocaleString("en-US")}` : ""],
      [isSeries ? "Network" : "Studio", studio],
      ["Quality", film.quality ?? "HD"],
    ] as Array<[string, string]>
  ).filter(([, value]) => Boolean(value));

  const faqs = [
    {
      q: `Where can I watch ${film.title}?`,
      a: isOpenShort
        ? "Right here — this is an open-cinema short that streams from the archive in HD. Press Play above, pop the sound up, and enjoy."
        : "Press Play above to open the player and pick a streaming source. Availability also shows in the Where to watch section below.",
    },
    {
      q: isSeries ? "How do I start watching the series?" : `How long is ${film.title}?`,
      a: isSeries
        ? `${film.seasons ? `${film.seasons} season${film.seasons === 1 ? "" : "s"}` : "The available episodes"} are listed in the season selector. Choose an episode and press Play to start.`
        : film.runtime > 0
          ? `The listed runtime is ${formatRuntime(film.runtime)}. Playback length may vary slightly by source.`
          : "Runtime information is not currently available for this title.",
    },
    {
      q: "Are subtitles available?",
      a: "Subtitle availability depends on the selected streaming source. Choose a subtitle track in the player when one is provided, or adjust your preferred subtitle language in Settings.",
    },
    {
      q: "Can I download or watch offline?",
      a: isOpenShort
        ? `Yes — as a Creative Commons release (${film.license}) you can download, share and remix ${film.title} with attribution.`
        : "Downloads are not available for this title yet. Press Play to stream it now, and save it to My List to find it again on this device.",
    },
  ];

  return (
    <main className="relative overflow-x-clip pb-24">
      <FilmDetailHero film={film} />

      <div className="shell relative z-10 -mt-2">
        {/* Info card — glass strip like 7movies' dp-info */}
        <section aria-label="Details" className="overflow-hidden rounded-[20px] bg-[rgba(12,12,14,0.5)] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)] backdrop-blur-md">
          <div className="flex flex-col lg:flex-row">
            <dl className="grid flex-1 grid-cols-2 gap-x-7 gap-y-4 px-5 py-5 sm:grid-cols-3 sm:px-7 lg:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
              {info.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-[12.5px] font-medium text-white/60">{label}</dt>
                  <dd className="mt-0.5 text-[15px] font-semibold leading-snug text-white">{value}</dd>
                </div>
              ))}
            </dl>
            {collection && collectionParts.length > 0 ? (
              <a
                href="#collection"
                className="flex items-center gap-2.5 border-t border-white/[0.08] px-5 py-4 text-[14px] font-semibold text-white transition hover:bg-white/[0.07] sm:px-7 lg:border-l lg:border-t-0 lg:py-0"
              >
                <span className="truncate">{collection.name}</span>
                <ChevronRight size={16} className="ml-auto shrink-0 opacity-65" />
              </a>
            ) : null}
          </div>
        </section>

        {/* Storyline + actions area */}
        <div className="mt-8">
          <div className="min-w-0">
            {film.tagline ? (
              <p className="text-[15px] font-medium italic text-white/65">“{film.tagline}”</p>
            ) : null}
            <p className="mt-2 max-w-3xl text-pretty text-[15px] leading-relaxed text-neutral-300">
              <Spoiler>{film.longSynopsis ?? film.synopsis}</Spoiler>
            </p>

            {isSeries ? (
              <div className="mt-8">
                <EpisodePicker film={film} />
              </div>
            ) : null}

            <WatchProviders film={film} className="mt-8 max-w-3xl" />

            {hasRatings(ratings) ? (
              <section aria-label="Ratings" className="mt-8 max-w-3xl">
                <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px]">
                  Ratings
                </h2>
                <div className="mt-4">
                  <RatingsPanel film={film} hideTmdbLabel />
                </div>
              </section>
            ) : null}
            {film.awards ? (
              <p className="mt-4 inline-flex items-center gap-2 text-[12.5px] text-white/70">
                <Award size={13} className="text-[#f5c518]" /> {film.awards}
              </p>
            ) : null}
            {isOpenShort ? (
              <p className="mt-4 text-[12.5px] text-neutral-400">
                Licence:{" "}
                <a
                  href={film.licenseUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-white/25 underline-offset-4 transition hover:decoration-white"
                >
                  {film.license}
                </a>{" "}
                · free to watch, share, and remix with attribution.
              </p>
            ) : null}
          </div>

        </div>
      </div>

      {/* Cast rail */}
      <Reveal>
        <section className="shell relative mt-16" aria-label="Cast">
          <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
            {cast.length > 0 ? "Top cast" : "Made without dialogue"}
          </h2>

          {cast.length > 0 ? (
            <div className="no-scrollbar -mx-5 mt-6 flex gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
              {cast.map((member) => (
                <Link
                  key={member.name}
                  href={member.tmdbId ? `/person/${member.tmdbId}` : `/search?q=${encodeURIComponent(member.name)}`}
                  className="group w-[120px] shrink-0 sm:w-[128px]"
                >
                  {member.photo ? (
                    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl bg-[#121114] ring-1 ring-white/[0.08] transition duration-200 group-hover:ring-white/30">
                      <Image
                        src={member.photo}
                        alt=""
                        fill
                        sizes="128px"
                        className="object-cover object-top transition duration-300 group-hover:scale-[1.05]"
                      />
                    </div>
                  ) : (
                    <div
                      className="grid aspect-[2/3] w-full place-items-center overflow-hidden rounded-xl ring-1 ring-white/[0.08] transition duration-200 group-hover:ring-white/30"
                      style={portraitStyle(member.name)}
                      aria-hidden
                    >
                      <span className="font-display text-[26px] font-bold text-white/90">{initials(member.name)}</span>
                    </div>
                  )}
                  <p className="mt-2.5 line-clamp-1 text-[13.5px] font-semibold leading-tight text-white">{member.name}</p>
                  <p className="mt-0.5 line-clamp-1 text-[12px] text-neutral-400">
                    {member.character ?? (isSeries ? "Series cast" : "Cast")}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mt-5 max-w-xl text-[14px] leading-relaxed text-neutral-400">
              An ensemble piece told entirely in movement and music — no dialogue, no cast list. Directed by{" "}
              {film.director} for {film.studio}.
            </p>
          )}

          <div className="mt-8 grid gap-4 border-t border-white/[0.08] pt-6 sm:grid-cols-3">
            {[
              { name: film.director, role: "Director" },
              { name: writers.filter(Boolean).join(", "), role: "Written by", avatarName: writers[0] ?? film.director },
              { name: film.studio, role: "Studio", avatarName: film.studio },
            ]
              .filter((person) => person.name)
              .map((person) => (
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

      {/* Trailers rail */}
      {videos.length > 0 ? (
        <Reveal>
          <section className="shell relative mt-16" aria-label="Trailers">
            <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
              Trailers
            </h2>
            <TrailerRail videos={videos} title={film.title} />
          </section>
        </Reveal>
      ) : null}

      {/* Franchise collection rail */}
      {collection && collectionParts.length > 0 ? (
        <Reveal>
          <section id="collection" className="shell relative mt-16 scroll-mt-28" aria-label={collection.name}>
            <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
              Part of {collection.name}
            </h2>
            <div className="no-scrollbar -mx-5 mt-6 flex gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
              {collectionParts.map((part) => (
                <Link key={part.slug} href={`/film/${part.slug}`} className="group w-[132px] shrink-0 sm:w-[148px]">
                  <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-[#121114] ring-1 ring-white/[0.08] transition duration-200 group-hover:ring-white/30">
                    {part.poster ? (
                      <Image
                        src={part.poster}
                        alt=""
                        fill
                        sizes="148px"
                        className="object-cover transition duration-300 group-hover:scale-[1.05]"
                      />
                    ) : null}
                  </div>
                  <p className="mt-2.5 line-clamp-2 min-h-[2.2em] text-[13px] font-semibold leading-tight text-white">
                    {part.title}
                  </p>
                  <p className="mt-0.5 text-[12px] text-neutral-500">{part.year || ""}</p>
                </Link>
              ))}
            </div>
          </section>
        </Reveal>
      ) : null}

      {/* Recommendations grid */}
      {recommendations.length > 0 ? (
        <Reveal>
          <section className="shell relative mt-16" aria-label="Recommendations">
            <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
              You may also like
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {recommendations.slice(0, 18).map((item) => (
                <FilmCard key={item.slug} film={item} />
              ))}
            </div>
          </section>
        </Reveal>
      ) : null}

      {/* Reviews */}
      {film.reviews && film.reviews.length > 0 ? (
        <Reveal>
          <section className="shell relative mt-16" aria-label="Reviews">
            <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
              Reviews
            </h2>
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

      {/* FAQ — native details, zero JS cost */}
      <Reveal>
        <section className="shell relative mt-16" aria-label="Good to know">
          <h2 className="section-title text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">
            Before you press play
          </h2>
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
              : "Scores, trailers and cast details may change as new information becomes available. Poster art © the respective productions."}
          </p>
        </section>
      </Reveal>

      {related.length > 0 ? (
        <Reveal className="relative mt-16">
          <FilmRow title="More like this" films={related} href="/films" />
        </Reveal>
      ) : null}
    </main>
  );
}
