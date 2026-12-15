import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchClient } from "@/components/pages/search-client";
import { getFilms } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Search",
  description: "Search movies and series by title, people, or describe a mood with AI Search.",
};

export default async function SearchPage() {
  const films = await getFilms();
  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <Suspense fallback={<div className="mx-auto h-[420px] w-full max-w-[1100px] px-5"><div className="skeleton h-full rounded-2xl" aria-hidden /></div>}>
        <SearchClient films={films} />
      </Suspense>
    </main>
  );
}
