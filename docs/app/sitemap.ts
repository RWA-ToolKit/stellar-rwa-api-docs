import type { MetadataRoute } from "next";
import { FLAT_NAV } from "@/components/nav";
import { SITE_URL } from "@/lib/site";

// Pages excluded from the sitemap (and from robots.ts) because they're
// frequently-updated and low-value for search indexing. See "Indexing
// policy" in CONTRIBUTING-DOCS.md.
const EXCLUDED_FROM_SITEMAP = new Set(["/docs/changelog"]);

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const routes = ["/", ...FLAT_NAV.map((i) => i.href)].filter(
    (path) => !EXCLUDED_FROM_SITEMAP.has(path),
  );
  return routes.map((path) => ({
    url: `${SITE_URL}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
