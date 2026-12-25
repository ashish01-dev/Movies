import { NextResponse } from "next/server";
import { getFilms } from "@/lib/server/catalog";
import { rateLimitResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * Lightweight catalog index used only by the details modal. Keeping it off
 * the root layout avoids sending the full catalog during every navigation.
 */
export async function GET(request: Request) {
  const limited = rateLimitResponse(request, "catalog", 120);
  if (limited) return limited;

  try {
    const films = await getFilms();
    const results = films.map((film) => {
      const item = { ...film };
      delete item.videos;
      delete item.reviews;
      delete item.recommendations;
      delete item.tmdbCollection;
      delete item.seasonDetails;
      delete item.castDetails;
      delete item.longSynopsis;
      delete item.providers;
      return item;
    });
    return NextResponse.json(
      { results },
      { headers: { "Cache-Control": "public, max-age=60, s-maxage=600, stale-while-revalidate=3600" } },
    );
  } catch {
    return NextResponse.json({ results: [] }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
