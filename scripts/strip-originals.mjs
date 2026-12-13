#!/usr/bin/env node
// One-off (and re-runnable) metadata purge for the photos you commit to the
// repo. Rewrites each original in place with only pixel data:
//
//   node scripts/strip-originals.mjs
//
// EXIF orientation is baked into the pixels first, so photos keep displaying
// upright once the orientation tag is gone. JPEGs are re-encoded at high
// quality; PNG/WebP/AVIF keep their format. Run `npm run photos` afterward to
// refresh the deploy thumbnails.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const photosDir = path.join(root, "src", "components", "Photos", "photos");

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);

const files = (await fs.readdir(photosDir))
  .filter((file) => IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log("No photos found.");
  process.exit(0);
}

function encode(image, extension) {
  switch (extension) {
    case ".png":
      return image.png({ compressionLevel: 9 });
    case ".webp":
      return image.webp({ quality: 95 });
    case ".avif":
      return image.avif({ quality: 70 });
    case ".gif":
      return image.gif();
    default:
      return image.jpeg({ quality: 95, mozjpeg: true });
  }
}

function formatMb(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

let stripped = 0;
let skipped = 0;
let bytesBefore = 0;
let bytesAfter = 0;

for (const file of files) {
  const filePath = path.join(photosDir, file);
  const extension = path.extname(file).toLowerCase();
  const before = await fs.stat(filePath);
  bytesBefore += before.size;

  const metadata = await sharp(filePath).metadata();
  const hasMetadata = Boolean(
    metadata.exif ||
      metadata.iptc ||
      metadata.xmp ||
      metadata.comments ||
      metadata.icc ||
      (metadata.orientation && metadata.orientation !== 1)
  );

  if (!hasMetadata) {
    skipped += 1;
    bytesAfter += before.size;
    continue;
  }

  const tempPath = path.join(photosDir, `${file}.tmp${extension}`);

  try {
    // sharp drops every metadata block unless asked to keep it; .rotate()
    // bakes the EXIF orientation into the pixel data before the tag dies.
    const image = sharp(filePath, { animated: extension === ".gif" }).rotate();

    await encode(image, extension).toFile(tempPath);
    await fs.rename(tempPath, filePath);

    const after = await fs.stat(filePath);
    bytesAfter += after.size;
    stripped += 1;
    console.log(
      `  ✓ ${file}  ${formatMb(before.size)} → ${formatMb(after.size)}`
    );
  } catch (error) {
    await fs.rm(tempPath, { force: true });
    bytesAfter += before.size;
    console.warn(`  ! ${file}: ${error.message}`);
  }
}

// Verify every file is clean.
let remaining = 0;
for (const file of files) {
  const metadata = await sharp(path.join(photosDir, file)).metadata();
  if (
    metadata.exif ||
    metadata.iptc ||
    metadata.xmp ||
    metadata.comments ||
    metadata.icc
  ) {
    remaining += 1;
    console.warn(`  ! metadata still present: ${file}`);
  }
}

console.log(
  `\nStripped ${stripped}, already clean ${skipped}, still dirty ${remaining}.`
);
console.log(`Total ${formatMb(bytesBefore)} → ${formatMb(bytesAfter)}.`);
