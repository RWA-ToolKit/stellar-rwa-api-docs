"use client";

import { useRef, useState, type ReactNode } from "react";
import { CopyIcon } from "./CopyButton";

interface CodeBlockProps {
  children: ReactNode;
  /** Optional filename / language label shown in the header bar. */
  title?: string;
  /** Language label shown in the header bar. */
  language?: string;
  /** Raw text to copy; falls back to the rendered children when omitted. */
  code?: string;
}

/**
 * A titled code container with a copy button. For fenced code inside MDX, the
 * plain `pre`/`code` mapping is used; this component is for callouts where a
 * header and copy affordance add value.
 */
export function CodeBlock({ children, title, language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);

  async function copy() {
    // Children can be elements (highlighted or mixed markup), not just a
    // string: fall back to the rendered text so the button always copies (#914).
    const text = code ?? (typeof children === "string" ? children : preRef.current?.textContent ?? "");
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setFailed(true);
      setTimeout(() => setFailed(false), 1400);
    }
  }

  const label = title ?? language ?? "code";

  return (
    <div className="my-6 overflow-hidden rounded-xl border border-white/10 bg-[#0a0c11]">
      <div className="flex items-center justify-between border-b border-white/5 px-4 py-2">
        <span className="flex items-center gap-2">
          <span className="font-mono text-xs text-base-300">{title ?? "code"}</span>
          {language ? (
            <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide text-base-300">
              {language}
            </span>
          ) : null}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? `Copied ${label} to clipboard` : `Copy ${label} to clipboard`}
          className="text-xs font-medium text-base-300 transition-colors hover:text-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
        >
          <span className="inline-flex items-center gap-1">
            <CopyIcon done={copied} />
            <span aria-live="polite" aria-atomic="true">
              {copied ? "Copied" : failed ? "Failed" : "Copy"}
            </span>
          </span>
        </button>
      </div>
      <pre
        ref={preRef}
        tabIndex={0}
        role="region"
        aria-label={`${label} code sample`}
        className="overflow-x-auto p-4 text-sm leading-relaxed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        <code className="font-mono text-base-100">{children}</code>
      </pre>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Code copied to clipboard" : failed ? "Copy failed" : ""}
      </span>
    </div>
  );
}

export default CodeBlock;
