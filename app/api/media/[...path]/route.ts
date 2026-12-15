import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import type { NextRequest } from "next/server";

import {
  getMediaRoot,
  signMediaPathWithExpiry,
  verifyMediaSignature,
} from "@/lib/server/signing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME: Record<string, string> = {
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".m3u8": "application/vnd.apple.mpegurl",
  ".ts": "video/mp2t",
  ".m4s": "video/iso.segment",
  ".aac": "audio/aac",
  ".mp3": "audio/mpeg",
  ".vtt": "text/vtt",
  ".srt": "application/x-subrip",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
};

const PLAYLIST_HEADERS = {
  "Content-Type": "application/vnd.apple.mpegurl",
  "Cache-Control": "private, no-store",
};

function parseRange(header: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/i.exec(header.trim());
  if (!match) return null;

  const [, startRaw, endRaw] = match;
  if (startRaw === "" && endRaw === "") return null;

  if (startRaw === "") {
    const suffix = Number(endRaw);
    if (!Number.isFinite(suffix) || suffix <= 0) return "invalid" as const;
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }

  const start = Number(startRaw);
  const end = endRaw === "" ? size - 1 : Number(endRaw);

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start > end ||
    start >= size
  ) {
    return "invalid" as const;
  }

  return { start, end: Math.min(end, size - 1) };
}

function toWebStream(stream: Readable) {
  return Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>;
}

async function servePlaylist(
  absolutePath: string,
  relativePath: string,
  exp: number,
) {
  const text = await readFile(absolutePath, "utf8");
  const directory = path.posix.dirname(relativePath.replace(/\\/g, "/"));

  const rewrite = (uri: string) => {
    const trimmed = uri.trim();
    if (!trimmed || /^(https?:|data:|blob:)/i.test(trimmed)) return uri;

    const [rawPath, query] = trimmed.split("?");
    const cleanPath = rawPath.replace(/^\/+/, "");
    const resolved = path.posix.normalize(
      path.posix.join(directory === "." ? "" : directory, cleanPath),
    );

    if (!resolved || resolved.startsWith("..")) return uri;

    const { url } = signMediaPathWithExpiry(resolved, exp);
    return query ? `${url}&${query}` : url;
  };

  const rewritten = text
    .split(/\r?\n/)
    .map((line) => {
      if (!line.trim()) return line;
      if (line.trimStart().startsWith("#")) {
        return line.replace(/URI="([^"]+)"/g, (_match, uri: string) => `URI="${rewrite(uri)}"`);
      }
      return rewrite(line);
    })
    .join("\n");

  return new Response(rewritten, { status: 200, headers: PLAYLIST_HEADERS });
}

async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
  headOnly: boolean,
) {
  const { path: segments } = await context.params;
  const relativePath = segments.join("/");

  if (!relativePath) {
    return new Response("Not found", { status: 404 });
  }

  const exp = Number(request.nextUrl.searchParams.get("exp"));
  const signature = request.nextUrl.searchParams.get("sig") ?? "";

  if (!verifyMediaSignature(relativePath, exp, signature)) {
    return new Response("Forbidden", { status: 403 });
  }

  const root = getMediaRoot();
  const absolutePath = path.resolve(root, relativePath);

  if (absolutePath !== root && !absolutePath.startsWith(root + path.sep)) {
    return new Response("Forbidden", { status: 403 });
  }

  let info;
  try {
    info = await stat(absolutePath);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  if (!info.isFile()) {
    return new Response("Not found", { status: 404 });
  }

  const extension = path.extname(absolutePath).toLowerCase();

  if (extension === ".m3u8") {
    if (headOnly) {
      return new Response(null, {
        status: 200,
        headers: {
          ...PLAYLIST_HEADERS,
          "Content-Length": String(info.size),
        },
      });
    }
    return servePlaylist(absolutePath, relativePath, exp);
  }

  const headers: Record<string, string> = {
    "Content-Type": MIME[extension] ?? "application/octet-stream",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, max-age=0, must-revalidate",
    "Content-Disposition": `inline; filename="${path.basename(absolutePath).replace(/"/g, "")}"`,
  };

  const rangeHeader = request.headers.get("range");

  if (rangeHeader) {
    const parsed = parseRange(rangeHeader, info.size);

    if (parsed === "invalid") {
      return new Response(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${info.size}` },
      });
    }

    if (parsed) {
      const { start, end } = parsed;
      const rangedHeaders = {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${info.size}`,
        "Content-Length": String(end - start + 1),
      };

      if (headOnly) {
        return new Response(null, { status: 206, headers: rangedHeaders });
      }

      return new Response(toWebStream(createReadStream(absolutePath, { start, end })), {
        status: 206,
        headers: rangedHeaders,
      });
    }
  }

  const fullHeaders = { ...headers, "Content-Length": String(info.size) };

  if (headOnly) {
    return new Response(null, { status: 200, headers: fullHeaders });
  }

  return new Response(toWebStream(createReadStream(absolutePath)), {
    status: 200,
    headers: fullHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return handle(request, context, false);
}

export async function HEAD(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return handle(request, context, true);
}
