import { ogContentType, ogSize, renderDocsOgImage } from "@/lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Stellar RWA Docs";

/** Default social card for the site root and any route without a more specific image. */
export default function Image() {
  return renderDocsOgImage({
    eyebrow: "Stellar RWA Toolkit",
    title: "Stellar RWA Docs",
    description:
      "Soroban contracts, the indexing REST API, and the web app for tokenizing real-world assets.",
  });
}
