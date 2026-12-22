import { describe, expect, it, vi } from "vitest";
import {
  buildRequestUrl,
  formatBody,
  MAX_BODY_CHARS,
  pathParams,
  resolveRequestPath,
  sendRequest,
  TryItInputError,
} from "@/lib/tryIt";

describe("Try it request building (#915)", () => {
  it("adds the /v1 prefix to data routes documented without it, and leaves root routes alone", () => {
    expect(resolveRequestPath("/assets/:id/holders")).toBe("/v1/assets/:id/holders");
    expect(resolveRequestPath("/v1/events")).toBe("/v1/events");
    expect(resolveRequestPath("/stats")).toBe("/v1/stats");
    for (const root of ["/", "/version", "/health", "/health/ready", "/metrics"]) {
      expect(resolveRequestPath(root)).toBe(root);
    }
  });

  it("finds :name and {name} path parameters", () => {
    expect(pathParams("/assets/:id/distributions/:did")).toEqual(["id", "did"]);
    expect(pathParams("/v1/holders/{address}/position")).toEqual(["address"]);
    expect(pathParams("/stats")).toEqual([]);
  });

  it("fills and URL-encodes parameters and appends the query string", () => {
    expect(buildRequestUrl("http://localhost:8080/", "/assets/:id/holders", { id: "1" }, "?limit=5")).toBe(
      "http://localhost:8080/v1/assets/1/holders?limit=5",
    );
    expect(buildRequestUrl("https://your-api-host.example", "/holders/{address}", { address: "G A/B" })).toBe(
      "https://your-api-host.example/v1/holders/G%20A%2FB",
    );
  });

  it("rejects missing parameters and non-http base URLs", () => {
    expect(() => buildRequestUrl("http://localhost:8080", "/assets/:id", { id: " " })).toThrow(TryItInputError);
    expect(() => buildRequestUrl("javascript:alert(1)", "/stats", {})).toThrow(/http:\/\/ or https:\/\//);
    expect(() => buildRequestUrl("localhost", "/stats", {})).toThrow(/full base URL/);
  });

  it("pretty-prints JSON, keeps other text as-is, and truncates huge bodies", () => {
    expect(formatBody('{"a":1}', "application/json").body).toBe('{\n  "a": 1\n}');
    expect(formatBody("ok", "text/plain").body).toBe("ok");
    const huge = formatBody("x".repeat(MAX_BODY_CHARS + 10), "text/plain");
    expect(huge.truncated).toBe(true);
    expect(huge.body.length).toBeLessThanOrEqual(MAX_BODY_CHARS + 2);
  });

  it("sends a credential-less GET and reports status, timing and request id", async () => {
    const fetchImpl = vi.fn(async () =>
      new Response('{"total_assets":3}', {
        status: 200,
        headers: { "content-type": "application/json", "x-request-id": "req-1" },
      }),
    );
    const res = await sendRequest("http://localhost:8080/v1/stats", fetchImpl as unknown as typeof fetch);
    expect(fetchImpl).toHaveBeenCalledWith(
      "http://localhost:8080/v1/stats",
      expect.objectContaining({ method: "GET", credentials: "omit" }),
    );
    expect(res).toMatchObject({ status: 200, requestId: "req-1", body: '{\n  "total_assets": 3\n}' });
    expect(res.elapsedMs).toBeGreaterThanOrEqual(0);
  });

  it("turns network and CORS failures into a readable message", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    await expect(sendRequest("http://localhost:8080/v1/stats", fetchImpl as unknown as typeof fetch)).rejects.toThrow(
      /API is running at this base URL.*CORS/,
    );
  });
});
