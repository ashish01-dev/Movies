import "server-only";

import { unstable_cache } from "next/cache";
import { after } from "next/server";
import type { Film, Ratings } from "@/lib/types";

/**
 * Real external ratings — IMDb, Rotten Tomatoes (Tomatometer) and Metacritic
 * (Metascore). Nothing here is derived from TMDB's vote average: a score is
 * only returned when it was read from the source itself.
 *
 * Sources:
 *  - IMDb: the public GraphQL endpoint (batched, one request for the whole
 *    catalog), with Stremio's Cinemeta metadata as a second fallback.
 *  - Rotten Tomatoes: page JSON-LD / embedded criticsScore, with the site
 *    search used to resolve slugs (and disambiguate remakes by year).
 *  - Metacritic: page JSON-LD aggregateRating (Metascore), same slug
 *    resolution via the site search.
 *
 * Everything is memoised per process for 12h (scores move slowly) and
 * in-flight requests are de-duplicated, so a cold catalog sweep only hits
 * each source once per title and later renders cost nothing.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const TTL_MS = 12 * 60 * 60 * 1000;
const NULL_TTL_MS = 6 * 60 * 60 * 1000;
const FAILURE_TTL_MS = 60 * 1000;
const REQUEST_TIMEOUT_MS = 7000;
const CONCURRENCY = 6;

export type RatingKind = "movie" | "series";

export interface RatingItem {
  /** Caller's identifier (e.g. film slug) to key the result map by. */
  key: string;
  imdbId?: string;
  title: string;
  year?: number;
  kind: RatingKind;
}

export interface ExternalRatings {
  imdb?: number;
  imdbVotes?: string;
  rottenTomatoes?: number;
  metacritic?: number;
}

interface CacheEntry<T> {
  value: T | null;
  at: number;
  ttl: number;
}

const imdbCache = new Map<string, CacheEntry<{ score: number; votes?: number }>>();
const rtCache = new Map<string, CacheEntry<number | null>>();
const mcCache = new Map<string, CacheEntry<number | null>>();
const inflight = new Map<string, Promise<unknown>>();

function cacheGet<T>(map: Map<string, CacheEntry<T>>, key: string): { hit: boolean; value: T | null } {
  const entry = map.get(key);
  if (!entry) return { hit: false, value: null };
  if (Date.now() - entry.at > entry.ttl) {
    map.delete(key);
    return { hit: false, value: null };
  }
  return { hit: true, value: entry.value };
}

function cacheSet<T>(map: Map<string, CacheEntry<T>>, key: string, value: T | null, ttl = TTL_MS) {
  if (map.size > 800) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, { value, at: Date.now(), ttl });
}

/** De-duplicates concurrent work with the same key. */
function once<T>(key: string, run: () => Promise<T>): Promise<T> {
  const existing = inflight.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = run().finally(() => inflight.delete(key));
  inflight.set(key, promise);
  return promise;
}

/**
 * Keeps background hydration alive after the response has been sent.
 * `after()` throws outside a request scope (e.g. build-time prerender or
 * scripts), so fall back to a plain fire-and-forget promise there.
 */
function scheduleAfter(task: () => Promise<unknown>) {
  try {
    after(async () => {
      await task().catch(() => undefined);
    });
  } catch {
    void task().catch(() => undefined);
  }
}

async function fetchText(url: string, init: RequestInit = {}): Promise<{ status: number; text: string }> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "User-Agent": UA,
      "Accept-Language": "en-US,en;q=0.9",
      Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    cache: "no-store",
  });
  return { status: res.status, text: await res.text() };
}

function formatVotes(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

/* ----------------------------- text helpers ----------------------------- */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
};

function decodeEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (m, name: string) => NAMED_ENTITIES[name.toLowerCase()] ?? m);
}

