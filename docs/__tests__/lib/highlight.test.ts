import { describe, expect, it } from "vitest";
import { highlightSegments } from "@/lib/highlight";
import { buildSnippet, SNIPPET_MAX } from "../../scripts/build-search-index.mjs";
import index from "@/lib/search-index.json";

describe("highlightSegments (#918)", () => {
  it("marks every case-insensitive occurrence of each term", () => {
    expect(highlightSegments("Rate limits: the rate is per IP.", "rate")).toEqual([
      { text: "Rate", match: true },
      { text: " limits: the ", match: false },
      { text: "rate", match: true },
      { text: " is per IP.", match: false },
    ]);
  });

  it("ignores one-letter terms and escapes regex characters", () => {
    expect(highlightSegments("a (b) c", "a")).toEqual([{ text: "a (b) c", match: false }]);
    expect(highlightSegments("use ?fields=id", "?fields=").filter((s) => s.match)).toEqual([
      { text: "?fields=", match: true },
    ]);
  });

  it("prefers the longest overlapping term", () => {
    const marked = highlightSegments("rate-limit headers", "rate rate-limit").filter((s) => s.match);
    expect(marked.map((s) => s.text)).toEqual(["rate-limit"]);
  });
});

describe("build-time snippets (#918)", () => {
  it("keeps short text whole and cuts long text at a sentence or word boundary", () => {
    expect(buildSnippet("Short text.")).toBe("Short text.");
    const long = "First sentence here. " + "word ".repeat(60);
    expect(buildSnippet(long)).toBe("First sentence here.");
    const noSentence = "word ".repeat(80);
    const cut = buildSnippet(noSentence);
    expect(cut.endsWith("…")).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(SNIPPET_MAX + 1);
  });

  it("every entry in the committed index carries a non-empty snippet", () => {
    const docs = index as { href: string; snippet?: string }[];
    expect(docs.length).toBeGreaterThan(0);
    expect(docs.filter((d) => !d.snippet)).toEqual([]);
    expect(docs.every((d) => (d.snippet as string).length <= SNIPPET_MAX + 1)).toBe(true);
  });
});
