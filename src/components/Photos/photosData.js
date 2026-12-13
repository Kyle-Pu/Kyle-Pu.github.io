import photosMeta from "./photosMeta.json";
import photosManifest from "./photosManifest.json";

// ─────────────────────────────────────────────────────────────────────────────
// HOW TO ADD PHOTOS
//
// 1. Drop originals (jpg, jpeg, png, webp, avif, gif) into ./photos.
// 2. Run `npm run photos` (also runs automatically before `npm start` and
//    `npm run build`). It writes metadata-free 480/960/1600px thumbnails into
//    ./generated plus a photosManifest.json of aspect ratios, which lets the
//    gallery lay itself out before the images load.
// 3. Optionally add a bold header / caption for any of them in ./photosMeta.json
//    or with `npm run label-photos`.
// ─────────────────────────────────────────────────────────────────────────────

function byFilename(modules) {
  const map = {};
  for (const [filePath, url] of Object.entries(modules)) {
    map[filePath.split("/").pop()] = url;
  }
  return map;
}

const large = byFilename(
  import.meta.glob("./generated/1600/*", {
    eager: true,
    query: "?url",
    import: "default",
  })
);

const medium = byFilename(
  import.meta.glob("./generated/960/*", {
    eager: true,
    query: "?url",
    import: "default",
  })
);

const small = byFilename(
  import.meta.glob("./generated/480/*", {
    eager: true,
    query: "?url",
    import: "default",
  })
);

export const photos = Object.keys(large)
  .sort()
  .map((filename) => {
    const meta = photosMeta[filename] || {};
    const size = photosManifest[filename];
    const srcSet = [
      small[filename] && `${small[filename]} 480w`,
      medium[filename] && `${medium[filename]} 960w`,
      large[filename] && `${large[filename]} 1600w`,
    ]
      .filter(Boolean)
      .join(", ");

    return {
      src: large[filename],
      srcSet,
      filename,
      ratio: size && size.width && size.height ? size.width / size.height : 1.4,
      header: meta.header,
      caption: meta.caption,
    };
  });
