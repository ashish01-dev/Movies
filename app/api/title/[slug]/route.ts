import { NextResponse } from "next/server";
import { rateLimitResponse } from "@/lib/server/rate-limit";
import { getFilm } from "@/lib/server/catalog";

export const runtime = "nodejs";

/**
 * On-demand title details for the modal, live search and open-cinema items.
 * The TMDB token stays server-side; only derived Film JSON is returned.
 */
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const limited = rateLimitResponse(request, "title", 180);
  if (limited) return limited;
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,100}$/i.test(slug)) {
    return NextResponse.json({ error: "Unknown title" }, { status: 404 });
  }
  try {
    const film = await getFilm(slug);
    if (!film) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(film, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Lookup failed" }, { status: 502 });
  }
}
