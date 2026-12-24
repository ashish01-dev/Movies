import { NextResponse } from "next/server";
import { getFilms } from "@/lib/server/catalog";
import { aiMatchFilms, genreHintsFor, scoreFilmForQuery, tokenize } from "@/lib/ai-match";
import { GENRES } from "@/lib/genres";
import { geminiIntent } from "@/lib/server/gemini";
import { discoverByGenres, hasTmdbCredentials, searchTmdbPeople, searchTmdbTitles } from "@/lib/server/tmdb";
import type { Film } from "@/lib/types";
import { rateLimitResponse } from "@/lib/server/rate-limit";

export const runtime = "nodejs";

/**
 * Live TMDB search proxy (server-only credentials).
 * GET /api/search?type=titles|people&q=...&page=1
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
  const limited = rateLimitResponse(request, "search", 90);
  if (limited) return limited;
  if (type === "ai") {
    // AI Search may spend the server Gemini key: much tighter per-IP limit.
    const limitedAi = rateLimitResponse(request, "ai-search", 12);
    if (limitedAi) return limitedAi;
  }
  if (!hasTmdbCredentials()) {
    return NextResponse.json({ error: "Search is not configured" }, { status: 503 });
  }

  try {
    if (type === "ai") {
      // Interpret the free-text plot/mood: Gemini intent (when a key is
      // available) + local keyword hints widen the genre net, the cached
      // catalog is scored locally, then everything is re-ranked by plot
      // overlap against TMDB discover/title hits.
      const catalog = await getFilms().catch(() => []);
      const intent = await geminiIntent(q, request.headers.get("x-gemini-key")).catch(() => null);
      const boostedQuery = intent
        ? [q, intent.mood, intent.genres.join(" "), intent.searchTerms.join(" ")].filter(Boolean).join(" ")
        : q;
      const tokens = tokenize(boostedQuery);

      const genreNames = new Set<string>([
        ...genreHintsFor(q).flatMap((h) => h.genres),
        ...(intent?.genres ?? []),
      ]);
      const idsFor = (kind: "movie" | "series") =>
        GENRES.filter((g) => genreNames.has(g.name))
          .map((g) => (kind === "movie" ? g.movieId : g.tvId))
          .filter((id): id is number => id != null);

      const [discoveredMovies, discoveredSeries, titleHits] = await Promise.all([
        idsFor("movie").length ? discoverByGenres("movie", idsFor("movie")).catch(() => []) : Promise.resolve([]),
        idsFor("series").length ? discoverByGenres("series", idsFor("series")).catch(() => []) : Promise.resolve([]),
        searchTmdbTitles(q, 1).then((d) => d.films).catch(() => []),
      ]);
      const bySlug = new Map<string, Film>();
      for (const film of [...catalog, ...discoveredMovies, ...discoveredSeries, ...titleHits]) {
        if (!bySlug.has(film.slug)) bySlug.set(film.slug, film);
      }
      // Catalog entries carry rich synopses — prefer them over basic hits.
      for (const film of catalog) bySlug.set(film.slug, film);
      const rankedAll = [...bySlug.values()]
        .map((film) => ({ film, score: scoreFilmForQuery(film, boostedQuery, tokens) }))
        .filter((x) => x.score > 0);
      const withinLength = intent?.minutesMax
        ? rankedAll.filter((x) => x.film.runtime === 0 || x.film.runtime <= intent.minutesMax! + 15)
        : rankedAll;
      const ranked = (withinLength.length > 0 ? withinLength : rankedAll)
        .sort((a, b) => b.score - a.score || (b.film.ratings?.tmdb ?? b.film.rating) - (a.film.ratings?.tmdb ?? a.film.rating))
        .slice(0, 24)
        .map((x) => x.film);
      const localTop = aiMatchFilms(catalog, boostedQuery, 12);
      const merged = [...ranked];
      for (const film of localTop) {
        if (!merged.some((f) => f.slug === film.slug)) merged.push(film);
      }
      const results = merged
        .slice(0, 24)
        .map((f) => ({ ...f, synopsis: "", longSynopsis: undefined, reviews: undefined, castDetails: undefined }));
      return NextResponse.json(
        { results, page: 1, totalPages: 1, totalResults: results.length },
        { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800" } },
      );
    }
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
