import { NextResponse } from "next/server";

/**
 * Best-effort per-IP burst limiting for public API routes.
 * Cloudflare isolates do not share this map. Account-level Cloudflare rate
 * limiting is still required for a durable, cross-isolate quota.
 */
const buckets = new Map<string, { start: number; hits: number }>();
const MAX_BUCKETS = 10_000;

function clientIp(request: Request): string {
  // Cloudflare sets cf-connecting-ip itself and clients cannot spoof it.
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  // Only trust a forwarding header when an operator explicitly says the app
  // sits behind a trusted proxy (self-hosted setups). Otherwise treat the
  // client as unknown instead of letting a spoofed x-forwarded-for bypass limits.
  if (process.env.TRUST_PROXY === "1") {
    const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwarded) return forwarded;
  }
  return "unknown";
}

/** Returns a 429 response when over the limit, otherwise null. */
export function rateLimitResponse(request: Request, bucket: string, limit: number, windowMs = 60_000): NextResponse | null {
  const now = Date.now();
  const key = `${bucket}:${clientIp(request)}`;
  const current = buckets.get(key);
  const state = !current || now - current.start >= windowMs
    ? { start: now, hits: 1 }
    : { start: current.start, hits: current.hits + 1 };
  // Refresh insertion order so an active key is least likely to be evicted.
  buckets.delete(key);
  buckets.set(key, state);

  if (buckets.size > MAX_BUCKETS) {
    for (const [candidate, value] of buckets) {
      if (now - value.start >= windowMs) buckets.delete(candidate);
      if (buckets.size <= MAX_BUCKETS) break;
    }
    while (buckets.size > MAX_BUCKETS) {
      const oldest = buckets.keys().next().value;
      if (oldest === undefined) break;
      buckets.delete(oldest);
    }
  }

  if (state.hits > limit) {
    return NextResponse.json(
      { error: "Too many requests — please slow down a moment." },
      { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } },
    );
  }
  return null;
}
