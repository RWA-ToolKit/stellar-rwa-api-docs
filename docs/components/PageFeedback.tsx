"use client";

import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { feedbackIssueUrl, MAX_COMMENT_LENGTH, readVote, saveVote, type Vote } from "@/lib/feedback";

/**
 * "Was this page helpful?" widget shown at the end of every docs page (#917).
 * A thumbs up/down vote, then an optional comment that opens a pre-filled
 * GitHub issue, so maintainers get a signal for which pages need re-review.
 */
export function PageFeedback() {
  const pathname = usePathname() ?? "/docs";
  return <FeedbackForm key={pathname} path={pathname} />;
}

function FeedbackForm({ path }: { path: string }) {
  const id = useId();
  const [vote, setVote] = useState<Vote | null>(null);
  const [comment, setComment] = useState("");
  const [returning, setReturning] = useState(false);

  useEffect(() => {
    const saved = readVote(path);
    if (saved) {
      setVote(saved);
      setReturning(true);
    }
  }, [path]);

  function choose(next: Vote) {
    setVote(next);
    setReturning(false);
    saveVote(path, next);
  }

  const title = typeof document === "undefined" ? path : document.title.split(" | ")[0];
  const buttonClass =
    "rounded-lg border border-white/10 px-3 py-1.5 text-sm text-base-200 transition-colors hover:border-brand-400/50 hover:text-base-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 aria-pressed:border-brand-400 aria-pressed:text-brand-300";

  return (
    <section aria-labelledby={`${id}-heading`} className="mt-12 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id={`${id}-heading`} className="text-sm font-semibold text-base-100">
          Was this page helpful?
        </h2>
        <div role="group" aria-label="Rate this page" className="flex gap-2">
          <button type="button" aria-pressed={vote === "yes"} onClick={() => choose("yes")} className={buttonClass}>
            <span aria-hidden="true">👍</span> Yes
          </button>
          <button type="button" aria-pressed={vote === "no"} onClick={() => choose("no")} className={buttonClass}>
            <span aria-hidden="true">👎</span> No
          </button>
        </div>
      </div>

      {vote && (
        <div className="mt-4 space-y-3">
          <p role="status" className="text-sm text-base-200">
            {returning ? "You rated this page earlier. " : "Thanks for the feedback. "}
            {vote === "no"
              ? "What was unclear, missing or out of date?"
              : "Anything we could still improve?"}
          </p>
          <label htmlFor={`${id}-comment`} className="sr-only">
            Optional comment
          </label>
          <textarea
            id={`${id}-comment`}
            value={comment}
            maxLength={MAX_COMMENT_LENGTH}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="Optional comment"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-base-100 placeholder:text-base-300/60 focus:border-brand-400/50 focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-3">
            <a
              href={feedbackIssueUrl({ path, title, vote, comment })}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg bg-brand-500/15 px-3 py-1.5 text-sm font-medium text-brand-300 hover:bg-brand-500/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
            >
              Send feedback on GitHub <span aria-label="(opens in new tab)">↗</span>
            </a>
            <span className="text-xs text-base-300">
              Opens a pre-filled issue you can review before submitting.
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

export default PageFeedback;
