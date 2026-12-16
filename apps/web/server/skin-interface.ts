import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { CONTENT_TYPES } from "./missing-asset.js";
import type { Middleware } from "./preview-middleware.js";

/**
 * The friend's visual interface (apps/zeyluna-skin) in front, the real
 * Zeyluna/Rakazo features behind it. Only the main chat addresses are
 * served by the skin; account pages, callbacks, admin, mail, calendar,
 * board, collections, artifacts and every other existing route keep the
 * established web interface, so nothing is removed.
 */
const RESERVED_APP_SEGMENTS = new Set([
  "artifacts",
  "board",
  "c",
  "calendar",
  "collections",
  "mail",
  "x",
]);

export function isSkinInterfacePath(pathname: string): boolean {
  if (pathname === "/" || pathname === "/app" || pathname === "/app/") return true;
  const group = /^\/app\/g\/[^/]+\/?$/.test(pathname);
  if (group) return true;
  const bot = pathname.match(/^\/app\/([^/]+)\/?$/);
  return bot != null && !RESERVED_APP_SEGMENTS.has(bot[1]!);
}

export function skinDistDir(root: string, env: NodeJS.ProcessEnv = process.env): string {
  return env.ZEYLUNA_SKIN_DIST
    ? path.resolve(env.ZEYLUNA_SKIN_DIST)
    : path.join(root, "..", "zeyluna-skin", "dist");
}

export function hasSkinInterface(root: string, env: NodeJS.ProcessEnv = process.env): boolean {
  return existsSync(path.join(skinDistDir(root, env), "index.html"));
}

function skinIndexHtml(dist: string): string {
  const html = readFileSync(path.join(dist, "index.html"), "utf8");
  return (
    html
      .replaceAll("./assets/", "/skin-assets/")
      // A data attribute, not an inline script: the preview CSP blocks
      // inline scripts, and the skin reads this to enforce sign-in.
      .replace("<html", '<html data-zeyluna-real-installation="true"')
  );
}

/** Serves the skin shell and its assets; everything else falls through. */
export function skinInterfaceMiddleware(
  root: string,
  env: NodeJS.ProcessEnv = process.env,
): Middleware {
  const dist = skinDistDir(root, env);
  let index: string | null = null;
  return (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const pathname = req.url?.split("?", 1)[0] ?? "/";
    if (pathname.startsWith("/skin-assets/")) {
      const name = path.basename(decodeURIComponent(pathname.slice("/skin-assets/".length)));
      const file = path.join(dist, "assets", name);
      const stats = statSync(file, { throwIfNoEntry: false });
      if (!stats?.isFile()) return next();
      res.writeHead(200, {
        "content-length": stats.size,
        "content-type": CONTENT_TYPES[path.extname(file)] ?? "application/octet-stream",
        "cache-control": "public, max-age=31536000, immutable",
      });
      if (req.method === "HEAD") res.end();
      else res.end(readFileSync(file));
      return;
    }
    if (!isSkinInterfacePath(pathname)) return next();
    const accept = req.headers.accept;
    if (accept && !accept.includes("text/html") && !accept.includes("*/*")) return next();
    if (!existsSync(path.join(dist, "index.html"))) return next();
    index ??= skinIndexHtml(dist);
    res.writeHead(200, {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : index);
  };
}
