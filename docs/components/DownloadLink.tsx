import type { ReactNode } from "react";

interface DownloadLinkProps {
  /** Public path of the file to download, e.g. `/openapi-v1.yaml`. */
  href: string;
  /** Filename suggested to the browser when saving. Defaults to the last path segment. */
  filename?: string;
  children: ReactNode;
}

/**
 * Button-styled link that downloads a file from `public/` in one click.
 * Rendered as a plain `<a download>` so the MDX link override does not turn
 * it into a client-side route change.
 */
export function DownloadLink({ href, filename, children }: DownloadLinkProps) {
  const suggested = filename ?? href.split("/").pop();
  return (
    <a
      href={href}
      download={suggested}
      className="not-prose inline-flex items-center gap-2 rounded-lg border border-brand-500/30 bg-brand-500/10 px-3.5 py-2 text-sm font-medium text-brand-300 hover:bg-brand-500/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {children}
    </a>
  );
}
