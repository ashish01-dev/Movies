import { NextResponse } from "next/server";
import { rateLimitResponse } from "@/lib/server/rate-limit";
import { getTmdbFilmBySlug, parseTmdbSlug } from "@/lib/server/tmdb";

export const runtime = "nodejs";

/**
 * On-demand title details for titles found via live search (not in the
 * cached catalog). GET /api/title/tmdb-movie-438631
 * The TMDB token stays server-side; only derived Film JSON is returned.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const limited = rateLimitResponse(request, "title", 180);
  if (limited) return limited;
  const { slug } = await params;
  if (!parseTmdbSlug(slug)) {
    return NextResponse.json({ error: "Unknown title" }, { status: 404 });
  }
  try {
    const film = await getTmdbFilmBySlug(slug);
    if (!film) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(film, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Lookup failed" }, { status: 502 });
  }
}
