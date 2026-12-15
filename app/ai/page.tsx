import type { Metadata } from "next";
import { AiHub } from "@/components/pages/ai-hub";
import { getFilms } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Ariia — Amovies AI",
  description: "AI Search interprets plot descriptions in your own words; the For You finder reads your history and ratings to hand-pick tonight's movie.",
};

export default async function AiPage() {
  const films = await getFilms().catch(() => []);
  const genreCount = new Set(films.flatMap((f) => f.genres)).size;
  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <AiHub titleCount={films.length} genreCount={genreCount} />
    </main>
  );
}
