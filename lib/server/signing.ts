import "server-only";

import crypto from "node:crypto";
import path from "node:path";

const DEV_SECRET = "nocturne-development-media-secret";
const envSecret = process.env.MEDIA_SECRET || null;
// Fail closed in production: without a real secret, signatures can never
// verify (see verifyMediaSignature), so self-hosted media stays locked.
const secret: string | null = envSecret || (process.env.NODE_ENV === "production" ? null : DEV_SECRET);

if (process.env.NODE_ENV === "production" && !envSecret) {
  console.warn(
    "[amovies] MEDIA_SECRET is not set — signed media URLs are disabled. Set a long random value via `wrangler secret put MEDIA_SECRET`.",
  );
}

// Short-lived signed media links: one hour instead of six. (Only local
// self-hosted media uses these; the open-cinema shorts stream from archive.org.)
export const MEDIA_TTL_SECONDS = 60 * 60;

function normalizeRelative(input: string) {
  return input
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/{2,}/g, "/");
}

function sign(relativePath: string, exp: number) {
  const normalized = normalizeRelative(relativePath);
  const encoded = normalized.split("/").map(encodeURIComponent).join("/");
  if (!secret) {
    // No signing key configured (production misconfiguration): emit an
    // unsigned URL that the media route will reject — never a forgeable link.
    return { url: `/api/media/${encoded}?exp=${exp}&sig=`, exp, sig: "" };
  }
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${normalized}:${exp}`)
    .digest("base64url");
  return { url: `/api/media/${encoded}?exp=${exp}&sig=${sig}`, exp, sig };
}

export function signMediaPath(relativePath: string, ttlSeconds = MEDIA_TTL_SECONDS) {
  return sign(relativePath, Math.floor(Date.now() / 1000) + ttlSeconds);
}

export function signMediaPathWithExpiry(relativePath: string, exp: number) {
  return sign(relativePath, exp);
}

export function verifyMediaSignature(relativePath: string, exp: number, signature: string) {
  if (!secret) return false;
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${normalizeRelative(relativePath)}:${exp}`)
    .digest();

  let provided: Buffer;
  try {
    provided = Buffer.from(signature, "base64url");
  } catch {
    return false;
  }

  return provided.length === expected.length && crypto.timingSafeEqual(provided, expected);
}

/**
 * Absolute URLs (CDN / external) pass through untouched. Anything else is a
 * path inside MEDIA_ROOT and gets a short-lived signed URL.
 */
export function resolveSource(src: string) {
  if (/^(https?:)?\/\//i.test(src) || src.startsWith("/")) return src;
  return signMediaPath(src).url;
}

export function getMediaRoot() {
  // The media directory is mounted at runtime, not bundled with the app.
  return path.resolve(
    /* turbopackIgnore: true */ process.env.MEDIA_ROOT ||
      path.join(process.cwd(), "content"),
  );
}
