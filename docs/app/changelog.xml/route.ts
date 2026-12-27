import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildChangelogFeed } from "@/lib/changelogFeed";
import { SITE_URL } from "@/lib/site";

// Rendered once at build time from the changelog page, like sitemap.xml.
export const dynamic = "force-static";

export function GET() {
  const source = readFileSync(join(process.cwd(), "app/docs/changelog/page.mdx"), "utf8");
  return new Response(buildChangelogFeed(source, SITE_URL), {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
}
