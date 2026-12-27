import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    // /docs/changelog is excluded: it's a frequently-updated, low-value page
    // for search indexing (see "Indexing policy" in CONTRIBUTING-DOCS.md).
    rules: { userAgent: "*", allow: "/", disallow: "/docs/changelog" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
