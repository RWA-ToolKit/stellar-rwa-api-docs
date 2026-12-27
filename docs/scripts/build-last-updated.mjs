#!/usr/bin/env node
/**
 * Build-time "last updated" lookup for documentation pages.
 *
 * For every `docs/app/docs/**\/page.mdx`, reads the committer date of the most
 * recent commit touching that file (`git log -1 --format=%cI -- <file>`) and
 * writes a route -> ISO timestamp map to `docs/lib/last-updated.json`. The docs
 * layout renders it via <LastUpdated />, so every page gets a staleness signal
 * without a hand-maintained date.
 *
 * Regeneration contract:
 * - Runs automatically before `dev`, `build`, `test` and `test:coverage` via
 *   npm lifecycle hooks in package.json.
 * - The output is generated and git-ignored: it would always lag one commit
 *   behind if committed.
 * - If git history is unavailable (e.g. the Docker build context has no .git),
 *   pages get no entry and no line is rendered.
 *
 * Usage:
 *   node scripts/build-last-updated.mjs
 */

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DOCS_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_DIR = path.join(DOCS_ROOT, "app");
const APP_DOCS_DIR = path.join(APP_DIR, "docs");
const OUTPUT_FILE = path.join(DOCS_ROOT, "lib", "last-updated.json");

function findPages(dir) {
  const pages = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      pages.push(...findPages(full));
    } else if (entry.isFile() && entry.name === "page.mdx") {
      pages.push(full);
    }
  }
  return pages.sort();
}

/** Maps `app/docs/api/rate-limits/page.mdx` to the route `/docs/api/rate-limits`. */
function routeFor(file) {
  const rel = path.relative(APP_DIR, path.dirname(file)).split(path.sep).join("/");
  return `/${rel}`;
}

/** Returns the ISO committer date of the last commit touching `file`, or null. */
function lastCommitDate(file) {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", file], {
      cwd: DOCS_ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

function main() {
  const pages = findPages(APP_DOCS_DIR);
  const timestamps = {};

  for (const file of pages) {
    const date = lastCommitDate(file);
    if (date) timestamps[routeFor(file)] = date;
  }

  mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  writeFileSync(OUTPUT_FILE, `${JSON.stringify(timestamps, null, 2)}\n`, "utf8");
  console.log(
    `Wrote last-updated timestamps for ${Object.keys(timestamps).length} of ${pages.length} doc pages.`,
  );
}

main();