/** Case/punctuation-insensitive title for matching TMDB titles against RT/MC. */
function normalizeTitle(input: string): string {
  return decodeEntities(input)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\(\s*(?:19|20)\d{2}\s*\)\s*$/g, "")
    .replace(/&/g, " and ")
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function titlesMatch(a: string, b: string): boolean {
  const na = normalizeTitle(a);
  const nb = normalizeTitle(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  // Tolerate a leading article difference ("The Bear" vs "Bear").
  const strip = (s: string) => s.replace(/^(the|a|an) /, "");
  const sa = strip(na);
  const sb = strip(nb);
  if (sa === sb) return true;
  // Tolerate a shortened official title ("Mission: Impossible – Dead
  // Reckoning" vs "... Part One"); the year check still guards remakes.
  const shorter = sa.length <= sb.length ? sa : sb;
  const longer = sa.length <= sb.length ? sb : sa;
  return shorter.length >= 4 && longer.startsWith(`${shorter} `);
}

function yearsMatch(target?: number, candidate?: number): boolean {
  if (!target || !candidate) return false;
  return Math.abs(target - candidate) <= 1;
}

/** URL slug from a title: RT uses underscores, Metacritic hyphens. */
function titleSlug(title: string, sep: "_" | "-"): string {
  return normalizeTitle(title).replace(/ and /g, sep === "_" ? "_and_" : "-and-").replace(/ /g, sep);
}

/**
 * Human-readable search query with diacritics folded to ASCII — RT and
 * Metacritic search don't match macronised titles ("Shōgun" → "Shogun").
 */
function searchTitle(title: string): string {
  return decodeEntities(title)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function parseJsonLd(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const push = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const v of value) push(v);
    } else if (value && typeof value === "object") {
      const obj = value as Record<string, unknown>;
      if (Array.isArray(obj["@graph"])) {
        for (const v of obj["@graph"]) push(v);
      } else {
        out.push(obj);
      }
    }
  };
  const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    try {
      push(JSON.parse(match[1]));
    } catch {
      // ignore malformed JSON-LD block
    }
  }
  return out;
}

function ldType(obj: Record<string, unknown>): string {
  const t = obj["@type"];
  return Array.isArray(t) ? t.map(String).join(",") : String(t ?? "");
}

function yearFromDate(value: unknown): number | undefined {
  if (typeof value !== "string") return undefined;
  const m = /^((?:19|20)\d{2})/.exec(value);
  return m ? Number(m[1]) : undefined;
}

/* --------------------------------- IMDb --------------------------------- */

interface ImdbScore {
  score: number;
  votes?: number;
}

/** GraphQL batch. Returns null when the endpoint itself failed (transient). */
async function fetchImdbGraphql(ids: string[]): Promise<Record<string, ImdbScore | null> | null> {
  if (ids.length === 0) return {};
  const query = `query { ${ids
    .map((id, i) => `t${i}: title(id: "${id}") { ratingsSummary { aggregateRating voteCount } }`)
    .join(" ")} }`;
  try {
    const res = await fetchText("https://api.graphql.imdb.com/", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Origin: "https://www.imdb.com",
        Referer: "https://www.imdb.com/",
        "x-imdb-client-name": "imdb-web-next",
        Accept: "application/graphql+json, application/json",
      },
      body: JSON.stringify({ query }),
    });
    if (res.status !== 200) return null;
    const json = JSON.parse(res.text) as {
      data?: Record<string, { ratingsSummary?: { aggregateRating?: number | null; voteCount?: number | null } | null } | null>;
    };
    const resolved: Record<string, ImdbScore | null> = {};
    ids.forEach((id, i) => {
      const summary = json.data?.[`t${i}`]?.ratingsSummary;
      const score = Number(summary?.aggregateRating);
      if (Number.isFinite(score) && score > 0) {
        resolved[id] = {
          score,
          votes: typeof summary?.voteCount === "number" ? summary.voteCount : undefined,
        };
      } else {
        resolved[id] = null;
      }
    });
    return resolved;
  } catch {
    return null;
  }
}

/** Cinemeta fallback. Throws on network failure so it is never cached as "no score". */
async function fetchCinemeta(imdbId: string): Promise<ImdbScore | null> {
  let hadError = false;
  for (const kind of ["movie", "series"]) {
    try {
      const res = await fetchText(`https://v3-cinemeta.strem.io/meta/${kind}/${imdbId}.json`, {
        headers: { Accept: "application/json" },
      });
      if (res.status !== 200) continue;
      const json = JSON.parse(res.text) as { meta?: { imdbRating?: string | number } };
      const score = Number(json.meta?.imdbRating);
      if (Number.isFinite(score) && score > 0) return { score };
    } catch {
      hadError = true;
    }
  }
  if (hadError) throw new Error(`Cinemeta failed for ${imdbId}`);
  return null;
}

/**
 * Persistent IMDb cache (R2 incremental cache in production). Keyed by the
 * sorted id batch so a catalog sweep is a single GraphQL request. Throws on
 * transient failures so Next does not persist an empty result.
 */
