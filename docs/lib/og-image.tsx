import { ImageResponse } from "next/og";

/** Standard social-card dimensions (1.91:1), shared by every OG image route. */
export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

/**
 * Renders a dark social card. The docs site is always dark (`<html class="dark">`
 * in app/layout.tsx), so the palette mirrors the dark `base` and `brand` tokens
 * from tailwind.config.ts. Satori (the renderer behind ImageResponse) requires
 * an explicit `display: flex` on every element with children.
 */
export function renderDocsOgImage({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: "72px",
          background: "#08090c",
          backgroundImage:
            "linear-gradient(135deg, #0c0e13 0%, #08090c 60%, #0f2a22 100%)",
          color: "#f6f8fb",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 28, color: "#6ee7b7" }}>
          <div
            style={{
              display: "flex",
              width: 14,
              height: 14,
              borderRadius: 7,
              marginRight: 14,
              background: "#34d399",
            }}
          />
          {eyebrow}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, fontWeight: 700, lineHeight: 1.1 }}>
            {title}
          </div>
          <div
            style={{
              display: "flex",
              marginTop: 28,
              fontSize: 32,
              lineHeight: 1.4,
              color: "#c7cbd4",
            }}
          >
            {description}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#a5abba" }}>
          Stellar RWA Docs
        </div>
      </div>
    ),
    { ...ogSize },
  );
}
