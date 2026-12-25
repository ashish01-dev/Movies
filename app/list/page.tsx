import type { Metadata } from "next";
import { ListClient } from "@/components/pages/list-client";
import { withoutDetailPayloads } from "@/lib/film-projection";
import { getFilms } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "My Lists",
  description: "Your watchlist, folders and watch history — saved on this device.",
};

export default async function ListPage() {
  const films = withoutDetailPayloads(await getFilms());
  return (
    <main className="pb-24 pt-24 sm:pt-36">
      <ListClient films={films} />
    </main>
  );
}
