import type { Metadata } from "next";
import { CatalogLanding } from "@/components/cards/catalog-landing";

export const metadata: Metadata = {
  title: "Movies",
  description: "Trending movies, top 10 chart, certified fresh and popular picks — every title with IMDb, Rotten Tomatoes, Metacritic and user scores.",
};

export default function MoviesPage() {
  return <CatalogLanding kind="movie" />;
}
