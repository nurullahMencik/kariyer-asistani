// Minimal static server for the `out/` export, mounted under the GitHub Pages base path.
// Used for local previews, the Playwright e2e tests, screenshots and Lighthouse.
//   node scripts/serve-out.mjs [dir]   (PORT defaults to 5308)
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { createGzip } from "node:zlib";

const BASE_PATH = "/kariyer-asistani";
const ROOT = resolve(process.argv[2] ?? "out");
const PORT = Number(process.env.PORT ?? 5308);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".webmanifest": "application/manifest+json",
};
const COMPRESSIBLE = new Set([".html", ".js", ".mjs", ".css", ".json", ".txt", ".svg", ".ttf", ".wasm", ".webmanifest"]);

async function resolveFile(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const candidate = join(ROOT, normalize(decoded));
  if (candidate !== ROOT && !candidate.startsWith(ROOT + sep)) return null;
  for (const file of [candidate, join(candidate, "index.html"), `${candidate}.html`]) {
    try {
      if ((await stat(file)).isFile()) return file;
    } catch {
      // try the next candidate
    }
  }
  return null;
}

// Like GitHub Pages: text assets are gzip-compressed when the client accepts it.
function send(request, response, status, file) {
  const immutable = file.includes(join("_next", "static"));
  const gzip = COMPRESSIBLE.has(extname(file)) && /\bgzip\b/.test(request.headers["accept-encoding"] ?? "");
  response.writeHead(status, {
    "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
    "Cache-Control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
    "X-Content-Type-Options": "nosniff",
    ...(gzip ? { "Content-Encoding": "gzip", Vary: "Accept-Encoding" } : {}),
  });
  const stream = createReadStream(file);
  if (gzip) stream.pipe(createGzip()).pipe(response);
  else stream.pipe(response);
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  if (url.pathname === "/" || url.pathname === BASE_PATH) {
    response.writeHead(302, { Location: `${BASE_PATH}/${url.search}` });
    response.end();
    return;
  }
  if (!url.pathname.startsWith(`${BASE_PATH}/`)) {
    response.writeHead(404).end("Not found");
    return;
  }
  const file = await resolveFile(url.pathname.slice(BASE_PATH.length));
  if (file) return send(request, response, 200, file);
  const notFound = await resolveFile("/404.html");
  if (notFound) return send(request, response, 404, notFound);
  response.writeHead(404).end("Not found");
});

server.listen(PORT, () => {
  console.log(`Serving ${ROOT} at http://localhost:${PORT}${BASE_PATH}/`);
});
