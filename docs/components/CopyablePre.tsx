"use client";

import { useRef, type ComponentPropsWithoutRef } from "react";
import { CopyButton } from "./CopyButton";

/**
 * The MDX `pre` mapping (#914): every fenced code block on every page, including
 * the request/response panels inside <ApiEndpoint>, gets a copy button in its
 * top-right corner. The copied text is the block's rendered text, so it is
 * exactly what the reader sees.
 */
export function CopyablePre({ children, className, ...props }: ComponentPropsWithoutRef<"pre">) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <div className="group relative">
      <pre
        ref={ref}
        tabIndex={0}
        role="region"
        aria-label="Code sample"
        className={`focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${className ?? ""}`.trim()}
        {...props}
      >
        {children}
      </pre>
      <div className="absolute right-2 top-2 opacity-80 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
        <CopyButton getText={() => (ref.current?.textContent ?? "").replace(/\n$/, "")} />
      </div>
    </div>
  );
}

export default CopyablePre;
