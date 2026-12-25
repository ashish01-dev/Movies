import { NextResponse } from "next/server";
import { GENRE_NAME_BY_ID } from "@/lib/genres";
import { getFilms } from "@/lib/server/catalog";
import { rateLimitResponse } from "@/lib/server/rate-limit";
import { discoverTitles, hasTmdbCredentials, type DiscoverSort } from "@/lib/server/tmdb";

export const runtime = "nodejs";

const SORTS = new Set<DiscoverSort>(["popular", "rating", "newest", "az"]);

export async function GET(request: Request) {
  const limited = rateLimitResponse(request, "discover", 120);
  if (limited) return limited;

  const params = new URL(request.url).searchParams;
  const kind = params.get("type") === "series" ? "series" : "movie";
  const rawSort = params.get("sort");
  // Keep compatibility with the existing /genre page, which uses
  // genreId/min/latest, while the Discover page uses genre/rating/newest.
  const requestedSort = (rawSort === "latest" ? "newest" : rawSort) as DiscoverSort | null;
  const sort: DiscoverSort = requestedSort && SORTS.has(requestedSort) ? requestedSort : "popular";
  const page = Math.max(1, Math.min(500, Number(params.get("page") ?? 1) || 1));
  const genreId = Number(params.get("genre") ?? params.get("genreId")) || undefined;
  const year = Number(params.get("year")) || undefined;
  const minRating = Number(params.get("rating") ?? params.get("min")) || undefined;
  const language = params.get("language") || undefined;
  const providerId = Number(params.get("service")) || undefined;
  const length = params.get("length");
  const runtime: { minRuntime?: number; maxRuntime?: number } =
    length === "short" ? { minRuntime: 1, maxRuntime: 89 }
      : length === "medium" ? { minRuntime: 90, maxRuntime: 119 }
        : length === "long" ? { minRuntime: 120 }
          : {};

  try {
    if (hasTmdbCredentials()) {
      const data = await discoverTitles({
        kind,
        page,
        genreId,
        year,
        minRating,
        language,
        providerId,
        sort,
        ...runtime,
      });
      return NextResponse.json(
        { results: data.films, page: data.page, totalPages: data.totalPages, totalResults: data.totalResults },
        { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=21600" } },
      );
    }

    // Keep Discover usable with the bundled catalog when TMDB credentials
    // are not configured (the full filter set is only available via TMDB).
    const all = await getFilms();
    let results = all.filter((film) => (film.contentKind === "series") === (kind === "series"));
    const genreName = genreId ? GENRE_NAME_BY_ID[genreId] : undefined;
    if (genreName) results = results.filter((film) => film.genres.includes(genreName));
    if (year) results = results.filter((film) => film.year === year);
    if (minRating) results = results.filter((film) => (film.ratings?.tmdb ?? film.rating) >= minRating);
    if (language) results = results.filter((film) => film.languageCode?.toLowerCase() === language.toLowerCase());
    if (runtime.minRuntime !== undefined) results = results.filter((film) => film.runtime >= runtime.minRuntime!);
    if (runtime.maxRuntime !== undefined) results = results.filter((film) => film.runtime <= runtime.maxRuntime!);
    results.sort((a, b) => sort === "newest" ? b.year - a.year
      : sort === "az" ? a.title.localeCompare(b.title)
        : sort === "rating" ? (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating)
          : (b.ratings?.tmdb ?? b.rating) - (a.ratings?.tmdb ?? a.rating));
    const totalResults = results.length;
    const start = (page - 1) * 20;
    return NextResponse.json(
      { results: results.slice(start, start + 20), page, totalPages: Math.max(1, Math.ceil(totalResults / 20)), totalResults },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600" } },
    );
  } catch (error) {
    console.error("[api/discover] Request failed", error);
    return NextResponse.json({ error: "Discover failed" }, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
