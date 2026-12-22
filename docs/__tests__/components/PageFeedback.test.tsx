import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { feedbackIssueUrl, MAX_COMMENT_LENGTH } from "@/lib/feedback";

vi.mock("next/navigation", () => ({ usePathname: () => "/docs/api/rate-limits" }));

import { PageFeedback } from "../../components/PageFeedback";

afterEach(() => window.localStorage.clear());

describe("feedbackIssueUrl (#917)", () => {
  it("builds a pre-filled, labelled issue for the repository", () => {
    const url = new URL(
      feedbackIssueUrl({ path: "/docs/api/rate-limits", title: "Rate Limits", vote: "no", comment: "Burst is unclear" }),
    );
    expect(url.origin + url.pathname).toBe("https://github.com/RWA-ToolKit/stellar-rwa-api-docs/issues/new");
    expect(url.searchParams.get("labels")).toBe("docs-feedback");
    expect(url.searchParams.get("title")).toBe("Docs feedback (not helpful): Rate Limits");
    expect(url.searchParams.get("body")).toContain("`/docs/api/rate-limits`");
    expect(url.searchParams.get("body")).toContain("Burst is unclear");
  });

  it("caps the comment length", () => {
    const body = new URL(
      feedbackIssueUrl({ path: "/docs", title: "", vote: "yes", comment: "x".repeat(MAX_COMMENT_LENGTH + 500) }),
    ).searchParams.get("body") as string;
    expect(body).toContain("x".repeat(MAX_COMMENT_LENGTH));
    expect(body).not.toContain("x".repeat(MAX_COMMENT_LENGTH + 1));
  });
});

describe("PageFeedback widget (#917)", () => {
  it("asks the question with two toggle buttons and no comment box yet", () => {
    render(<PageFeedback />);
    expect(screen.getByRole("heading", { name: "Was this page helpful?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /yes/i })).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByLabelText("Optional comment")).not.toBeInTheDocument();
  });

  it("records a vote, offers a comment and links to a pre-filled issue", () => {
    render(<PageFeedback />);
    fireEvent.click(screen.getByRole("button", { name: /no/i }));
    expect(screen.getByRole("button", { name: /no/i })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent(/unclear, missing or out of date/);
    fireEvent.change(screen.getByLabelText("Optional comment"), { target: { value: "Example 404s" } });
    const link = screen.getByRole("link", { name: /send feedback on github/i });
    expect(link).toHaveAttribute("target", "_blank");
    expect(decodeURIComponent(link.getAttribute("href") as string).replace(/\+/g, " ")).toContain("Example 404s");
    expect(window.localStorage.getItem("rwa-docs-feedback:/docs/api/rate-limits")).toBe("no");
  });

  it("remembers an earlier vote on the same page", () => {
    window.localStorage.setItem("rwa-docs-feedback:/docs/api/rate-limits", "yes");
    render(<PageFeedback />);
    expect(screen.getByRole("button", { name: /yes/i })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent(/rated this page earlier/);
  });
});
