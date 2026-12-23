import { NextResponse } from "next/server";
import { getHeroFilms, getNewReleases } from "@/lib/server/catalog";
import { rateLimitResponse } from "@/lib/server/rate-limit";
import { getNewEpisodes, getPlatformRows, getTrendingSets } from "@/lib/server/tmdb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Live TMDB homepage feed: hero rotation, Newly released, New episodes,
 * Today/This week trending sets and Top 10 per streaming platform. Fetched
 * on load by the client so every row refreshes even when the page shell is
 * served from cache. Edge-cached for 5 minutes.
 */
export async function GET(request: Request) {
  const limited = rateLimitResponse(request, "releases", 120);
  if (limited) return limited;

  const [hero, newReleases, newEpisodes, trendingMovies, trendingSeries, providers] = await Promise.all([
    getHeroFilms(),
    getNewReleases(),
    getNewEpisodes(10),
    getTrendingSets("movie", 12),
    getTrendingSets("series", 10),
    getPlatformRows(10),
  ]);
  return NextResponse.json(
    { hero, newReleases, newEpisodes, trendingMovies, trendingSeries, providers },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=3600" } },
  );
}
