"use client";

import { useState } from "react";

interface CopyContractIdProps {
  /** The full Stellar contract id (C…, 56 characters). */
  id: string;
  /** Human-readable contract name used in the button's accessible label. */
  label: string;
}

/**
 * A contract id rendered as monospace text with a copy-to-clipboard button.
 * Intended for table cells where ids are copied into .env files; avoids
 * transcription errors from hand-copying long strings.
 */
export function CopyContractId({ id, label }: CopyContractIdProps) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(id);
      setFailed(false);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setFailed(true);
      setTimeout(() => setFailed(false), 1400);
    }
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <code className="break-all font-mono text-base-100">{id}</code>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? `Copied ${label} contract id` : `Copy ${label} contract id`}
        className="text-xs font-medium text-base-300 transition-colors hover:text-brand-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        <span aria-live="polite" aria-atomic="true">
          {copied ? "Copied" : failed ? "Failed" : "Copy"}
        </span>
      </button>
    </span>
  );
}

export default CopyContractId;
