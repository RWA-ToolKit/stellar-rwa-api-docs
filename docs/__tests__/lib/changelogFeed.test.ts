import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildChangelogFeed, markdownToHtml, parseChangelog } from "@/lib/changelogFeed";
import { GET } from "@/app/changelog.xml/route";

const SITE = "https://docs.example";
const page = readFileSync(join(__dirname, "../../app/docs/changelog/page.mdx"), "utf8");

describe("changelog Atom feed (#922)", () => {
  it("turns each version section of the real changelog page into an entry", () => {
    const entries = parseChangelog(page);
    expect(entries.map((e) => e.version)).toEqual(["Unreleased", "0.1.0"]);
    expect(entries[1].date).toBe("2026-07-09");
    expect(entries[0].markdown).toMatch(/### Added/);
    // Stops before the "Entry format" guidance, whose example also has an Unreleased heading.
    expect(entries.some((e) => e.markdown.includes("Entry format"))).toBe(false);
  });

  it("produces a well-formed Atom document with self and alternate links", () => {
    const xml = buildChangelogFeed(page, SITE);
    const doc = new DOMParser().parseFromString(xml, "application/xml");
    expect(doc.getElementsByTagName("parsererror")).toHaveLength(0);
    const feed = doc.documentElement;
    expect(feed.namespaceURI).toBe("http://www.w3.org/2005/Atom");
    expect(feed.querySelector('link[rel="self"]')?.getAttribute("href")).toBe(`${SITE}/changelog.xml`);
    expect(feed.querySelectorAll("entry")).toHaveLength(2);
    const release = feed.querySelectorAll("entry")[1];
    expect(release.querySelector("title")?.textContent).toBe("0.1.0 (2026-07-09)");
    expect(release.querySelector("published")?.textContent).toBe("2026-07-09T00:00:00Z");
    expect(release.querySelector("id")?.textContent).toBe(`${SITE}/docs/changelog#0-1-0`);
  });

  it("dates the Unreleased entry by lastReviewed, so each revision gets a new id", () => {
    const edited = page.replace(/lastReviewed: "[\d-]+"/, 'lastReviewed: "2027-01-02"');
    const xml = buildChangelogFeed(edited, SITE);
    expect(xml).toContain("<id>https://docs.example/docs/changelog#unreleased-2027-01-02</id>");
    expect(xml).toContain("<updated>2027-01-02T00:00:00Z</updated>");
  });

  it("renders lists, code, bold and site-relative links as escaped HTML", () => {
    const html = markdownToHtml(
      "### Added\n\n- `GET /x` with **care** and\n  a [link](/docs/a) <b>\n- second",
      SITE,
    );
    expect(html).toBe(
      '<h3>Added</h3>\n<ul><li><code>GET /x</code> with <strong>care</strong> and a <a href="https://docs.example/docs/a">link</a> &lt;b&gt;</li><li>second</li></ul>',
    );
  });

  it("the route serves the feed as application/atom+xml", async () => {
    const res = GET();
    expect(res.headers.get("content-type")).toBe("application/atom+xml; charset=utf-8");
    expect(await res.text()).toMatch(/^<\?xml version="1.0" encoding="utf-8"\?>\n<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
  });
});
