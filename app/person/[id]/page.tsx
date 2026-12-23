import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CalendarDays, MapPin, Star } from "lucide-react";
import { PersonFilms } from "@/components/media/person-films";
import { getTmdbPerson } from "@/lib/server/tmdb";
import { initials } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return { title: "Person not found" };
  const person = await getTmdbPerson(numericId).catch(() => undefined);
  if (!person) return { title: "Person not found" };
  return {
    title: person.name,
    description: person.biography ? person.biography.slice(0, 160) : `${person.name} filmography on Amovies.`,
    openGraph: {
      title: person.name,
      description: person.biography ? person.biography.slice(0, 160) : undefined,
      images: person.profile ? [{ url: person.profile, width: 342, height: 513, alt: person.name }] : [],
    },
  };
}

function formatLifeDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export default async function PersonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isFinite(numericId) || numericId <= 0) notFound();

  const person = await getTmdbPerson(numericId).catch(() => undefined);
  if (!person) notFound();

  const born = formatLifeDate(person.birthday);
  const died = formatLifeDate(person.deathday);
  const totalCredits = person.movies.length + person.series.length;
  const topRated = [...person.movies, ...person.series].sort(
    (a, b) => (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating),
  )[0];

  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <div className="shell">
        <div className="flex flex-col gap-7 sm:flex-row sm:gap-9">
          <div className="relative mx-auto aspect-[2/3] w-[172px] shrink-0 self-start overflow-hidden rounded-xl bg-[#121114] ring-1 ring-white/12 sm:mx-0 sm:w-[208px]">
            {person.profile ? (
              <Image src={person.profile} alt={person.name} fill priority sizes="208px" className="object-cover object-top" />
            ) : (
              <div className="grid h-full w-full place-items-center bg-[radial-gradient(130%_110%_at_30%_15%,rgba(185,138,78,0.4),transparent_60%),linear-gradient(160deg,#3d2c17,#0a0a0a)]">
                <span className="font-display text-[44px] font-bold text-white/90">{initials(person.name)}</span>
              </div>
            )}
          </div>

          <div className="min-w-0 max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              {person.department}
            </p>
            <h1 className="mt-2 text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold leading-[1.02] tracking-tight text-white">
              {person.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-neutral-400">
              {born ? (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays size={14} className="text-neutral-500" />
                  {died ? `${born} – ${died}` : `Born ${born}`}
                </span>
              ) : null}
              {person.placeOfBirth ? (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin size={14} className="text-neutral-500" />
                  {person.placeOfBirth}
                </span>
              ) : null}
              {topRated ? (
                <span className="inline-flex items-center gap-1.5">
                  <Star size={13} className="fill-[#01b4e4] text-[#01b4e4]" />
                  TMDB {topRated.ratings?.tmdb?.toFixed(1) ?? topRated.rating.toFixed(1)}/10 · {topRated.title}
                </span>
              ) : null}
              <span>
                {totalCredits} credits
              </span>
            </div>

            {person.biography ? (
              <p className="mt-5 whitespace-pre-line text-[14.5px] leading-relaxed text-neutral-300">
                {person.biography}
              </p>
            ) : (
              <p className="mt-5 text-[14px] text-neutral-500">No biography yet.</p>
            )}
          </div>
        </div>

        <section className="mt-14" aria-label="Filmography">
          <h2 className="text-[19px] font-semibold tracking-tight text-white sm:text-[22px] lg:text-2xl">Filmography</h2>
          <p className="mt-1 text-[12.5px] text-neutral-500">Sorted by top rating first</p>
          <div className="mt-6">
            <PersonFilms movies={person.movies} series={person.series} />
          </div>
        </section>
      </div>
    </main>
  );
}
