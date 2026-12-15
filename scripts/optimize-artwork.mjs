import sharp from "sharp";
import { readdir, rename, unlink } from "node:fs/promises";
import path from "node:path";

const dir = path.join(process.cwd(), "public", "media", "artwork");
const files = (await readdir(dir)).filter((f) => /\.(jpe?g|png|webp)$/i.test(f));

for (const file of files) {
  if (file.endsWith(".optimized.jpg")) continue;

  const input = path.join(dir, file);
  const base = file.replace(/\.(jpe?g|png|webp)$/i, "");
  const output = path.join(dir, `${base}.jpg`);
  const tmp = path.join(dir, `${base}.optimized.jpg`);
  const meta = await sharp(input).metadata();
  const width = Math.min(900, meta.width ?? 900);

  await sharp(input)
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .jpeg({ quality: 84, progressive: true })
    .toFile(tmp);

  if (input !== output) await unlink(input);
  await rename(tmp, output);

  const outMeta = await sharp(output).metadata();
  console.log(`${file} -> ${base}.jpg (${outMeta.width}x${outMeta.height})`);
}
