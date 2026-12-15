#!/usr/bin/env node
/**
 * Amovies media ingest
 *
 * Copies a film into MEDIA_ROOT (./content by default) or transcodes it to a
 * local HLS ladder, and prints the JSON snippet to paste into data/catalog.json.
 *
 *   node scripts/ingest.mjs --input "D:/films/my-film.mp4" --slug my-film --hls
 *   node scripts/ingest.mjs "D:/films/my-film.mp4"          # straight copy
 *
 * Requires ffmpeg on PATH for --hls and poster extraction.
 */

import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mediaRoot = path.resolve(process.env.MEDIA_ROOT || path.join(root, "content"));
const artworkDir = path.join(root, "public", "media", "artwork");

const rawArgs = process.argv.slice(2);
const flags = new Map();
const positional = [];

for (let index = 0; index < rawArgs.length; index += 1) {
  const arg = rawArgs[index];
  if (arg.startsWith("--")) {
    const key = arg.slice(2);
    const next = rawArgs[index + 1];
    if (next && !next.startsWith("--")) {
      flags.set(key, next);
      index += 1;
    } else {
      flags.set(key, true);
    }
  } else {
    positional.push(arg);
  }
}

const input = flags.get("input") || positional[0];
const wantHls = Boolean(flags.get("hls"));
const crf = String(flags.get("crf") || "20");

if (!input || input === true) {
  console.error("Usage: node scripts/ingest.mjs --input <file> --slug <slug> [--hls] [--crf 20]");
  process.exit(1);
}

const inputPath = path.resolve(String(input));

if (!existsSync(inputPath) || !statSync(inputPath).isFile()) {
  console.error(`Input not found: ${inputPath}`);
  process.exit(1);
}

const slug = String(
  flags.get("slug") ||
    path
      .basename(inputPath, path.extname(inputPath))
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, ""),
);

if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error(`Invalid slug: ${slug}. Use lowercase letters, numbers, and hyphens.`);
  process.exit(1);
}

const targetDir = path.join(mediaRoot, slug);
mkdirSync(targetDir, { recursive: true });
mkdirSync(artworkDir, { recursive: true });

function run(command, args, { quiet = false } = {}) {
  if (!quiet) console.log(`\n$ ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    stdio: quiet ? "ignore" : "inherit",
    windowsHide: true,
  });
  return result.status === 0;
}

const hasFfmpeg = run("ffmpeg", ["-version"], { quiet: true });

function probeDuration() {
  if (!hasFfmpeg) return 10;
  const result = spawnSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      inputPath,
    ],
    { encoding: "utf8", windowsHide: true },
  );
  const value = Number.parseFloat(result.stdout?.trim() || "");
  return Number.isFinite(value) && value > 0 ? value : 10;
}

function makePoster(duration) {
  const posterPath = path.join(artworkDir, `${slug}-poster.jpg`);
  const frameAt = Math.max(1, Math.min(20, duration * 0.12));
  const ok = hasFfmpeg
    ? run("ffmpeg", [
        "-y",
        "-ss",
        frameAt.toFixed(2),
        "-i",
        inputPath,
        "-frames:v",
        "1",
        "-vf",
        "scale=900:-2",
        "-q:v",
        "3",
        posterPath,
      ])
    : false;

  if (ok) {
    console.log(`\nPoster written to public/media/artwork/${slug}-poster.jpg`);
    return `/media/artwork/${slug}-poster.jpg`;
  }

  console.warn("\nSkipped poster extraction (ffmpeg not available or frame failed).");
  return null;
}

const extension = path.extname(inputPath).toLowerCase();
const duration = probeDuration();
let sourceEntry;

if (wantHls) {
  if (!hasFfmpeg) {
    console.error(
      "\nHLS requires ffmpeg on PATH. Install ffmpeg (https://ffmpeg.org) or run without --hls to copy the file as-is.",
    );
    process.exit(1);
  }

  const playlist = path.join(targetDir, "index.m3u8");
  const segments = path.join(targetDir, "segment-%03d.ts");

  const ok = run("ffmpeg", [
    "-y",
    "-i",
    inputPath,
    "-c:v",
    "libx264",
    "-preset",
    "slow",
    "-crf",
    crf,
    "-profile:v",
    "high",
    "-pix_fmt",
    "yuv420p",
    "-force_key_frames",
    "expr:gte(t,n_forced*6)",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-ac",
    "2",
    "-hls_time",
    "6",
    "-hls_playlist_type",
    "vod",
    "-hls_list_size",
    "0",
    "-hls_segment_filename",
    segments,
    playlist,
  ]);

  if (!ok) {
    console.error("\nffmpeg failed. Nothing was written to the catalog.");
    process.exit(1);
  }

  sourceEntry = { kind: "hls", label: "HD", src: `${slug}/index.m3u8` };
} else {
  const fileName = path.basename(inputPath);
  const destination = path.join(targetDir, fileName);

  if (path.resolve(destination) !== inputPath) {
    copyFileSync(inputPath, destination);
    console.log(`\nCopied to ${path.relative(root, destination)}`);
  } else {
    console.log(`\nFile is already inside MEDIA_ROOT: ${destination}`);
  }

  sourceEntry = {
    kind: extension === ".m3u8" ? "hls" : "mp4",
    label: "HD",
    src: `${slug}/${fileName}`,
  };
}

const poster = makePoster(duration);
const snippet = {
  sources: [sourceEntry],
  ...(poster ? { poster } : {}),
  subtitles: [],
};

console.log("\nPaste this into the matching film in data/catalog.json:\n");
console.log(JSON.stringify(snippet, null, 2));
console.log(
  "\nThe bare source path is signed automatically at request time. Set MEDIA_SECRET before deploying.",
);
