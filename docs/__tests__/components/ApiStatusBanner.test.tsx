import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ApiStatusBanner } from "../../components/ApiStatusBanner";
import { resolveApiStatus } from "../../lib/apiStatus";

describe("ApiStatusBanner", () => {
  it("shows a degraded-testnet notice", () => {
    render(<ApiStatusBanner status="degraded" />);
    expect(screen.getByRole("status")).toHaveTextContent(/api status/i);
    expect(screen.getByRole("status")).toHaveTextContent(/degraded/i);
  });

  it("shows an outage notice", () => {
    render(<ApiStatusBanner status="outage" />);
    expect(screen.getByRole("status")).toHaveTextContent(/unavailable/i);
  });

  it("is absent when the API is operational", () => {
    const { container } = render(<ApiStatusBanner status="operational" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("is absent when the status is unknown", () => {
    const { container } = render(<ApiStatusBanner status={null} />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("resolveApiStatus", () => {
  it("accepts known statuses case-insensitively", () => {
    expect(resolveApiStatus(" Degraded ")).toBe("degraded");
    expect(resolveApiStatus("outage")).toBe("outage");
  });

  it("returns null for unset or unknown values", () => {
    expect(resolveApiStatus(undefined)).toBeNull();
    expect(resolveApiStatus("")).toBeNull();
    expect(resolveApiStatus("on fire")).toBeNull();
  });
});
