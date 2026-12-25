import type { Metadata } from "next";
import { ForYouClient } from "@/components/pages/for-you-client";
import { withoutDetailPayloads } from "@/lib/film-projection";
import { getFilms } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "For You — AI movie finder",
  description: "Describe the mood, answer three quick questions, and our AI reads your history and ratings to hand-pick tonight's movie.",
  robots: { index: false },
};

export default async function ForYouPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const films = withoutDetailPayloads(await getFilms().catch(() => []));
  return <ForYouClient films={films} initialQuery={q ?? ""} />;
}
