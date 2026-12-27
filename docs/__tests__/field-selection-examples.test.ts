import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * #911: unknown field names are rejected with 400, so every ?fields= example on
 * the field-selection page must name real fields of that endpoint's records.
 * Field lists come from the response structs in api/src/models/mod.rs.
 */
const root = join(__dirname, "../..");
const models = readFileSync(join(root, "api/src/models/mod.rs"), "utf8");
const page = readFileSync(join(root, "docs/app/docs/api/field-selection/page.mdx"), "utf8");

function structFields(name: string): string[] {
  const body = models.match(new RegExp(`pub struct ${name} \\{([\\s\\S]*?)\\n\\}`))?.[1];
  if (!body) throw new Error(`struct ${name} not found`);
  return [...body.matchAll(/^\s*pub (\w+):/gm)].map((m) => m[1]);
}

/** Which record type each documented path returns. */
const RECORD_FOR: [RegExp, string][] = [
  [/\/v1\/assets\/\d+\/holders/, "Holder"],
  [/\/v1\/assets\/\d+\/dividends/, "Distribution"],
  [/\/v1\/assets\/\d+\/compliance/, "ComplianceSummary"],
  [/\/v1\/assets(\?|\/\d+\?)/, "Asset"],
  [/\/v1\/events/, "Event"],
];

describe("field-selection page examples (#911)", () => {
  const examples = [...page.matchAll(/\$API_BASE_URL(\/v1\/[^"\s`]*?)[?&]fields=([\w,]+)/g)].map((m) => ({
    url: m[0],
    path: m[1],
    fields: m[2].split(","),
  }));

  it("finds the examples", () => {
    expect(examples.length).toBeGreaterThanOrEqual(6);
  });

  it("every example names only fields its endpoint returns (except the deliberate typo)", () => {
    const problems: string[] = [];
    for (const { url, fields } of examples) {
      const record = RECORD_FOR.find(([re]) => re.test(url))?.[1];
      if (!record) {
        problems.push(`no record type mapped for ${url}`);
        continue;
      }
      const known = structFields(record);
      const unknown = fields.filter((f) => !known.includes(f) && f !== "balanse" && f !== "nope");
      if (unknown.length) problems.push(`${url}: ${unknown.join(", ")} not in ${record}`);
    }
    expect(problems).toEqual([]);
  });

  it("the unknown-field example's available list matches the Holder fields", () => {
    const list = [...structFields("Holder")].sort().join(", ");
    expect(page).toContain(`unknown field \`balanse\`; available fields: ${list}`);
  });
});
