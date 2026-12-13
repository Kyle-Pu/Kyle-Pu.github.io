#!/usr/bin/env node
// Builds deploy-sized, metadata-free thumbnails for the Photos page.
//
//   npm run photos
//
// Reads originals from src/components/Photos/photos and writes three widths
// (480 / 960 / 1600px) into src/components/Photos/generated, re-encoding each
// one so EXIF/GPS/thumbnails and every other metadata block is dropped. Only
// pixel data survives. Outputs are cached by mtime, so re-runs are cheap.
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const sourceDir = path.join(root, "src", "components", "Photos", "photos");
const outputRoot = path.join(root, "src", "components", "Photos", "generated");
const manifestPath = path.join(root, "src", "components", "Photos", "photosManifest.json");

const SIZES = [480, 960, 1600];
const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);

const files = (await fs.readdir(sourceDir))
  .filter((file) => IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log("No photos to process.");
  process.exit(0);
}

for (const size of SIZES) {
  await fs.mkdir(path.join(outputRoot, String(size)), { recursive: true });
}

async function isFresh(sourcePath, outputPath) {
  try {
    const [sourceStat, outputStat] = await Promise.all([
      fs.stat(sourcePath),
      fs.stat(outputPath),
    ]);
    return outputStat.mtimeMs >= sourceStat.mtimeMs;
  } catch {
    return false;
  }
}

function encode(image, extension) {
  switch (extension) {
    case ".png":
      return image.png({ compressionLevel: 9, palette: true });
    case ".webp":
      return image.webp({ quality: 80 });
    case ".avif":
      return image.avif({ quality: 50 });
    case ".gif":
      return image.gif();
    default:
      return image.jpeg({ quality: 82, mozjpeg: true });
  }
}

let built = 0;
let cached = 0;

for (const file of files) {
  const sourcePath = path.join(sourceDir, file);
  const extension = path.extname(file).toLowerCase();

  for (const size of SIZES) {
    const outputPath = path.join(outputRoot, String(size), file);

    if (await isFresh(sourcePath, outputPath)) {
      cached += 1;
      continue;
    }

    try {
      // .rotate() bakes EXIF orientation into the pixels before the metadata
      // is dropped; sharp omits all metadata unless asked to keep it.
      const image = sharp(sourcePath)
        .rotate()
        .resize({
          width: size,
          height: size,
          fit: "inside",
          withoutEnlargement: true,
        });

      await encode(image, extension).toFile(outputPath);
      built += 1;
    } catch (error) {
      console.warn(`  ! ${file} (${size}px): ${error.message}`);
      // Fall back to the original so the page still works.
      await fs.copyFile(sourcePath, outputPath);
    }
  }
}

// Remove stale variants for photos that are gone.
const sourceSet = new Set(files);
let removed = 0;

for (const size of SIZES) {
  const dir = path.join(outputRoot, String(size));
  for (const file of await fs.readdir(dir)) {
    if (!sourceSet.has(file)) {
      await fs.unlink(path.join(dir, file));
      removed += 1;
    }
  }
}

// Record intrinsic dimensions (from the largest variant) so the page can lay
// out the mosaic correctly before a single image has loaded. Without this the
// grid has to guess ratios and visibly re-sort while photos arrive.
const manifest = {};
for (const file of files) {
  try {
    const metadata = await sharp(
      path.join(outputRoot, String(SIZES[SIZES.length - 1]), file)
    ).metadata();
    manifest[file] = { width: metadata.width, height: metadata.height };
  } catch (error) {
    console.warn(`  ! ${file}: could not read dimensions (${error.message})`);
  }
}

await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(
  `Photos: built ${built}, cached ${cached}, removed ${removed} stale file(s).`
);
