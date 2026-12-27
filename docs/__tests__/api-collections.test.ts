import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import yaml from "js-yaml";
import { buildAll, buildInsomnia, buildPostman, operations } from "../scripts/build-api-collections.mjs";

const pub = join(__dirname, "../public");
const specText = readFileSync(join(pub, "openapi-v1.yaml"), "utf8");
const spec = yaml.load(specText) as Record<string, unknown>;

describe("API collections (#920)", () => {
  it("the committed collections match the spec (run `npm run build:collections`)", () => {
    for (const [file, content] of Object.entries(buildAll(specText))) {
      expect(readFileSync(join(pub, file), "utf8"), file).toBe(content);
    }
  });

  it("the Postman collection has one request per operation, all under {{baseUrl}}", () => {
    const collection = buildPostman(spec);
    const requests = collection.item.flatMap((folder: { item: { request: { url: { raw: string } } }[] }) => folder.item);
    expect(requests).toHaveLength(operations(spec).length);
    expect(collection.info.schema).toMatch(/collection\/v2\.1\.0/);
    expect(collection.variable).toEqual([{ key: "baseUrl", value: "http://localhost:8080" }]);
    for (const r of requests) expect(r.request.url.raw.startsWith("{{baseUrl}}/")).toBe(true);
  });

  it("path parameters become Postman variables with runnable example values", () => {
    const requests = buildPostman(spec).item.flatMap((f: { item: unknown[] }) => f.item) as {
      request: { url: { raw: string; variable?: { key: string; value: string }[] } };
    }[];
    const holders = requests.find((r) => r.request.url.raw.includes("/v1/assets/:id/holders"));
    expect(holders?.request.url.variable).toEqual([expect.objectContaining({ key: "id", value: "1" })]);
  });

  it("the Insomnia export uses the base environment and fills in path parameters", () => {
    const exported = buildInsomnia(spec);
    expect(exported.__export_format).toBe(4);
    const env = exported.resources.find((r: { _type: string }) => r._type === "environment");
    expect(env.data.baseUrl).toBe("http://localhost:8080");
    const urls = exported.resources.filter((r: { _type: string }) => r._type === "request").map((r: { url: string }) => r.url);
    expect(urls).toHaveLength(operations(spec).length);
    expect(urls).toContain("{{ _.baseUrl }}/v1/assets/1/holders");
    expect(urls.every((u: string) => !u.includes("{"+"id}"))).toBe(true);
  });

  it("is deterministic", () => {
    expect(buildAll(specText)).toEqual(buildAll(specText));
  });
});
