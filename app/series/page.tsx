import type { Metadata } from "next";
import { CatalogLanding } from "@/components/cards/catalog-landing";

export const metadata: Metadata = {
  title: "Series",
  description: "Trending series, upcoming seasons and top-rated shows — every title with IMDb, Rotten Tomatoes, Metacritic and user scores.",
};

export default function SeriesPage() {
  return <CatalogLanding kind="series" />;
}
