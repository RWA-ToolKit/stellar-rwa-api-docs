import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CopyContractId } from "../../components/CopyContractId";

const ID = "CBX5SMLTXX6JP4HA5GQIO2V6QM7WCUGL2GZ6D4U773HMRI6RXISKPUR3";

describe("CopyContractId", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("renders the full contract id and a labelled copy button", () => {
    render(<CopyContractId id={ID} label="registry" />);
    expect(screen.getByText(ID)).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Copy registry contract id" });
    expect(button).toHaveAttribute("type", "button");
  });

  it("copies the exact id and shows Copied", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<CopyContractId id={ID} label="registry" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy registry contract id" }));
    expect(writeText).toHaveBeenCalledWith(ID);
    await waitFor(() => expect(screen.getByText("Copied")).toBeInTheDocument());
  });

  it("shows Failed when the clipboard write rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    render(<CopyContractId id={ID} label="registry" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy registry contract id" }));
    await waitFor(() => expect(screen.getByText("Failed")).toBeInTheDocument());
  });
});
