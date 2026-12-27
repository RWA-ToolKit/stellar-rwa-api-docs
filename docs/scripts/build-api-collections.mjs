#!/usr/bin/env node
/**
 * Generate the Postman and Insomnia collections from the OpenAPI spec (#920).
 *
 *   node scripts/build-api-collections.mjs          # write both files
 *   node scripts/build-api-collections.mjs --check  # exit 1 if either is stale
 *
 * Input:  public/openapi-v1.yaml (the authoritative spec)
 * Output: public/stellar-rwa-api.postman_collection.json (Postman v2.1)
 *         public/stellar-rwa-api.insomnia.json (Insomnia export v4)
 *
 * The output is deterministic (ids come from operationIds, no timestamps), so
 * a test can fail when the committed files drift from the spec.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";

const POSTMAN_SCHEMA = "https://schema.getpostman.com/json/collection/v2.1.0/collection.json";
const COLLECTION_NAME = "Stellar RWA API";

/** Example values for path parameters, so requests run as soon as they are imported. */
const PATH_EXAMPLES = {
  id: "1",
  did: "1",
  // The all-zero account key: a valid G… address that holds nothing.
  address: "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF",
};

function resolveRef(spec, value) {
  if (!value || typeof value.$ref !== "string") return value;
  const path = value.$ref.replace(/^#\//, "").split("/");
  return path.reduce((node, key) => node?.[key], spec);
}

/** Every operation in spec order: { method, path, op, params }. */
export function operations(spec) {
  const result = [];
  for (const [path, item] of Object.entries(spec.paths ?? {})) {
    const shared = (item.parameters ?? []).map((p) => resolveRef(spec, p));
    for (const method of ["get", "post", "put", "patch", "delete"]) {
      const op = item[method];
      if (!op) continue;
      const own = (op.parameters ?? []).map((p) => resolveRef(spec, p));
      const params = [...shared.filter((s) => !own.some((o) => o.name === s.name && o.in === s.in)), ...own];
      result.push({ method: method.toUpperCase(), path, op, params });
    }
  }
  return result;
}

function exampleFor(param) {
  const schema = param.schema ?? {};
  const value = param.example ?? schema.example ?? schema.default ?? PATH_EXAMPLES[param.name] ?? "";
  return String(value);
}

function baseUrl(spec) {
  return spec.servers?.[0]?.url ?? "http://localhost:8080";
}

function title(op, method, path) {
  return op.summary ?? op.operationId ?? `${method} ${path}`;
}

function folderFor(path) {
  if (!path.startsWith("/v1/")) return "Service";
  return path.split("/")[2].replace(/^./, (c) => c.toUpperCase());
}

/** Postman Collection v2.1, grouped into folders by top-level resource. */
export function buildPostman(spec) {
  const folders = new Map();
  for (const { method, path, op, params } of operations(spec)) {
    const segments = path.split("/").filter(Boolean).map((s) => s.replace(/^\{(.+)\}$/, ":$1"));
    const query = params
      .filter((p) => p.in === "query")
      .map((p) => ({
        key: p.name,
        value: exampleFor(p),
        description: p.description ?? "",
        disabled: !p.required,
      }));
    const variable = params
      .filter((p) => p.in === "path")
      .map((p) => ({ key: p.name, value: exampleFor(p), description: p.description ?? "" }));
    const enabled = query.filter((q) => !q.disabled).map((q) => `${q.key}=${q.value}`);
    const raw = `{{baseUrl}}/${segments.join("/")}${enabled.length ? `?${enabled.join("&")}` : ""}`;
    const item = {
      name: title(op, method, path),
      request: {
        method,
        header: [{ key: "Accept", value: "application/json" }],
        url: { raw, host: ["{{baseUrl}}"], path: segments, ...(query.length && { query }), ...(variable.length && { variable }) },
        description: [op.description, `\`${method} ${path}\` (operationId \`${op.operationId}\`)`].filter(Boolean).join("\n\n"),
      },
    };
    const folder = folderFor(path);
    if (!folders.has(folder)) folders.set(folder, []);
    folders.get(folder).push(item);
  }
  return {
    info: {
      _postman_id: "stellar-rwa-api",
      name: COLLECTION_NAME,
      description: `${spec.info?.description ?? ""}\n\nGenerated from openapi-v1.yaml (spec version ${spec.info?.version}). Do not edit by hand: run \`node scripts/build-api-collections.mjs\`.`.trim(),
      schema: POSTMAN_SCHEMA,
    },
    item: [...folders].map(([name, item]) => ({ name, item })),
    variable: [{ key: "baseUrl", value: baseUrl(spec) }],
  };
}

/** Insomnia export format 4, with one request group per resource. */
export function buildInsomnia(spec) {
  const workspace = "wrk_stellar_rwa";
  const resources = [
    {
      _id: workspace,
      _type: "workspace",
      name: COLLECTION_NAME,
      description: `Generated from openapi-v1.yaml (spec version ${spec.info?.version}).`,
    },
    {
      _id: "env_stellar_rwa_base",
      _type: "environment",
      parentId: workspace,
      name: "Base Environment",
      data: { baseUrl: baseUrl(spec) },
    },
  ];
  const groups = new Set();
  for (const { method, path, op, params } of operations(spec)) {
    const folder = folderFor(path);
    const groupId = `fld_${folder.toLowerCase()}`;
    if (!groups.has(groupId)) {
      groups.add(groupId);
      resources.push({ _id: groupId, _type: "request_group", parentId: workspace, name: folder });
    }
    let url = `{{ _.baseUrl }}${path}`;
    for (const p of params.filter((p) => p.in === "path")) url = url.replace(`{${p.name}}`, exampleFor(p));
    resources.push({
      _id: `req_${op.operationId ?? `${method}_${path}`.replace(/\W+/g, "_")}`,
      _type: "request",
      parentId: groupId,
      name: title(op, method, path),
      description: op.description ?? "",
      method,
      url,
      headers: [{ name: "Accept", value: "application/json" }],
      parameters: params
        .filter((p) => p.in === "query")
        .map((p) => ({ name: p.name, value: exampleFor(p), description: p.description ?? "", disabled: !p.required })),
    });
  }
  return { _type: "export", __export_format: 4, __export_source: "stellar-rwa-docs:build-api-collections", resources };
}

const serialize = (value) => `${JSON.stringify(value, null, 2)}\n`;

export function buildAll(specText) {
  const spec = yaml.load(specText);
  return {
    "stellar-rwa-api.postman_collection.json": serialize(buildPostman(spec)),
    "stellar-rwa-api.insomnia.json": serialize(buildInsomnia(spec)),
  };
}

function main() {
  const publicDir = join(resolve(dirname(fileURLToPath(import.meta.url)), ".."), "public");
  const outputs = buildAll(readFileSync(join(publicDir, "openapi-v1.yaml"), "utf8"));
  const check = process.argv.includes("--check");
  let stale = false;
  for (const [file, content] of Object.entries(outputs)) {
    const path = join(publicDir, file);
    if (check) {
      let current = "";
      try {
        current = readFileSync(path, "utf8");
      } catch {}
      if (current !== content) {
        stale = true;
        process.stderr.write(`${file} is out of date; run node scripts/build-api-collections.mjs\n`);
      }
    } else {
      writeFileSync(path, content);
      process.stdout.write(`wrote public/${file}\n`);
    }
  }
  if (stale) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
