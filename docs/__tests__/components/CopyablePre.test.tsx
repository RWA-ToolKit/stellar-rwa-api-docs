import { afterEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { CopyablePre } from "../../components/CopyablePre";
import { CodeBlock } from "../../components/CodeBlock";
import { useMDXComponents } from "../../mdx-components";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function stubClipboard(impl = vi.fn().mockResolvedValue(undefined)) {
  vi.stubGlobal("navigator", { clipboard: { writeText: impl } });
  return impl;
}

describe("copy buttons on code samples (#914)", () => {
  it("every fenced MDX code block gets a copy button through the pre mapping", () => {
    const { pre: Pre } = useMDXComponents({}) as { pre: typeof CopyablePre };
    render(
      <Pre>
        <code>curl http://localhost:8080/v1/stats</code>
      </Pre>,
    );
    expect(screen.getByRole("region", { name: "Code sample" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy code to clipboard" })).toBeInTheDocument();
  });

  it("copies exactly the rendered text, multi-line, without the trailing newline", async () => {
    const writeText = stubClipboard();
    render(
      <CopyablePre>
        <code>
          <span>curl -s \</span>
          {"\n"}
          <span>  http://localhost:8080/v1/assets</span>
          {"\n"}
        </code>
      </CopyablePre>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /copy code/i }));
    });
    expect(writeText).toHaveBeenCalledWith("curl -s \\\n  http://localhost:8080/v1/assets");
    expect(screen.getByRole("button", { name: /copied code/i })).toHaveTextContent("Copied");
  });

  it("shows Failed when the clipboard is unavailable, then resets", async () => {
    vi.useFakeTimers();
    stubClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    render(
      <CopyablePre>
        <code>x</code>
      </CopyablePre>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button"));
    });
    expect(screen.getByRole("button")).toHaveTextContent("Failed");
    await act(async () => {
      vi.advanceTimersByTime(1500);
    });
    expect(screen.getByRole("button")).toHaveTextContent("Copy");
  });

  it("CodeBlock copies its rendered text when children are elements, not a string", async () => {
    const writeText = stubClipboard();
    render(
      <CodeBlock title="request.sh">
        <span>curl </span>
        <span>http://localhost:8080/v1/stats</span>
      </CodeBlock>,
    );
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /copy request\.sh/i }));
    });
    expect(writeText).toHaveBeenCalledWith("curl http://localhost:8080/v1/stats");
  });

  it("the CodeBlock copy button shows an icon next to its label", () => {
    render(<CodeBlock title="a.ts">const a = 1;</CodeBlock>);
    expect(screen.getByRole("button").querySelector("svg")).not.toBeNull();
  });
});
