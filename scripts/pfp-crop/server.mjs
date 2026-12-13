#!/usr/bin/env node
// Local-only crop picker for the homepage portrait.
//
//   npm run crop-pfp
//   npm run crop-pfp -- --source src/imgs/other.png
//
// Serves a small page on 127.0.0.1 where you drag / zoom the photo inside the
// square. Saving bakes the selected square into src/imgs/pfp_home.png, which
// the homepage imports. This folder is never part of the site bundle.
import { execFile } from "node:child_process";
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const toolDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(toolDir, "../..");
const configPath = path.join(toolDir, "config.json");
const statePath = path.join(toolDir, "state.json");

const args = process.argv.slice(2);
const argValue = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1];
};

const config = JSON.parse(await fs.readFile(configPath, "utf8"));
const sourceArg = argValue("--source") || config.source;
const sourceRel = sourceArg.includes("/")
  ? sourceArg
  : path.join("src", "imgs", sourceArg);
const sourcePath = path.resolve(root, sourceRel);
const outputPath = path.resolve(root, config.output);

const metadata = await sharp(sourcePath).metadata();
const image = { width: metadata.width, height: metadata.height };
const maxSide = Math.min(image.width, image.height);

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const finite = (value, fallback) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
};

function normalizeCrop(value = {}) {
  const size = Math.round(
    clamp(finite(value.size, maxSide), Math.ceil(maxSide / 2), maxSide)
  );
  return {
    size,
    left: Math.round(
      clamp(finite(value.left, (image.width - size) / 2), 0, image.width - size)
    ),
    top: Math.round(
      clamp(
        finite(value.top, (image.height - size) / 2),
        0,
        image.height - size
      )
    ),
  };
}

async function readCrop() {
  try {
    const saved = JSON.parse(await fs.readFile(statePath, "utf8"));
    if (saved.source !== path.basename(sourcePath)) return normalizeCrop();
    return normalizeCrop(saved);
  } catch {
    return normalizeCrop();
  }
}

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

function sendJson(response, status, value) {
  const body = JSON.stringify(value);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
  });
  response.end(body);
}

async function sendFile(response, filePath) {
  const body = await fs.readFile(filePath);
  response.writeHead(200, {
    "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
    "Content-Length": body.length,
    "Cache-Control": "no-store",
  });
  response.end(body);
}

async function readJson(request) {
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 1_000_000) throw new Error("Request body too large.");
  }
  return JSON.parse(raw);
}

const server = http.createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://127.0.0.1");
    const { pathname } = url;

    if (request.method === "GET" && pathname === "/") {
      return await sendFile(response, path.join(toolDir, "index.html"));
    }
    if (request.method === "GET" && pathname === "/style.css") {
      return await sendFile(response, path.join(toolDir, "style.css"));
    }
    if (request.method === "GET" && pathname === "/app.js") {
      return await sendFile(response, path.join(toolDir, "app.js"));
    }
    if (request.method === "GET" && pathname === "/image") {
      return await sendFile(response, sourcePath);
    }
    if (request.method === "GET" && pathname === "/state") {
      return sendJson(response, 200, {
        image,
        crop: await readCrop(),
        source: path.relative(root, sourcePath),
        output: path.relative(root, outputPath),
      });
    }
    if (request.method === "POST" && pathname === "/save") {
      const crop = normalizeCrop(await readJson(request));
      const tempPath = `${outputPath}.tmp.png`;

      await fs.mkdir(path.dirname(outputPath), { recursive: true });
      await sharp(sourcePath)
        .extract({
          left: crop.left,
          top: crop.top,
          width: crop.size,
          height: crop.size,
        })
        .png()
        .toFile(tempPath);
      await fs.rename(tempPath, outputPath);
      await fs.writeFile(
        statePath,
        `${JSON.stringify(
          { source: path.basename(sourcePath), ...crop },
          null,
          2
        )}\n`
      );

      return sendJson(response, 200, {
        ok: true,
        output: path.relative(root, outputPath),
        ...crop,
      });
    }

    sendJson(response, 404, { error: "Not found." });
  } catch (error) {
    console.error(error);
    if (!response.headersSent) {
      sendJson(response, 500, { error: error.message || "Internal error." });
    } else {
      response.end();
    }
  }
});

async function listen(port) {
  return new Promise((resolve, reject) => {
    const onError = (error) => {
      server.off("listening", onListening);
      reject(error);
    };
    const onListening = () => {
      server.off("error", onError);
      resolve();
    };
    server.once("error", onError);
    server.once("listening", onListening);
    server.listen(port, "127.0.0.1");
  });
}

const basePort = Number(argValue("--port")) || 4176;
let port = basePort;

for (let attempt = 0; attempt < 10; attempt += 1) {
  try {
    await listen(basePort + attempt);
    port = basePort + attempt;
    break;
  } catch (error) {
    if (error.code !== "EADDRINUSE") throw error;
  }
}

const url = `http://127.0.0.1:${port}/`;
console.log(`Profile crop tool: ${url}`);
console.log(`Source: ${path.relative(root, sourcePath)}`);
console.log(`Output: ${path.relative(root, outputPath)}`);

if (!args.includes("--no-open")) {
  const [command, commandArgs] =
    process.platform === "darwin"
      ? ["open", [url]]
      : process.platform === "win32"
      ? ["cmd", ["/c", "start", "", url]]
      : ["xdg-open", [url]];

  execFile(command, commandArgs, () => {
    // Opening the browser is best-effort.
  });
}

process.on("SIGINT", () => {
  server.close();
  process.exit(0);
});
