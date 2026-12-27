/**
 * "Edit this page on GitHub" links (#919).
 *
 * Docs routes map to source files under `docs/app`: `/docs/getting-started`
 * is `docs/app/docs/getting-started/page.mdx`. The few routes written as React
 * pages instead of MDX are listed in TSX_ROUTES.
 */
export const DOCS_REPO = "https://github.com/RWA-ToolKit/stellar-rwa-api-docs";
export const DOCS_BRANCH = "main";

/** Docs routes whose source is `page.tsx` rather than `page.mdx`. */
export const TSX_ROUTES = new Set(["/docs/api"]);

/** Repository path of the source file behind a docs route. */
export function sourcePathForRoute(pathname: string | null | undefined): string {
  const clean = (pathname ?? "/docs").split(/[?#]/)[0].replace(/\/+$/, "") || "/docs";
  const route = clean.startsWith("/docs") ? clean : "/docs";
  const file = TSX_ROUTES.has(route) ? "page.tsx" : "page.mdx";
  return `docs/app${route}/${file}`;
}

/** GitHub edit URL for the page at `pathname`. */
export function editUrlForPath(pathname: string | null | undefined): string {
  return `${DOCS_REPO}/edit/${DOCS_BRANCH}/${sourcePathForRoute(pathname)}`;
}
