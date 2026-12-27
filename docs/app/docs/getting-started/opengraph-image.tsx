import { ogContentType, ogSize, renderDocsOgImage } from "@/lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Getting Started · Stellar RWA Docs";

/** Section-specific social card shared by links to pages under /docs/getting-started. */
export default function Image() {
  return renderDocsOgImage({
    eyebrow: "Introduction",
    title: "Getting Started",
    description:
      "What the toolkit is, how RWA tokenization works, and how to run everything locally.",
  });
}
