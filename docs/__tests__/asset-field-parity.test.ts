import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * #913 / #911: the asset field names used across the API pages must agree, so
 * integrators can build ?fields= and filter query strings from any page. The
 * source of truth is the `Asset` struct in api/src/models/mod.rs.
 */
const root = join(__dirname, "../..");
const read = (p: string) => readFileSync(join(root, p), "utf8");

function assetStructFields(): string[] {
  const src = read("api/src/models/mod.rs");
  const body = src.match(/pub struct Asset \{([\s\S]*?)\n\}/)?.[1] ?? "";
  return [...body.matchAll(/^\s*pub (\w+):/gm)].map((m) => m[1]);
}

const fields = assetStructFields();
const assetsPage = read("docs/app/docs/api/assets/page.mdx");
const queryPage = read("docs/app/docs/api/assets-query/page.mdx");

describe("asset field-name parity (#913)", () => {
  it("reads the Asset struct", () => {
    expect(fields).toContain("asset_type");
    expect(fields).toContain("active");
    expect(fields.length).toBeGreaterThan(15);
  });

  it("the Assets schema table documents every serialized field and nothing else", () => {
    const schema = assetsPage.split("## Get an asset")[0];
    const rows = [...schema.matchAll(/^\| `(\w+)` \|/gm)].map((m) => m[1]);
    // The first two rows are the ?asset_type / ?active query parameters.
    const schemaRows = rows.slice(2);
    expect([...schemaRows].sort()).toEqual([...fields].sort());
  });

  it("the Assets list example uses exactly the struct's field names", () => {
    const example = assetsPage.match(/```json\n(\[[\s\S]*?\])\n```/)?.[1] ?? "[]";
    const item = JSON.parse(example)[0];
    expect(Object.keys(item).sort()).toEqual([...fields].sort());
  });

  it("every field in the Assets Query examples is a real asset field", () => {
    const blocks = [...queryPage.matchAll(/```json\n(\[[\s\S]*?\])\n```/g)].map((m) => JSON.parse(m[1]));
    const used = blocks.flatMap((items) => items.flatMap((i: object) => Object.keys(i)));
    expect(used.length).toBeGreaterThan(0);
    expect(used.filter((k) => !fields.includes(k))).toEqual([]);
    const selected = [...queryPage.matchAll(/fields=([\w,]+)/g)].flatMap((m) => m[1].split(","));
    expect(selected.filter((k) => !fields.includes(k))).toEqual([]);
  });

  it("the available-fields lists on the errors and field-selection pages match the struct", () => {
    const sorted = [...fields].sort().join(", ");
    expect(read("docs/app/docs/api/errors/page.mdx")).toContain(`available fields: ${sorted}`);
    expect(read("docs/app/docs/api/field-selection/page.mdx")).toContain(sorted);
  });
});
