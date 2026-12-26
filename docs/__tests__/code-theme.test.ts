import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * #916: code samples follow the site theme. The `--code-*` tokens are defined
 * once for light (`:root`) and once for dark (`.dark`, the class Tailwind's
 * `darkMode: "class"` and app/layout.tsx use), and both palettes stay legible.
 */
const css = readFileSync(join(__dirname, "../app/globals.css"), "utf8");
const TOKENS = ["--code-bg", "--code-fg", "--code-border", "--code-header-border", "--code-muted"];

function block(selector: string): Record<string, string> {
  const match = css.match(new RegExp(`(?:^|\\n)${selector.replace(".", "\\.")}\\s*\\{([^}]*)\\}`));
  if (!match) throw new Error(`${selector} block not found`);
  return Object.fromEntries(
    [...match[1].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]),
  );
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("code sample theme tokens (#916)", () => {
  const light = block(":root");
  const dark = block(".dark");

  it("defines every token for both the light and dark palettes", () => {
    for (const token of TOKENS) {
      expect(light[token], `light ${token}`).toBeTruthy();
      expect(dark[token], `dark ${token}`).toBeTruthy();
    }
    expect(light["--code-bg"]).not.toBe(dark["--code-bg"]);
  });

  it("keeps code text and muted labels at WCAG AA contrast in both palettes", () => {
    for (const [name, palette] of [["light", light], ["dark", dark]] as const) {
      expect(contrast(palette["--code-fg"], palette["--code-bg"]), `${name} text`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(palette["--code-muted"], palette["--code-bg"]), `${name} muted`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("fenced MDX code blocks read the tokens instead of fixed colors", () => {
    const pre = css.match(/\.prose pre \{([^}]*)\}/)?.[1] ?? "";
    expect(pre).toMatch(/background-color:\s*var\(--code-bg\)/);
    expect(pre).toMatch(/color:\s*var\(--code-fg\)/);
    expect(pre).not.toMatch(/#0a0c11/);
  });

  it("the dark palette keeps the colors the site had before the change", () => {
    expect(dark["--code-bg"]).toBe("#0a0c11");
    expect(dark["--code-fg"]).toBe("#e5e7eb");
  });
});
