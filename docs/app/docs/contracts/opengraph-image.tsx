import { ogContentType, ogSize, renderDocsOgImage } from "@/lib/og-image";

export const size = ogSize;
export const contentType = ogContentType;
export const alt = "Soroban Contracts · Stellar RWA Docs";

/** Section-specific social card shared by links to pages under /docs/contracts. */
export default function Image() {
  return renderDocsOgImage({
    eyebrow: "Contract Reference",
    title: "Soroban Contracts",
    description:
      "Function reference for the asset-token, compliance, registry and dividend contracts.",
  });
}
