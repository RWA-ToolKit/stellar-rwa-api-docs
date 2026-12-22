import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Search } from "@/components/Search";

// Was written for Jest (jest.fn / jest.mock), so the suite never ran under
// Vitest; vi.hoisted keeps the mock available to the hoisted vi.mock factory.
const { mockPush } = vi.hoisted(() => ({ mockPush: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush }),
}));

vi.mock("@/lib/search", () => ({
  search: (query: string) => {
    if (query.toLowerCase().includes("install")) {
      return [
        { title: "Installation", section: "Getting Started", href: "/docs/install", excerpt: "How to install" },
        { title: "Install Config", section: "Getting Started", href: "/docs/install-config", excerpt: "Configure install" },
      ];
    }
    if (query.toLowerCase().includes("api")) {
      return [{ title: "API Reference", section: "API", href: "/docs/api", excerpt: "API docs" }];
    }
    if (query.toLowerCase().includes("rate limit")) {
      return [
        { title: "Rate Limits & Caching", section: "API", href: "/docs/api/rate-limits", excerpt: "Every client gets a rate limit of 60 requests per minute." },
        // Title-only match: no query-aware excerpt, so the indexed snippet is shown.
        { title: "API Overview", section: "API", href: "/docs/api/overview", excerpt: "" },
      ];
    }
    return [];
  },
}));

describe("Search", () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it("renders the search input", () => {
    render(<Search />);
    expect(screen.getByRole("combobox", { name: /search documentation/i })).toBeInTheDocument();
  });

  it("opens results when typing a matching query", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "install" } });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(screen.getByText("Installation")).toBeInTheDocument();
    expect(screen.getByText("Install Config")).toBeInTheDocument();
  });

  it("shows an empty state when there are no results", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "zzzz" } });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByText(/no results for/i)).toBeInTheDocument();
  });

  it("closes results on Escape", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "install" } });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(input, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("moves the active result down with ArrowDown", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "install" } });

    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveAttribute("aria-selected", "false");

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    expect(input.getAttribute("aria-activedescendant")).toBe(options[0].id);

    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    expect(input.getAttribute("aria-activedescendant")).toBe(options[1].id);
  });

  it("wraps around when ArrowDown passes the last result", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "install" } });

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
  });

  it("moves the active result up with ArrowUp and wraps to the last", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "install" } });

    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(screen.getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
  });

  it("navigates to the highlighted result on Enter", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "install" } });

    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(mockPush).toHaveBeenCalledWith("/docs/install-config");
  });

  it("does not navigate on Enter when no result is highlighted", () => {
    render(<Search />);
    const input = screen.getByRole("combobox");
    fireEvent.change(input, { target: { value: "install" } });

    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockPush).not.toHaveBeenCalled();
  });

  it("shows a one-line snippet under each result with the query terms highlighted (#918)", () => {
    render(<Search />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "rate limit" } });
    const snippets = screen.getAllByTestId("search-snippet");
    expect(snippets[0]).toHaveTextContent("Every client gets a rate limit of 60 requests per minute.");
    const marks = [...snippets[0].querySelectorAll("mark")].map((m) => m.textContent);
    expect(marks).toEqual(["rate", "limit"]);
  });

  it("falls back to the build-time snippet when the query only matched the title (#918)", () => {
    render(<Search />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "rate limit" } });
    const snippets = screen.getAllByTestId("search-snippet");
    expect(snippets).toHaveLength(2);
    expect(snippets[1].textContent?.length).toBeGreaterThan(20);
  });

  it("gives each instance unique listbox and option ids", () => {
    render(
      <>
        <Search />
        <Search />
      </>,
    );
    const [a, b] = screen.getAllByRole("combobox");
    fireEvent.change(a, { target: { value: "install" } });
    fireEvent.change(b, { target: { value: "install" } });
    const ids = screen.getAllByRole("option").map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(a.getAttribute("aria-controls")).not.toBe(b.getAttribute("aria-controls"));
  });
});
