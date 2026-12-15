import type { Metadata } from "next";
import { Suspense } from "react";
import { DiscoverClient } from "@/components/pages/discover-client";
import { getFilms } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Discover",
  description: "Filter movies and series by genre, provider, year, country, rating and length — or browse collections and let Surprise me decide.",
};

export default async function DiscoverPage() {
  const films = await getFilms();
  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <Suspense fallback={<div className="shell"><div className="skeleton h-[520px] rounded-2xl" aria-hidden /></div>}>
        <DiscoverClient films={films} />
      </Suspense>
    </main>
  );
}
