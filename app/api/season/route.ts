import { NextResponse } from "next/server";
import { rateLimitResponse } from "@/lib/server/rate-limit";
import { getSeasonEpisodes, hasTmdbCredentials, parseTmdbSlug } from "@/lib/server/tmdb";

export const runtime = "nodejs";

/**
 * GET /api/season?slug=tmdb-series-123&season=1
 * Episode list (number/name/still/runtime) for the episode picker.
 * Responses are edge-cached for a day — season data changes rarely.
 */
export async function GET(request: Request) {
  const limited = rateLimitResponse(request, "season", 120);
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") ?? "";
  const season = Number(searchParams.get("season") ?? "1");
  const parsed = parseTmdbSlug(slug);

  if (!parsed || parsed.kind !== "series" || !hasTmdbCredentials()) {
    return NextResponse.json({ episodes: [] }, { status: 200 });
  }
  const episodes = await getSeasonEpisodes("series", parsed.id, Number.isFinite(season) ? season : 1).catch(() => []);
  return NextResponse.json(
    { season, episodes },
    { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } },
  );
}
