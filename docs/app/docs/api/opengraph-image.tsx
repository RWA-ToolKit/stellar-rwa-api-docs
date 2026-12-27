import { ogContentType, ogSize, renderDocsOgImage } from "@/lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "API Reference · Stellar RWA Docs";

/** Section-specific social card shared by links to pages under /docs/api. */
export default function Image() {
  return renderDocsOgImage({
    eyebrow: "API Reference",
    title: "REST API Reference",
    description:
      "Endpoints for indexed assets, holders, compliance summaries, dividends and events.",
  });
}
