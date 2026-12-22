import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { readCrateVersion, readManifest, snapshotOpenApi } from "../scripts/snapshot-openapi.mjs";

const dirs: string[] = [];
function publicDir() {
  const dir = mkdtempSync(join(tmpdir(), "openapi-snapshot-"));
  dirs.push(dir);
  writeFileSync(join(dir, "openapi-v1.yaml"), "openapi: 3.0.3\n");
  writeFileSync(join(dir, "openapi.json"), '{"openapi":"3.0.0"}\n');
  return dir;
}
afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("snapshotOpenApi (#924)", () => {
  it("reads the crate version from the [package] table only", () => {
    const toml = '[package]\nname = "x"\nversion = "0.3.1"\n\n[dependencies]\nserde = { version = "1" }\n';
    expect(readCrateVersion(toml)).toBe("0.3.1");
    expect(readCrateVersion(readFileSync(join(__dirname, "../../api/Cargo.toml"), "utf8"))).toMatch(/^\d+\.\d+\.\d+/);
  });

  it("copies both specs and lists the snapshot newest first", () => {
    const dir = publicDir();
    snapshotOpenApi({ publicDir: dir, version: "0.1.0", date: "2026-10-01" });
    writeFileSync(join(dir, "openapi-v1.yaml"), "openapi: 3.0.3\n# changed\n");
    const entry = snapshotOpenApi({ publicDir: dir, version: "v0.2.0", date: "2026-12-20" });

    expect(entry.files).toEqual(["/openapi/v0.2.0/openapi-v1.yaml", "/openapi/v0.2.0/openapi.json"]);
    expect(readFileSync(join(dir, "openapi/v0.1.0/openapi-v1.yaml"), "utf8")).toBe("openapi: 3.0.3\n");
    expect(readFileSync(join(dir, "openapi/v0.2.0/openapi-v1.yaml"), "utf8")).toContain("# changed");
    expect(readManifest(join(dir, "openapi/index.json")).map((e: { version: string }) => e.version)).toEqual(["0.2.0", "0.1.0"]);
  });

  it("never overwrites a released snapshot", () => {
    const dir = publicDir();
    snapshotOpenApi({ publicDir: dir, version: "0.1.0", date: "2026-10-01" });
    expect(() => snapshotOpenApi({ publicDir: dir, version: "0.1.0", date: "2026-10-02" })).toThrow(/never overwritten/);
  });

  it("rejects a version that is not semver", () => {
    expect(() => snapshotOpenApi({ publicDir: publicDir(), version: "latest", date: "2026-12-20" })).toThrow(/semantic version/);
  });
});

describe("committed snapshots", () => {
  it("every manifest entry points at files that exist", () => {
    const pub = join(__dirname, "../public");
    const manifest = readManifest(join(pub, "openapi/index.json"));
    expect(Array.isArray(manifest)).toBe(true);
    for (const entry of manifest) {
      for (const file of entry.files) expect(existsSync(join(pub, file)), file).toBe(true);
    }
  });
});
