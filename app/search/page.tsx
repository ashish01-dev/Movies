import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchClient } from "@/components/pages/search-client";
import { withoutDetailPayloads } from "@/lib/film-projection";
import { getFilms } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Search",
  description: "Search movies and series by title, or describe a mood with AI Search.",
};

export default async function SearchPage() {
  const films = withoutDetailPayloads(await getFilms());
  return (
    <main className="pb-28 pt-24 sm:pt-32">
      <Suspense
        fallback={
          <div className="mx-auto w-full max-w-[1600px] px-5 sm:px-8 lg:px-12" aria-hidden>
            <div className="skeleton mx-auto mt-8 h-4 w-36 rounded-full" />
            <div className="skeleton mx-auto mt-5 h-12 w-[min(560px,86vw)] rounded-2xl" />
            <div className="skeleton mx-auto mt-4 h-4 w-[min(420px,70vw)] rounded" />
            <div className="skeleton mx-auto mt-7 h-12 w-9/12 max-w-[760px] rounded-full" />
            <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 sm:gap-x-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i}>
                  <div className="skeleton aspect-[2/3] rounded-lg" />
                  <div className="skeleton mt-2.5 h-3.5 w-3/4 rounded" />
                  <div className="skeleton mt-1.5 h-3 w-1/2 rounded" />
                </div>
              ))}
            </div>
          </div>
        }
      >
        <SearchClient films={films} />
      </Suspense>
    </main>
  );
}
