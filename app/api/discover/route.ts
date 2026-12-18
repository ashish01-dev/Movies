import { NextResponse } from "next/server";
import { rateLimitResponse } from "@/lib/server/rate-limit";
import { discoverByGenre, hasTmdbCredentials, type GenreSort } from "@/lib/server/tmdb";

export const runtime = "nodejs";

/**
 * Live genre rows from TMDB (server-only credentials).
 * GET /api/discover?genreId=35&type=movie&sort=rating|min=7&page=1
 * The client Genre page uses this for filter changes + Load more.
 */
export async function GET(request: Request) {
  const limited = rateLimitResponse(request, "discover", 120);
  if (limited) return limited;
  const { searchParams } = new URL(request.url);
  const genreId = Number(searchParams.get("genreId"));
  const type = searchParams.get("type") === "series" ? "series" : "movie";
  const rawSort = searchParams.get("sort");
  const sort: GenreSort =
    rawSort === "latest" || rawSort === "popular" || rawSort === "az" ? rawSort : "rating";
  const minRating = Number(searchParams.get("min") ?? "0") || 0;
  const page = Math.max(1, Math.min(20, Number(searchParams.get("page") ?? "1") || 1));

  if (!Number.isFinite(genreId) || genreId <= 0) {
    return NextResponse.json({ error: "Invalid genre" }, { status: 400 });
  }
  if (!hasTmdbCredentials()) {
    return NextResponse.json({ error: "Catalog is not configured" }, { status: 503 });
  }

  try {
    const data = await discoverByGenre(type, genreId, { sort, page, minRating });
    const results = data.films.map((f) => ({
      ...f,
      synopsis: "",
      longSynopsis: undefined,
      reviews: undefined,
      castDetails: undefined,
    }));
    return NextResponse.json(
      { results, page: data.page, totalPages: data.totalPages, totalResults: data.totalResults },
      { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } },
    );
  } catch {
    return NextResponse.json({ error: "Discover failed" }, { status: 502 });
  }
}
