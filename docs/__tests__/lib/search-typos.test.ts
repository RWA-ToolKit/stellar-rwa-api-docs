import { describe, expect, it } from "vitest";
import { corrections, editDistance, maxTypoDistance, search } from "@/lib/search";

describe("typo-tolerant search (#926)", () => {
  it("measures edits, counting an adjacent swap as one", () => {
    expect(editDistance("complaince", "compliance", 2)).toBe(1);
    expect(editDistance("allowlst", "allowlist", 2)).toBe(1);
    expect(editDistance("asset", "assets", 1)).toBe(1);
    expect(editDistance("holder", "issuer", 1)).toBe(2); // gave up past max
  });

  it("only corrects terms long enough to correct safely", () => {
    expect(maxTypoDistance("api")).toBe(0);
    expect(maxTypoDistance("ledger")).toBe(1);
    expect(maxTypoDistance("compliance")).toBe(2);
  });

  it("finds compliance pages for the misspelling 'complaince'", () => {
    expect(corrections("complaince")).toContain("compliance");
    const misspelt = search("complaince");
    expect(misspelt.length).toBeGreaterThan(0);
    const exact = search("compliance").map((r) => r.href);
    expect(exact).toContain(misspelt[0].href);
  });

  it("corrects one word of a multi-word query", () => {
    expect(search("distrbution claims").length).toBeGreaterThan(0);
  });

  it("leaves exact matches alone and still finds nothing for gibberish", () => {
    expect(corrections("compliance")).toEqual([]);
    expect(search("zzqxjv-no-such-term-qqzzx")).toEqual([]);
    expect(search("qzx")).toEqual([]);
  });
});
