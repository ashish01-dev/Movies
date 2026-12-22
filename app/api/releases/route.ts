import { NextResponse } from "next/server";
import { getHeroFilms, getNewReleases } from "@/lib/server/catalog";
import { rateLimitResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Latest TMDB releases for the homepage, fetched on load by the client so
 * the hero and "Newly released" row refresh even when the page shell is
 * served from cache. Edge-cached for 5 minutes.
 */
export async function GET(request: Request) {
  const limited = rateLimitResponse(request, "releases", 120);
  if (limited) return limited;

  const [hero, newReleases] = await Promise.all([getHeroFilms(), getNewReleases()]);
  return NextResponse.json(
    { hero, newReleases },
    { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
  );
}
