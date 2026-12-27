/**
 * Atom feed for the API changelog (#922), served at /changelog.xml.
 *
 * The source is the changelog page itself (app/docs/changelog/page.mdx): each
 * `## Unreleased` or `## <version> — <YYYY-MM-DD>` section becomes one entry,
 * so the feed can never disagree with the page. Parsing stops at the first
 * `##` heading that is neither, which is where the page's "Entry format"
 * guidance begins.
 */

export interface ChangelogEntry {
  /** "Unreleased" or a version such as "0.1.0". */
  version: string;
  /** Release date (YYYY-MM-DD), or null for Unreleased. */
  date: string | null;
  /** The section's Markdown, without its heading. */
  markdown: string;
}

const SECTION = /^## (Unreleased|v?\d+\.\d+\.\d+(?:-[\w.]+)?)(?:\s+[—–-]\s+(\d{4}-\d{2}-\d{2}))?\s*$/;

export function parseChangelog(source: string): ChangelogEntry[] {
  const entries: ChangelogEntry[] = [];
  let current: ChangelogEntry | null = null;
  let body: string[] = [];
  for (const line of source.split(/\r?\n/)) {
    if (line.startsWith("## ")) {
      if (current) entries.push({ ...current, markdown: body.join("\n").trim() });
      const match = line.match(SECTION);
      if (!match) return entries;
      current = { version: match[1].replace(/^v/, ""), date: match[2] ?? null, markdown: "" };
      body = [];
    } else if (current) {
      body.push(line);
    }
  }
  if (current) entries.push({ ...current, markdown: body.join("\n").trim() });
  return entries;
}

/** The page's `lastReviewed` date, used as the Unreleased entry's update time. */
export function lastReviewed(source: string): string | null {
  return source.match(/lastReviewed:\s*"(\d{4}-\d{2}-\d{2})"/)?.[1] ?? null;
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Inline Markdown (code, bold, links) to HTML, on already-escaped text. */
function inline(text: string, siteUrl: string): string {
  return escapeXml(text)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, href) => {
      const url = href.startsWith("/") ? `${siteUrl}${href}` : href;
      return `<a href="${url}">${label}</a>`;
    });
}

/**
 * The small Markdown subset the changelog uses (### headings, "- " lists with
 * wrapped continuation lines, paragraphs) as HTML for the entry content.
 */
export function markdownToHtml(markdown: string, siteUrl: string): string {
  const html: string[] = [];
  let list: string[] | null = null;
  let paragraph: string[] = [];
  const flushParagraph = () => {
    if (paragraph.length) html.push(`<p>${inline(paragraph.join(" "), siteUrl)}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (list) html.push(`<ul>${list.map((item) => `<li>${inline(item, siteUrl)}</li>`).join("")}</ul>`);
    list = null;
  };
  for (const raw of markdown.split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      flushParagraph();
      flushList();
    } else if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      html.push(`<h3>${inline(line.slice(4), siteUrl)}</h3>`);
    } else if (line.startsWith("- ")) {
      flushParagraph();
      list ??= [];
      list.push(line.slice(2));
    } else if (list && /^\s+/.test(raw)) {
      list[list.length - 1] += ` ${line.trim()}`;
    } else {
      flushList();
      paragraph.push(line.trim());
    }
  }
  flushParagraph();
  flushList();
  return html.join("\n");
}

function slug(version: string): string {
  return version.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function isoDate(date: string): string {
  return `${date}T00:00:00Z`;
}

/** Build the Atom document. `fallbackDate` dates entries that have no release date. */
export function buildChangelogFeed(source: string, siteUrl: string): string {
  const pageUrl = `${siteUrl}/docs/changelog`;
  const fallback = lastReviewed(source) ?? "1970-01-01";
  const entries = parseChangelog(source);
  const updated = entries
    .map((e) => e.date ?? fallback)
    .concat(fallback)
    .sort()
    .at(-1) as string;

  const items = entries.map((entry) => {
    const title = entry.date ? `${entry.version} (${entry.date})` : "Unreleased changes";
    const when = isoDate(entry.date ?? fallback);
    // The Unreleased entry changes over time; its id includes the date so
    // readers see each revision as new.
    const id = entry.date ? `${pageUrl}#${slug(entry.version)}` : `${pageUrl}#unreleased-${entry.date ?? fallback}`;
    return [
      "  <entry>",
      `    <title>${escapeXml(title)}</title>`,
      `    <id>${escapeXml(id)}</id>`,
      `    <link rel="alternate" type="text/html" href="${escapeXml(`${pageUrl}#${slug(entry.version)}`)}"/>`,
      `    <updated>${when}</updated>`,
      ...(entry.date ? [`    <published>${when}</published>`] : []),
      `    <content type="html">${escapeXml(markdownToHtml(entry.markdown, siteUrl))}</content>`,
      "  </entry>",
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<feed xmlns="http://www.w3.org/2005/Atom">',
    "  <title>Stellar RWA API changelog</title>",
    "  <subtitle>Changes to the documented public surface of the Stellar RWA API, by version.</subtitle>",
    `  <id>${escapeXml(pageUrl)}</id>`,
    `  <link rel="self" type="application/atom+xml" href="${escapeXml(`${siteUrl}/changelog.xml`)}"/>`,
    `  <link rel="alternate" type="text/html" href="${escapeXml(pageUrl)}"/>`,
    `  <updated>${isoDate(updated)}</updated>`,
    "  <author><name>Stellar RWA Toolkit</name></author>",
    ...items,
    "</feed>",
    "",
  ].join("\n");
}
