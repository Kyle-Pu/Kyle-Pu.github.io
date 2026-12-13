#!/usr/bin/env node
// Local-only photo labeler. Not part of the site build.
//
// Usage:
//   npm run label-photos            label every photo
//   npm run label-photos -- --missing   only photos without labels
//   npm run label-photos -- --no-open   don't open each photo in Preview
//
// For each photo it opens the image (macOS/Linux), then asks for a bold header
// and a caption. Enter keeps the current value, "-" clears it, ":s" skips the
// photo, ":q" saves and quits.
import { execFile } from "node:child_process";
import { writeFileSync } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline/promises";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, "..");
const photosDir = path.join(root, "src", "components", "Photos", "photos");
const metaPath = path.join(root, "src", "components", "Photos", "photosMeta.json");

const IMAGE_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif"]);
const args = new Set(process.argv.slice(2));

if (args.has("--help") || args.has("-h")) {
  console.log(`
Label photos for the Photos page.

  npm run label-photos                label every photo
  npm run label-photos -- --missing   only photos without labels
  npm run label-photos -- --no-open   don't open photos in Preview

Input: Enter keeps the current value, "-" clears it,
       ":s" skips the photo, ":q" saves and quits.
`);
  process.exit(0);
}

const onlyMissing = args.has("--missing");
const noOpen = args.has("--no-open");

function openFile(filePath) {
  if (noOpen) return;
  const [command, commandArgs] =
    process.platform === "darwin"
      ? ["open", [filePath]]
      : process.platform === "win32"
      ? ["cmd", ["/c", "start", "", filePath]]
      : ["xdg-open", [filePath]];

  execFile(command, commandArgs, () => {
    // Opening is best-effort; keep labeling even if it fails.
  });
}

async function loadMeta() {
  try {
    const parsed = JSON.parse(await fs.readFile(metaPath, "utf8"));
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

async function saveMeta(meta) {
  const sorted = {};
  for (const key of Object.keys(meta).sort()) sorted[key] = meta[key];
  await fs.writeFile(metaPath, `${JSON.stringify(sorted, null, 2)}\n`);
}

function saveMetaSync(meta) {
  const sorted = {};
  for (const key of Object.keys(meta).sort()) sorted[key] = meta[key];
  writeFileSync(metaPath, `${JSON.stringify(sorted, null, 2)}\n`);
}

function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function preview(value) {
  if (!value) return "";
  const short = value.length > 70 ? `${value.slice(0, 70)}…` : value;
  return ` (${short})`;
}

const files = (await fs.readdir(photosDir))
  .filter((file) => IMAGE_EXTENSIONS.has(path.extname(file).toLowerCase()))
  .sort();

if (files.length === 0) {
  console.log(`No photos found in ${path.relative(root, photosDir)}.`);
  process.exit(0);
}

const meta = await loadMeta();
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

let finished = false;

const finish = (message) => {
  if (finished) return;
  finished = true;
  saveMetaSync(meta);
  console.log(message);
  process.exit(0);
};

process.on("SIGINT", () => finish("\nSaved. Bye!"));
rl.on("close", () => finish("\nInput closed — saved."));

async function askField(label, current) {
  const answer = (
    await rl.question(`${label}${preview(current)}: `)
  ).trim();

  if (answer === ":q") return { type: "quit" };
  if (answer === ":s") return { type: "skip" };
  if (answer === ":o") return { type: "open" };
  if (answer === "-") return { type: "value", value: "" };
  if (answer === "") return { type: "value", value: current };
  return { type: "value", value: answer };
}

console.log(
  `Found ${files.length} photo${files.length === 1 ? "" : "s"}. ` +
    `Enter keeps the current value · "-" clears · ":s" skip · ":q" quit.\n`
);

let changed = false;
let labeled = 0;
let quit = false;

outer: for (let index = 0; index < files.length; index += 1) {
  const file = files[index];
  const existing = meta[file] || {};
  let header = asText(existing.header);
  let caption = asText(existing.caption);

  if (onlyMissing && (header || caption)) continue;

  console.log(`[${index + 1}/${files.length}] ${file}`);
  const filePath = path.join(photosDir, file);
  openFile(filePath);

  let field = "header";
  while (field !== "done") {
    if (field === "header") {
      const result = await askField("Header", header);
      if (result.type === "quit") {
        quit = true;
        break outer;
      }
      if (result.type === "skip") continue outer;
      if (result.type === "open") {
        openFile(filePath);
        continue;
      }
      header = result.value;
      field = "caption";
    } else {
      const result = await askField("Caption", caption);
      if (result.type === "quit") {
        quit = true;
        break outer;
      }
      if (result.type === "skip") continue outer;
      if (result.type === "open") {
        openFile(filePath);
        continue;
      }
      caption = result.value;
      field = "done";
    }
  }

  const next = {};
  if (header) next.header = header;
  if (caption) next.caption = caption;

  if (JSON.stringify(existing) !== JSON.stringify(next)) {
    changed = true;
    labeled += 1;
    if (header || caption) {
      meta[file] = next;
    } else {
      delete meta[file];
    }
  }

  console.log(
    `  ${header || "(no header)"}${caption ? ` — ${caption}` : ""}\n`
  );
}

await saveMeta(meta);
finished = true;
rl.close();

if (quit) {
  console.log("Stopped early.");
}
console.log(
  changed
    ? `Saved ${labeled} label${labeled === 1 ? "" : "s"} to ${path.relative(root, metaPath)}.`
    : "Nothing changed."
);
