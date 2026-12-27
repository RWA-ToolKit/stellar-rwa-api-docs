"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./nav";

/**
 * Breadcrumb trail for the current docs page (Docs / Section / Page), shown
 * above the page title. The trail is derived from the sidebar navigation tree,
 * so it stays in sync with the sidebar and renders nothing for routes that are
 * not listed in it.
 */
export function Breadcrumbs() {
  const pathname = usePathname();
  const current = pathname ? pathname.replace(/\/+$/, "") || "/" : null;
  if (!current) return null;

  for (const section of NAV) {
    const item = section.items.find((i) => i.href === current);
    if (!item) continue;
    return (
      <nav aria-label="Breadcrumb" className="not-prose mb-6 text-sm text-base-300">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link
              href="/docs/getting-started"
              className="rounded hover:text-base-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
            >
              Docs
            </Link>
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true">/</span>
            <span>{section.title}</span>
          </li>
          <li aria-current="page" className="flex items-center gap-1.5 text-base-100">
            <span aria-hidden="true">/</span>
            <span>{item.title}</span>
          </li>
        </ol>
      </nav>
    );
  }
  return null;
}

export default Breadcrumbs;
