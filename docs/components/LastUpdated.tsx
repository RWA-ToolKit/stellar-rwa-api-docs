"use client";

import { usePathname } from "next/navigation";
import { DEFAULT_LOCALE, formatDate } from "@/lib/formatDate";
import lastUpdatedData from "@/lib/last-updated.json";

const TIMESTAMPS: Record<string, string> = lastUpdatedData;

/**
 * "Last updated" line for the current docs page. Timestamps come from git
 * history via `scripts/build-last-updated.mjs`, so no manual date is needed.
 * Renders nothing when the route has no timestamp (e.g. no git history).
 */
export function LastUpdated({
  locale = DEFAULT_LOCALE,
}: {
  /** BCP 47 locale for the visible date; defaults to `DEFAULT_LOCALE` ("en-US"). */
  locale?: string;
}) {
  const pathname = usePathname();
  const route = (pathname ?? "").replace(/\/+$/, "");
  const iso = TIMESTAMPS[route];
  if (!iso) return null;
  return (
    <p className="not-prose mt-10 text-sm text-base-300">
      Last updated: <time dateTime={iso}>{formatDate(iso, locale)}</time>
    </p>
  );
}

export default LastUpdated;