const cachedImdbBatch = unstable_cache(
  async (ids: string[]): Promise<Record<string, ImdbScore | null>> => {
    const graph = await fetchImdbGraphql(ids);
    if (graph) return graph;
    const out: Record<string, ImdbScore | null> = {};
    await Promise.all(
      ids.map(async (id) => {
        out[id] = await fetchCinemeta(id);
      }),
    );
    return out;
  },
  ["external-rating-imdb-batch-v1"],
  { revalidate: 12 * 60 * 60 },
);

async function resolveImdbBatch(ids: string[]): Promise<void> {
  const missing = [...new Set(ids)].filter((id) => /^tt\d+$/.test(id) && !cacheGet(imdbCache, id).hit);
  if (missing.length === 0) return;
  const sorted = [...missing].sort();
  const key = `imdb-batch:${sorted.join(",")}`;
  await once(key, async () => {
    try {
      // Chunk so a huge query never exceeds the endpoint's complexity budget.
      for (let offset = 0; offset < sorted.length; offset += 50) {
        const chunk = sorted.slice(offset, offset + 50);
        const result = await cachedImdbBatch(chunk);
        for (const id of chunk) {
          const score = result[id] ?? null;
          cacheSet(imdbCache, id, score, score ? TTL_MS : NULL_TTL_MS);
        }
      }
    } catch {
      for (const id of sorted) cacheSet(imdbCache, id, null, FAILURE_TTL_MS);
    }
  });
}

/* --------------------------- Rotten Tomatoes --------------------------- */

interface RtPageInfo {
  title?: string;
  year?: number;
  kind?: RatingKind;
  critics?: number;
}

function parseRtPage(html: string): RtPageInfo {
  const info: RtPageInfo = {};
  for (const obj of parseJsonLd(html)) {
    const type = ldType(obj);
    if (!/movie|tv/i.test(type)) continue;
    if (typeof obj.name === "string" && !info.title) info.title = obj.name;
    info.kind = /tv/i.test(type) ? "series" : "movie";
    info.year = yearFromDate(obj.dateCreated) ?? yearFromDate(obj.datePublished);
    const agg = obj.aggregateRating as Record<string, unknown> | undefined;
    if (agg && /tomatometer/i.test(String(agg.name ?? ""))) {
      const score = Number(agg.ratingValue);
      if (Number.isFinite(score) && score >= 0 && score <= 100) info.critics = score;
    }
    break;
  }
  if (!info.year) {
    const m = /"releaseYear"\s*:\s*"((?:19|20)\d{2})"/.exec(html) ?? /"releaseDate"\s*:\s*"[^"]*?((?:19|20)\d{2})"/.exec(html);
    if (m) info.year = Number(m[1]);
  }
  if (info.critics === undefined) {
    // The media scorecard payload carries the Tomatometer even when the
    // page's JSON-LD only describes the Audience Score.
    const block = /"criticsScore"\s*:\s*\{([^{}]*)\}/.exec(html);
    if (block) {
      const pct = /"scorePercent"\s*:\s*"(\d+)%"/.exec(block[1]);
      if (pct) info.critics = Number(pct[1]);
    }
  }
  return info;
}

interface RtSearchRow {
  href: string;
  kind: RatingKind;
  title: string;
  year?: number;
  score?: number;
}

function parseRtSearch(html: string): RtSearchRow[] {
  const rows: RtSearchRow[] = [];
  const rowRe = /<search-page-media-row([\s\S]*?)<\/search-page-media-row>/gi;
  let match: RegExpExecArray | null;
  while ((match = rowRe.exec(html))) {
    const block = match[0];
    const link = /href="(https:\/\/www\.rottentomatoes\.com\/(m|tv)\/[^"]+)"/.exec(block);
    if (!link) continue;
    const titleMatch = /slot="title"[^>]*>\s*([^<]+?)\s*<\/a>/i.exec(block) ?? /data-qa="info-name"[^>]*>\s*([^<]+?)\s*<\/a>/i.exec(block);
    const title = titleMatch ? decodeEntities(titleMatch[1]).trim() : "";
    const yearMatch =
      /(?:release-year|releaseyear)="((?:19|20)\d{2})"/i.exec(block) ??
      /(?:start-year|startyear)="((?:19|20)\d{2})"/i.exec(block) ??
      /(?:end-year|endyear)="((?:19|20)\d{2})"/i.exec(block);
    const scoreMatch = /(?:tomatometer-score|tomatometerscore)="(\d{1,3})"/i.exec(block);
    rows.push({
      href: link[1],
      kind: link[2] === "tv" ? "series" : "movie",
      title,
      year: yearMatch ? Number(yearMatch[1]) : undefined,
      score: scoreMatch ? Number(scoreMatch[1]) : undefined,
    });
  }
  return rows;
}

