import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ApiEndpoint } from "../../components/ApiEndpoint";

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("Try it panel (#915)", () => {
  it("is collapsed by default and only offered on GET endpoints", () => {
    render(<ApiEndpoint method="GET" path="/assets/:id" />);
    expect(screen.getByRole("button", { name: "Try it" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText("API base URL")).not.toBeInTheDocument();
  });

  it("can be turned off per endpoint, and is absent for non-GET methods", () => {
    const { rerender } = render(<ApiEndpoint method="GET" path="/stats" tryIt={false} />);
    expect(screen.queryByRole("button", { name: "Try it" })).not.toBeInTheDocument();
    rerender(<ApiEndpoint method="POST" path="/stats" />);
    expect(screen.queryByRole("button", { name: "Try it" })).not.toBeInTheDocument();
  });

  it("sends the request to the configured base URL and shows the response", async () => {
    const fetchMock = vi.fn(async () =>
      new Response('{"id":7,"name":"Tower"}', { status: 200, headers: { "content-type": "application/json" } }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<ApiEndpoint method="GET" path="/assets/:id" />);
    fireEvent.click(screen.getByRole("button", { name: "Try it" }));

    fireEvent.change(screen.getByLabelText("API base URL"), { target: { value: "https://your-api-host.example" } });
    fireEvent.change(screen.getByLabelText("id"), { target: { value: "7" } });
    expect(screen.getByText("GET https://your-api-host.example/v1/assets/7")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Send request" }));

    await waitFor(() => expect(screen.getByLabelText("Response body")).toHaveTextContent('"name": "Tower"'));
    expect(screen.getByText(/^200/)).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toBe("https://your-api-host.example/v1/assets/7");
    expect(window.localStorage.getItem("rwa-docs-try-it-base-url")).toBe("https://your-api-host.example");
  });

  it("explains invalid input instead of sending", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<ApiEndpoint method="GET" path="/assets/:id" />);
    fireEvent.click(screen.getByRole("button", { name: "Try it" }));
    fireEvent.change(screen.getByLabelText("id"), { target: { value: "" } });
    expect(screen.getByRole("alert")).toHaveTextContent('Fill in "id"');
    expect(screen.getByRole("button", { name: "Send request" })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
