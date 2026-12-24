import { NextResponse } from "next/server";

/**
 * Best-effort per-IP rate limiting for the public API routes.
 * State is in-isolate memory (Workers isolates are ephemeral, so this
 * blunts bursts/abuse rather than guaranteeing a global quota) — backed
 * by edge caching + upstream fetch caching on the same routes.
 */
const buckets = new Map<string, number[]>();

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
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  hits.push(now);
  buckets.set(key, hits);

  if (buckets.size > 10_000) {
    for (const [k, v] of buckets) {
      if (v.length === 0 || now - v[v.length - 1] > windowMs) buckets.delete(k);
    }
  }

  if (hits.length > limit) {
    return NextResponse.json(
      { error: "Too many requests — please slow down a moment." },
      { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } },
    );
  }
  return null;
}
