#!/usr/bin/env node
/**
 * Freeze the OpenAPI spec for a release (#924).
 *
 * Copies the live specs in docs/public into docs/public/openapi/v<version>/
 * and records the release in docs/public/openapi/index.json, so integrators
 * pinned to an older release can fetch the spec that matches it:
 *
 *   /openapi/v0.2.0/openapi-v1.yaml
 *   /openapi/v0.2.0/openapi.json
 *   /openapi/index.json            (every snapshot, newest first)
 *
 * The version defaults to `version` in api/Cargo.toml. A snapshot is never
 * overwritten: a released spec must not change after the fact.
 *
 *   node scripts/snapshot-openapi.mjs [--version 0.2.0] [--date 2026-12-20]
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

export const SPEC_FILES = ["openapi-v1.yaml", "openapi.json"];
const VERSION_PATTERN = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/;

/** The crate version from api/Cargo.toml's [package] table. */
export function readCrateVersion(cargoToml) {
  const pkg = cargoToml.split(/^\[/m).find((section) => section.startsWith("package]"));
  const match = pkg?.match(/^version\s*=\s*"([^"]+)"/m);
  if (!match) throw new Error("no [package] version in api/Cargo.toml");
  return match[1];
}

export function readManifest(path) {
  if (!existsSync(path)) return [];
  return JSON.parse(readFileSync(path, "utf8"));
}

/**
 * Write the snapshot for `version` under `publicDir`. Returns the manifest
 * entry. Throws if that version already has a snapshot.
 */
export function snapshotOpenApi({ publicDir, version, date }) {
  const clean = version.replace(/^v/, "");
  if (!VERSION_PATTERN.test(clean)) throw new Error(`not a semantic version: ${version}`);
  const target = join(publicDir, "openapi", `v${clean}`);
  if (existsSync(target)) {
    throw new Error(`openapi/v${clean} already exists; a released spec is never overwritten`);
  }
  for (const file of SPEC_FILES) {
    if (!existsSync(join(publicDir, file))) throw new Error(`missing ${file} in ${publicDir}`);
  }
  mkdirSync(target, { recursive: true });
  for (const file of SPEC_FILES) copyFileSync(join(publicDir, file), join(target, file));

  const entry = {
    version: clean,
    date,
    files: SPEC_FILES.map((file) => `/openapi/v${clean}/${file}`),
  };
  const manifestPath = join(publicDir, "openapi", "index.json");
  const manifest = readManifest(manifestPath).filter((e) => e.version !== clean);
  manifest.unshift(entry);
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  return entry;
}

function main() {
  const { values } = parseArgs({
    options: { version: { type: "string" }, date: { type: "string" } },
  });
  const docsDir = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const version = values.version ?? readCrateVersion(readFileSync(join(docsDir, "..", "api", "Cargo.toml"), "utf8"));
  const date = values.date ?? new Date().toISOString().slice(0, 10);
  const entry = snapshotOpenApi({ publicDir: join(docsDir, "public"), version, date });
  process.stdout.write(`Snapshot written: ${entry.files.join(", ")}\n`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main();
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  }
}
