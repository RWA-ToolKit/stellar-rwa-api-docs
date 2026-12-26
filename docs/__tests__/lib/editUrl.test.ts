import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FLAT_NAV } from "@/components/nav";
import { DOCS_REPO, editUrlForPath, sourcePathForRoute } from "@/lib/editUrl";

const repoRoot = join(__dirname, "../../..");

describe("Edit this page on GitHub (#919)", () => {
  it("points at this repository's main branch and the page's MDX source", () => {
    expect(editUrlForPath("/docs/getting-started")).toBe(
      "https://github.com/RWA-ToolKit/stellar-rwa-api-docs/edit/main/docs/app/docs/getting-started/page.mdx",
    );
    expect(DOCS_REPO).not.toMatch(/your-org/);
  });

  it("uses page.tsx for the routes written as React pages", () => {
    expect(sourcePathForRoute("/docs/api")).toBe("docs/app/docs/api/page.tsx");
  });

  it("ignores trailing slashes, query strings and fragments", () => {
    const expected = "docs/app/docs/api/health/page.mdx";
    expect(sourcePathForRoute("/docs/api/health/")).toBe(expected);
    expect(sourcePathForRoute("/docs/api/health?x=1")).toBe(expected);
    expect(sourcePathForRoute("/docs/api/health#response")).toBe(expected);
  });

  it("every page in the navigation links to a source file that exists", () => {
    const missing = FLAT_NAV.map((item) => sourcePathForRoute(item.href)).filter(
      (path) => !existsSync(join(repoRoot, path)),
    );
    expect(missing).toEqual([]);
  });
});
