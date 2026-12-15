import "server-only";

import crypto from "node:crypto";
import path from "node:path";

const DEV_SECRET = "nocturne-development-media-secret";
const secret = process.env.MEDIA_SECRET || DEV_SECRET;

if (process.env.NODE_ENV === "production" && !process.env.MEDIA_SECRET) {
  console.warn(
    "[nocturne] MEDIA_SECRET is not set. Falling back to the development secret — set a long random value before deploying.",
  );
}

export const MEDIA_TTL_SECONDS = 60 * 60 * 6;

function normalizeRelative(input: string) {
  return input
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/\/{2,}/g, "/");
}

function sign(relativePath: string, exp: number) {
  const normalized = normalizeRelative(relativePath);
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${normalized}:${exp}`)
    .digest("base64url");
  const encoded = normalized.split("/").map(encodeURIComponent).join("/");
  return { url: `/api/media/${encoded}?exp=${exp}&sig=${sig}`, exp, sig };
}

export function signMediaPath(relativePath: string, ttlSeconds = MEDIA_TTL_SECONDS) {
  return sign(relativePath, Math.floor(Date.now() / 1000) + ttlSeconds);
}

export function signMediaPathWithExpiry(relativePath: string, exp: number) {
  return sign(relativePath, exp);
}

export function verifyMediaSignature(relativePath: string, exp: number, signature: string) {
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