async function fetchRtScore(item: RatingItem): Promise<number | null> {
  const directSlug = titleSlug(item.title, "_");
  if (!directSlug) return null;
  const url = `https://www.rottentomatoes.com/${item.kind === "series" ? "tv" : "m"}/${directSlug}`;
  let directError: unknown = null;
  try {
    const res = await fetchText(url);
    if (res.status === 200) {
      const info = parseRtPage(res.text);
      const valid =
        info.critics !== undefined &&
        info.title !== undefined &&
        titlesMatch(info.title, item.title) &&
        info.kind === item.kind &&
        yearsMatch(item.year, info.year);
      if (valid && info.critics !== undefined) return info.critics;
    }
  } catch (error) {
    directError = error;
  }
  // Direct slug missed, 404'd, or resolved to a same-titled remake - search.
  // Network errors propagate so a transient failure is never cached as "no score".
  const res = await fetchText(`https://www.rottentomatoes.com/search?search=${encodeURIComponent(searchTitle(item.title))}`);
  if (res.status !== 200) {
    if (directError) throw directError;
    return null;
  }
  const rows = parseRtSearch(res.text);
  const candidates = rows.filter(
    (row) =>
      row.kind === item.kind &&
      titlesMatch(row.title, item.title) &&
      (item.year ? yearsMatch(item.year, row.year) : true),
  );
  const exactYear = candidates.find((row) => item.year && row.year === item.year);
  const picked = exactYear ?? candidates[0];
  if (!picked) return null;
  if (picked.score !== undefined) return picked.score;
  // Row had no score: open the page to check the critics score.
  const page = await fetchText(picked.href);
  if (page.status !== 200) return null;
  const info = parseRtPage(page.text);
  const valid = info.critics !== undefined && info.title && titlesMatch(info.title, item.title) && yearsMatch(item.year, info.year);
  return valid && info.critics !== undefined ? info.critics : null;
}

const cachedRtScore = unstable_cache(
  async (kind: RatingKind, title: string, year: number | null): Promise<number | null> =>
    fetchRtScore({ key: "", kind, title, year: year ?? undefined }),
  ["external-rating-rt-v1"],
  { revalidate: 6 * 60 * 60 },
);

async function resolveRt(item: RatingItem): Promise<number | null> {
  const key = `rt:${item.kind}:${normalizeTitle(item.title)}:${item.year ?? ""}`;
  const cached = cacheGet(rtCache, key);
  if (cached.hit) return cached.value;
  return once(key, async () => {
    try {
      const score = await cachedRtScore(item.kind, item.title, item.year ?? null);
      cacheSet(rtCache, key, score, score === null ? NULL_TTL_MS : TTL_MS);
      return score;
    } catch {
      cacheSet(rtCache, key, null, FAILURE_TTL_MS);
      return null;
    }
  });
}

/* ------------------------------ Metacritic ------------------------------ */

interface McPageInfo {
  title?: string;
  year?: number;
  kind?: RatingKind;
  meta?: number;
}

function parseMcPage(html: string): McPageInfo {
  const info: McPageInfo = {};
  for (const obj of parseJsonLd(html)) {
    const type = ldType(obj);
    if (!/movie|tv/i.test(type)) continue;
    const agg = obj.aggregateRating as Record<string, unknown> | undefined;
    if (!agg || !/metascore/i.test(String(agg.name ?? ""))) continue;
    const score = Number(agg.ratingValue);
    if (!Number.isFinite(score) || score < 0 || score > 100) continue;
    info.title = typeof obj.name === "string" ? obj.name : undefined;
    info.year = yearFromDate(obj.datePublished) ?? yearFromDate(obj.dateCreated);
    info.kind = /tv/i.test(type) ? "series" : "movie";
    info.meta = score;
    break;
  }
  return info;
}

interface McSearchRow {
  href: string;
  kind: RatingKind;
  title: string;
  year?: number;
  score?: number;
}

