import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { GenreClient } from "@/components/pages/genre-client";
import { genreBySlug, genreIdFor } from "@/lib/genres";
import { discoverByGenre } from "@/lib/server/tmdb";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const genre = genreBySlug(slug);
  if (!genre) return { title: "Genre not found" };
  return {
    title: `${genre.name} Movies & Series`,
    description: `The best ${genre.name.toLowerCase()} movies and series, live from our servers — sorted by rating, latest releases and popularity.`,
  };
}

export default async function GenrePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const genre = genreBySlug(slug);
  if (!genre) notFound();

  const initialType = genre.movieId ? "movie" : "series";
  const genreId = genreIdFor(genre, initialType);
  const initial = genreId
    ? await discoverByGenre(initialType, genreId, { sort: "rating", page: 1 }).catch(() => ({
        films: [],
        page: 1,
        totalPages: 0,
        totalResults: 0,
      }))
    : { films: [], page: 1, totalPages: 0, totalResults: 0 };

  const heroBackdrop = initial.films.find((f) => f.backdrop)?.backdrop;

  return (
    <main className="relative pb-24 pt-24 sm:pt-36">
      {heroBackdrop ? (
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[420px] overflow-hidden">
          <Image src={heroBackdrop} alt="" fill priority sizes="100vw" className="object-cover opacity-35" />
          <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/70 to-black" />
        </div>
      ) : null}

      <div className="shell relative">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">Genre</p>
        <h1 className="mt-2 text-[38px] font-medium tracking-tight text-white sm:text-[48px]">{genre.name}</h1>
        <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-neutral-400">
          Live from our servers — top-rated first, refreshed hourly. Pick a different sort or rating floor to re-cut the list.
        </p>

        <div className="mt-8">
          <GenreClient
            genre={genre}
            initialFilms={initial.films}
            initialTotalPages={initial.totalPages}
            initialTotalResults={initial.totalResults}
            initialType={initialType}
          />
        </div>
      </div>
    </main>
  );
}
