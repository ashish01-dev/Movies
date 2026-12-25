import { NextResponse } from "next/server";
import { getFilms } from "@/lib/server/catalog";
import { aiMatchFilms, genreHintsFor, scoreFilmForQuery, tokenize } from "@/lib/ai-match";
import { GENRES } from "@/lib/genres";
import { geminiIntent } from "@/lib/server/gemini";
import { discoverByGenres, hasTmdbCredentials, searchTmdbPeople, searchTmdbTitles } from "@/lib/server/tmdb";
import type { Film } from "@/lib/types";
import { rateLimitResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

async function runAiSearch(q: string, geminiKey?: string | null) {
  const catalog = await getFilms().catch(() => []);
  const intent = await geminiIntent(q, geminiKey).catch(() => null);
  const boostedQuery = intent
    ? [q, intent.mood, intent.genres.join(" "), intent.searchTerms.join(" ")].filter(Boolean).join(" ")
    : q;
  const tokens = tokenize(boostedQuery);

  const genreNames = new Set<string>([
    ...genreHintsFor(q).flatMap((hint) => hint.genres),
    ...(intent?.genres ?? []),
  ]);
  const idsFor = (kind: "movie" | "series") =>
    GENRES.filter((genre) => genreNames.has(genre.name))
      .map((genre) => (kind === "movie" ? genre.movieId : genre.tvId))
      .filter((id): id is number => id != null);

  const [discoveredMovies, discoveredSeries, titleHits] = await Promise.all([
    idsFor("movie").length ? discoverByGenres("movie", idsFor("movie")).catch(() => []) : Promise.resolve([]),
    idsFor("series").length ? discoverByGenres("series", idsFor("series")).catch(() => []) : Promise.resolve([]),
    searchTmdbTitles(q, 1).then((data) => data.films).catch(() => []),
  ]);
  const bySlug = new Map<string, Film>();
  for (const film of [...catalog, ...discoveredMovies, ...discoveredSeries, ...titleHits]) {
    if (!bySlug.has(film.slug)) bySlug.set(film.slug, film);
  }
  // Catalog entries carry rich synopses — prefer them over basic hits.
  for (const film of catalog) bySlug.set(film.slug, film);
  const rankedAll = [...bySlug.values()]
    .map((film) => ({ film, score: scoreFilmForQuery(film, boostedQuery, tokens) }))
    .filter((item) => item.score > 0);
  const withinLength = intent?.minutesMax
    ? rankedAll.filter((item) => item.film.runtime === 0 || item.film.runtime <= intent.minutesMax! + 15)
    : rankedAll;
  const ranked = (withinLength.length > 0 ? withinLength : rankedAll)
    .sort((a, b) => b.score - a.score || (b.film.ratings?.tmdb ?? b.film.rating) - (a.film.ratings?.tmdb ?? a.film.rating))
    .slice(0, 24)
    .map((item) => item.film);
  const localTop = aiMatchFilms(catalog, boostedQuery, 12);
  const merged = [...ranked];
  for (const film of localTop) {
    if (!merged.some((item) => item.slug === film.slug)) merged.push(film);
  }
  return merged
    .slice(0, 24)
    .map((film) => ({ ...film, synopsis: "", longSynopsis: undefined, reviews: undefined, castDetails: undefined }));
}

/**
 * Live TMDB search proxy (server-only credentials).
 * GET /api/search?type=titles|people&q=...&page=1
 * AI search uses POST so prompts never enter URLs or shared caches.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  // Cap query length so a huge string cannot be forwarded to Gemini/TMDB.
  const q = (searchParams.get("q") ?? "").trim().slice(0, 300);
  const rawType = searchParams.get("type");
  const type = rawType === "people" ? "people" : rawType === "ai" ? "ai" : "titles";
  const page = Math.max(1, Math.min(10, Number(searchParams.get("page") ?? "1") || 1));

  if (q.length < 2) {
    return NextResponse.json({ results: [], page: 1, totalPages: 0 }, { status: 200 });
  }
  if (type === "ai") {
    return NextResponse.json(
      { error: "AI search requires POST." },
      { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } },
    );
  }
  const limited = rateLimitResponse(request, "search", 90);
  if (limited) return limited;
  if (!hasTmdbCredentials()) {
    return NextResponse.json({ error: "Search is not configured" }, { status: 503 });
  }

  try {
    if (type === "people") {
      const data = await searchTmdbPeople(q, page);
      return NextResponse.json(
        { people: data.people, page: data.page, totalPages: data.totalPages },
        { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800" } },
      );
    }
    const data = await searchTmdbTitles(q, page);
    // Slim payload for the grid (full details come from /api/title on open).
    const results = data.films.map((f) => ({ ...f, synopsis: "", longSynopsis: undefined, reviews: undefined, castDetails: undefined }));
    return NextResponse.json(
      { results, page: data.page, totalPages: data.totalPages, totalResults: data.totalResults },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800" } },
    );
  } catch {
    return NextResponse.json({ error: "Search failed" }, { status: 502 });
  }
}

export async function POST(request: Request) {
  const noStore = { "Cache-Control": "private, no-store, max-age=0" };
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return NextResponse.json({ error: "Expected a JSON request." }, { status: 415, headers: noStore });
  }
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 4096) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: noStore });
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Cross-origin request denied." }, { status: 403, headers: noStore });
  }

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 4096) {
      return NextResponse.json({ error: "Request is too large." }, { status: 413, headers: noStore });
    }
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "Invalid JSON request." }, { status: 400, headers: noStore });
  }
  const q = body && typeof body === "object" && "query" in body && typeof body.query === "string"
    ? body.query.trim().slice(0, 300)
    : "";
  if (q.length < 2) {
    return NextResponse.json({ results: [], page: 1, totalPages: 0, totalResults: 0 }, { headers: noStore });
  }
  const limited = rateLimitResponse(request, "search", 90) ?? rateLimitResponse(request, "ai-search", 12);
  if (limited) {
    limited.headers.set("Cache-Control", noStore["Cache-Control"]);
    return limited;
  }
  if (!hasTmdbCredentials()) {
    return NextResponse.json({ error: "Search is not configured." }, { status: 503, headers: noStore });
  }

  try {
    const results = await runAiSearch(q, request.headers.get("x-gemini-key"));
    return NextResponse.json({ results, page: 1, totalPages: 1, totalResults: results.length }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "AI search failed." }, { status: 502, headers: noStore });
  }
}