function parseMcSearch(html: string): McSearchRow[] {
  const rows: McSearchRow[] = [];
  // Each result is a `search-item` wrapper whose first anchor holds title,
  // type (movie / tv show), release date and Metascore.
  const parts = html.split('<div class="search-item"').slice(1);
  for (const part of parts) {
    const anchorEnd = part.indexOf("</a>");
    if (anchorEnd === -1) continue;
    const block = part.slice(0, anchorEnd + 4);
    const link = /<a href="(\/(movie|tv)\/[^"]+)"[^>]*>/i.exec(block);
    if (!link) continue;
    const titleMatch = /<p[^>]*>\s*([^<]+?)\s*<\/p>/i.exec(block);
    const dateMatch = /<span>\s*[A-Z][a-z]{2} \d{1,2}, ((?:19|20)\d{2})\s*<\/span>/.exec(block);
    const scoreMatch = /title="Metascore (\d{1,3}) out of 100"/i.exec(block);
    rows.push({
      href: `https://www.metacritic.com${link[1]}`,
      kind: link[2] === "tv" ? "series" : "movie",
      title: titleMatch ? decodeEntities(titleMatch[1]).trim() : "",
      year: dateMatch ? Number(dateMatch[1]) : undefined,
      score: scoreMatch ? Number(scoreMatch[1]) : undefined,
    });
  }
  return rows;
}

async function fetchMcScore(item: RatingItem): Promise<number | null> {
  const directSlug = titleSlug(item.title, "-");
  if (!directSlug) return null;
  const url = `https://www.metacritic.com/${item.kind === "series" ? "tv" : "movie"}/${directSlug}/`;
  let directError: unknown = null;
  try {
    const res = await fetchText(url);
    if (res.status === 200) {
      const info = parseMcPage(res.text);
      const valid =
        info.meta !== undefined &&
        info.title !== undefined &&
        titlesMatch(info.title, item.title) &&
        info.kind === item.kind &&
        yearsMatch(item.year, info.year);
      if (valid && info.meta !== undefined) return info.meta;
    }
  } catch (error) {
    directError = error;
  }
  // Network errors propagate so a transient failure is never cached as "no score".
  const res = await fetchText(`https://www.metacritic.com/search/${encodeURIComponent(searchTitle(item.title))}/`);
  if (res.status !== 200) {
    if (directError) throw directError;
    return null;
  }
  const rows = parseMcSearch(res.text);
  const candidates = rows.filter(
    (row) =>
      row.kind === item.kind &&
      titlesMatch(row.title, item.title) &&
      (item.year ? yearsMatch(item.year, row.year) : true),
  );
  const exactYear = candidates.find((row) => item.year && row.year === item.year);
  const picked = exactYear ?? candidates[0];
  if (!picked) return null;
  if (picked.score !== undefined) return picked.score;
  const page = await fetchText(picked.href);
  if (page.status !== 200) return null;
  const info = parseMcPage(page.text);
  const valid = info.meta !== undefined && info.title && titlesMatch(info.title, item.title) && yearsMatch(item.year, info.year);
  return valid && info.meta !== undefined ? info.meta : null;
}

const cachedMcScore = unstable_cache(
  async (kind: RatingKind, title: string, year: number | null): Promise<number | null> =>
    fetchMcScore({ key: "", kind, title, year: year ?? undefined }),
  ["external-rating-mc-v1"],
  { revalidate: 6 * 60 * 60 },
);

async function resolveMc(item: RatingItem): Promise<number | null> {
  const key = `mc:${item.kind}:${normalizeTitle(item.title)}:${item.year ?? ""}`;
  const cached = cacheGet(mcCache, key);
  if (cached.hit) return cached.value;
  return once(key, async () => {
    try {
      const score = await cachedMcScore(item.kind, item.title, item.year ?? null);
      cacheSet(mcCache, key, score, score === null ? NULL_TTL_MS : TTL_MS);
      return score;
    } catch {
      cacheSet(mcCache, key, null, FAILURE_TTL_MS);
      return null;
    }
  });
}

/* ------------------------------- public API ------------------------------ */

async function runPool<T>(tasks: Array<() => Promise<T>>, limit: number): Promise<T[]> {
  const results = new Array<T>(tasks.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, tasks.length) }, async () => {
    while (true) {
      const index = next++;
      if (index >= tasks.length) return;
      results[index] = await tasks[index]();
    }
  });
  await Promise.all(workers);
  return results;
}

