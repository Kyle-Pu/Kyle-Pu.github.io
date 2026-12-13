# Drop photos here

Put your original photos (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, `.gif`) in
this folder. They are never served directly.

## Thumbnails

`npm run photos` builds deploy-sized copies in `../generated/480`, `/960`, and
`/1600`. Every copy is re-encoded from scratch, so EXIF, GPS, IPTC, XMP, color
profiles, and embedded previews are all stripped — only the pixels survive.
It also auto-rotates iPhone photos based on their EXIF orientation before the
metadata is removed.

The page loads those thumbnails via `srcset` (480/960/1600px), so browsers pick
the smallest file that still looks sharp at each tile's size. The same run also
records aspect ratios in `../photosManifest.json`, so the gallery is laid out
correctly before a single image has loaded — photos simply fade into their
reserved spots. Thumbnails are cached by modification time; re-runs only process
new or changed photos.

You usually don't need to run it yourself: `npm start` and `npm run build` do it
automatically.

## Metadata

This folder is committed to a public repository, so the originals must not carry
EXIF/GPS data. Run this after adding photos:

```bash
npm run strip-photos
```

It rewrites each original in place, baking EXIF orientation into the pixels and
dropping all other metadata (EXIF, GPS, XMP, IPTC, ICC, comments, embedded
previews). Re-run `npm run photos` afterward to refresh the thumbnails.

## Labeling photos

```bash
npm run label-photos
```

It opens each original, then asks for a bold header and a caption. Enter keeps
the current value, `-` clears it, `:s` skips, `:q` saves and quits. Use
`npm run label-photos -- --missing` to revisit only unlabeled photos and
`-- --no-open` to skip opening them.

Labels are stored in `../photosMeta.json`, keyed by file name, so you can also
edit them by hand:

```json
{
  "2026-nyc.jpg": {
    "header": "New York, New York",
    "caption": "A balcony I wish I owned."
  }
}
```
