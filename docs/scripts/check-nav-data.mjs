#!/usr/bin/env node
/**
 * Cross-checks `components/nav-data.json` against the pages under `app/docs`,
 * in both directions:
 *
 * - dead links: every nav `href` must resolve to an existing
 *   `app/docs/<path>/page.mdx`, or the sidebar link is broken;
 * - orphans: every English `page.mdx` must be listed in nav-data.json, or the
 *   page is reachable only by direct URL (no sidebar entry, no prev/next).
 *
 * The `es/` pilot locale is excluded from the orphan check, matching
 * `__tests__/navigation.test.ts`.
 *
 * Usage: node scripts/check-nav-data.mjs
 * Exits 1 if any violation is found.
 */

import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DOCS_ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_DOCS_DIR = path.join(DOCS_ROOT, "app", "docs");
const NAV_DATA_PATH = path.join(DOCS_ROOT, "components", "nav-data.json");
const LOCALE_DIRS = ["es"];

/** Returns the `/docs/...` route for every English page.mdx under `dir`. */
function findRoutes(dir, base = dir) {
  const routes = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (dir === base && LOCALE_DIRS.includes(entry.name)) continue;
      routes.push(...findRoutes(full, base));
    } else if (entry.name === "page.mdx") {
      const rel = path.relative(base, dir).split(path.sep).filter(Boolean).join("/");
      routes.push(rel ? `/docs/${rel}` : "/docs");
    }
  }
  return routes.sort();
}

/** Strips any `#fragment` / `?query` and trailing slashes from an href. */
function normalizeHref(href) {
  return href.split(/[?#]/)[0].replace(/\/+$/, "");
}

const violations = [];
function report(file, message) {
  violations.push(`${file}: ${message}`);
}

const navData = JSON.parse(readFileSync(NAV_DATA_PATH, "utf8"));
const navRelPath = path.relative(DOCS_ROOT, NAV_DATA_PATH);
const navHrefs = new Set();

for (const section of navData) {
  for (const item of section.items) {
    const href = normalizeHref(item.href);
    navHrefs.add(href);
    if (href !== "/docs" && !href.startsWith("/docs/")) {
      report(navRelPath, `"${item.title}" href "${item.href}" is not a /docs path`);
      continue;
    }
    const pageFile = path.join(APP_DOCS_DIR, ...href.split("/").slice(2), "page.mdx");
    if (!existsSync(pageFile)) {
      report(navRelPath, `"${item.title}" href "${item.href}" has no page.mdx (expected ${path.relative(DOCS_ROOT, pageFile)})`);
    }
  }
}

const routes = findRoutes(APP_DOCS_DIR);
for (const route of routes) {
  if (!navHrefs.has(route)) {
    report(path.relative(DOCS_ROOT, path.join(APP_DOCS_DIR, route.replace(/^\/docs\/?/, ""), "page.mdx")), `orphaned: ${route} is not listed in ${navRelPath}`);
  }
}

console.log(`Checked ${navHrefs.size} nav entries against ${routes.length} English pages.`);
if (violations.length > 0) {
  console.log(violations.join("\n"));
  console.log(`\n${violations.length} violation(s)`);
  process.exit(1);
}
console.log("nav-data.json OK.");