export interface ExternalRatingsOptions {
  /**
   * How long a foreground request may wait for uncached scores. Cached
   * (in-memory or persistent) scores resolve almost instantly; anything
   * slower continues in the background via `after()`.
   */
  budgetMs?: number;
}

function rtCacheKey(item: RatingItem): string {
  return `rt:${item.kind}:${normalizeTitle(item.title)}:${item.year ?? ""}`;
}

function mcCacheKey(item: RatingItem): string {
  return `mc:${item.kind}:${normalizeTitle(item.title)}:${item.year ?? ""}`;
}

/** Reads only what is already in the fast in-memory cache. */
function collectRatings(list: RatingItem[]): Map<string, ExternalRatings> {
  const out = new Map<string, ExternalRatings>();
  for (const item of list) {
    const entry: ExternalRatings = {};
    if (item.imdbId) {
      const imdb = cacheGet(imdbCache, item.imdbId);
      if (imdb.hit && imdb.value) {
        entry.imdb = imdb.value.score;
        entry.imdbVotes = imdb.value.votes !== undefined ? formatVotes(imdb.value.votes) : undefined;
      }
    }
    const rt = cacheGet(rtCache, rtCacheKey(item));
    if (rt.hit && rt.value !== null) entry.rottenTomatoes = rt.value;
    const mc = cacheGet(mcCache, mcCacheKey(item));
    if (mc.hit && mc.value !== null) entry.metacritic = mc.value;
    if (entry.imdb !== undefined || entry.rottenTomatoes !== undefined || entry.metacritic !== undefined) {
      out.set(item.key, entry);
    }
  }
  return out;
}

/**
 * Fetches real IMDb / RT / Metacritic scores for a batch of titles.
 * Missing sources are simply omitted (never substituted with another score).
 *
 * Cached scores are returned immediately. Uncached lookups are hydrated in
 * the background (kept alive with `after()`); a caller can opt into a tiny
 * foreground budget for detail views where waiting a few hundred ms is
 * worthwhile.
 */
export async function getExternalRatings(
  items: RatingItem[],
  opts: ExternalRatingsOptions = {},
): Promise<Map<string, ExternalRatings>> {
  const unique = new Map<string, RatingItem>();
  for (const item of items) if (!unique.has(item.key)) unique.set(item.key, item);
  const list = [...unique.values()];
  if (list.length === 0) return new Map();

  const imdbIds = [
    ...new Set(list.map((item) => item.imdbId).filter((id): id is string => Boolean(id && /^tt\d+$/.test(id)))),
  ];

  const work = Promise.all([
    resolveImdbBatch(imdbIds),
    runPool(
      list.map((item) => async () => {
        await Promise.all([resolveRt(item), resolveMc(item)]);
      }),
      CONCURRENCY,
    ),
  ]).then(() => undefined);

  // Keep the work alive after the response even when we don't await it.
  scheduleAfter(() => work);

  const budgetMs = opts.budgetMs ?? 0;
  if (budgetMs > 0) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      work,
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, budgetMs);
      }),
    ]);
    if (timer) clearTimeout(timer);
  }

  return collectRatings(list);
}

/**
 * Attaches fetched external ratings to TMDB films. The TMDB score is kept
 * as-is (`ratings.tmdb`); unavailable external scores stay undefined.
 */
export async function attachExternalRatings(
  films: Film[],
  opts: ExternalRatingsOptions = {},
): Promise<Film[]> {
  // TMDB titles carry an IMDb id from external_ids; the curated Open Cinema
  // shorts bring their own verified IMDb id. Anything without one is left
  // untouched rather than guessed at.
  const targets = films.filter((film) => film.slug.startsWith("tmdb-") || Boolean(film.imdbId));
  if (targets.length === 0) return films;
  const ratings = await getExternalRatings(
    targets.map((film) => ({
      key: film.slug,
      imdbId: film.imdbId,
      title: film.title,
      year: film.year,
      kind: film.contentKind === "series" ? "series" : "movie",
    })),
    opts,
  );
  if (ratings.size === 0) return films;
  return films.map((film) => {
    const extra = ratings.get(film.slug);
    if (!extra) return film;
    const merged: Ratings = { ...(film.ratings ?? {}), ...extra };
    return { ...film, ratings: merged };
  });
}
