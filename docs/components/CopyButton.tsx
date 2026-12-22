"use client";

import { useEffect, useRef, useState } from "react";

/** Clipboard icon (outline) shown before the button label. */
export function CopyIcon({ done }: { done?: boolean }) {
  return done ? (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="m5 12 5 5L20 7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ) : (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Copy-to-clipboard icon button (#914). `getText` is called on click, so it
 * can read the rendered code (for example a <pre>'s textContent) at that time.
 */
export function CopyButton({ getText, label = "code" }: { getText: () => string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    const text = getText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1400);
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={state === "copied" ? `Copied ${label} to clipboard` : `Copy ${label} to clipboard`}
      className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-base-900/80 px-2 py-1 text-xs font-medium text-base-300 transition-colors hover:text-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
    >
      <CopyIcon done={state === "copied"} />
      <span aria-live="polite" aria-atomic="true">
        {state === "copied" ? "Copied" : state === "failed" ? "Failed" : "Copy"}
      </span>
    </button>
  );
}

export default CopyButton;
