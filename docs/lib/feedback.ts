/**
 * "Was this page helpful?" feedback (#917).
 *
 * The docs site is static and has no backend, so feedback goes to the place
 * maintainers already triage: a pre-filled GitHub issue that the reader
 * reviews and submits themselves. Nothing is sent anywhere unless they do.
 * The vote is remembered per page in localStorage so the widget shows a thank
 * you on return visits.
 */
export const FEEDBACK_REPO = "https://github.com/RWA-ToolKit/stellar-rwa-api-docs";
export const FEEDBACK_LABEL = "docs-feedback";
/** Keeps the generated URL well under browser and GitHub URL limits. */
export const MAX_COMMENT_LENGTH = 1500;
const STORAGE_PREFIX = "rwa-docs-feedback:";

export type Vote = "yes" | "no";

export interface FeedbackInput {
  path: string;
  title: string;
  vote: Vote;
  comment?: string;
}

export function feedbackIssueUrl({ path, title, vote, comment }: FeedbackInput): string {
  const trimmed = (comment ?? "").trim().slice(0, MAX_COMMENT_LENGTH);
  const verdict = vote === "yes" ? "Helpful" : "Not helpful";
  const body = [
    `**Page:** \`${path}\``,
    `**Was this page helpful?** ${verdict}`,
    "",
    "**Comment**",
    trimmed || "_No comment given._",
  ].join("\n");
  const params = new URLSearchParams({
    title: `Docs feedback (${verdict.toLowerCase()}): ${title || path}`,
    body,
    labels: FEEDBACK_LABEL,
  });
  return `${FEEDBACK_REPO}/issues/new?${params.toString()}`;
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function readVote(path: string): Vote | null {
  try {
    const value = storage()?.getItem(STORAGE_PREFIX + path);
    return value === "yes" || value === "no" ? value : null;
  } catch {
    return null;
  }
}

export function saveVote(path: string, vote: Vote): void {
  try {
    storage()?.setItem(STORAGE_PREFIX + path, vote);
  } catch {
    // Private mode or blocked storage: the widget still works for this visit.
  }
}
