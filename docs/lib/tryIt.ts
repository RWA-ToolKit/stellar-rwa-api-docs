/**
 * Request building for the "Try it" panel on API reference pages (#915).
 *
 * The API is read-only, so the panel only ever sends GET requests, to a base
 * URL the reader chooses (default `NEXT_PUBLIC_API_BASE_URL`, else a locally
 * running API on http://localhost:8080). Set `NEXT_PUBLIC_TRY_IT=off` to hide
 * the panel on a deployment.
 */
export const DEFAULT_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";
export const BASE_URL_STORAGE_KEY = "rwa-docs-try-it-base-url";
export const REQUEST_TIMEOUT_MS = 15_000;
/** Responses longer than this are cut in the panel to keep the page responsive. */
export const MAX_BODY_CHARS = 50_000;

export function tryItEnabled(): boolean {
  return process.env.NEXT_PUBLIC_TRY_IT !== "off";
}

/** Routes served at the root; every other route lives under /v1. */
const ROOT_ROUTES = new Set(["/", "/version", "/health", "/health/live", "/health/ready", "/metrics", "/poll-history"]);

/** Example values so a request can be sent straight away. */
const PARAM_EXAMPLES: Record<string, string> = { id: "1", did: "1" };

/**
 * The path actually requested: reference pages often document data routes
 * without their `/v1` prefix (`/assets/:id`), which the server would 404.
 */
export function resolveRequestPath(path: string): string {
  const clean = path.split("?")[0] || "/";
  if (clean === "/v1" || clean.startsWith("/v1/") || ROOT_ROUTES.has(clean)) return clean;
  return `/v1${clean.startsWith("/") ? "" : "/"}${clean}`;
}

/** Names of the path parameters in `:name` or `{name}` form, in order. */
export function pathParams(path: string): string[] {
  return [...path.matchAll(/[:{]([A-Za-z_][A-Za-z0-9_]*)\}?/g)].map((m) => m[1]);
}

export function exampleFor(param: string): string {
  return PARAM_EXAMPLES[param] ?? "";
}

export class TryItInputError extends Error {}

export function normalizeBaseUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new TryItInputError("Enter a full base URL, for example http://localhost:8080");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new TryItInputError("The base URL must start with http:// or https://");
  }
  return url.toString().replace(/\/+$/, "");
}

/** Full request URL for `path` with its parameters filled in. */
export function buildRequestUrl(
  baseUrl: string,
  path: string,
  values: Record<string, string>,
  query = "",
): string {
  const base = normalizeBaseUrl(baseUrl);
  const missing = pathParams(path).filter((name) => !(values[name] ?? "").trim());
  if (missing.length) {
    throw new TryItInputError(`Fill in ${missing.map((m) => `"${m}"`).join(", ")}`);
  }
  const filled = resolveRequestPath(path).replace(/[:{]([A-Za-z_][A-Za-z0-9_]*)\}?/g, (_m, name: string) =>
    encodeURIComponent(values[name].trim()),
  );
  const qs = query.trim().replace(/^\?/, "");
  return `${base}${filled}${qs ? `?${qs}` : ""}`;
}

export interface TryItResponse {
  status: number;
  statusText: string;
  elapsedMs: number;
  contentType: string;
  requestId: string | null;
  body: string;
  truncated: boolean;
}

/** Pretty-print JSON bodies; leave anything else as text. */
export function formatBody(text: string, contentType: string): { body: string; truncated: boolean } {
  let body = text;
  if (/json/i.test(contentType) || /^\s*[[{]/.test(text)) {
    try {
      body = JSON.stringify(JSON.parse(text), null, 2);
    } catch {
      // Not valid JSON after all: show it as returned.
    }
  }
  return body.length > MAX_BODY_CHARS
    ? { body: `${body.slice(0, MAX_BODY_CHARS)}\n…`, truncated: true }
    : { body, truncated: false };
}

/** Send the GET request. Network and CORS failures reject with a readable message. */
export async function sendRequest(url: string, fetchImpl: typeof fetch = fetch): Promise<TryItResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const started = Date.now();
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: controller.signal,
      credentials: "omit",
    });
    const contentType = res.headers.get("content-type") ?? "";
    const text = await res.text();
    return {
      status: res.status,
      statusText: res.statusText,
      elapsedMs: Date.now() - started,
      contentType,
      requestId: res.headers.get("x-request-id"),
      ...formatBody(text, contentType),
    };
  } catch (err) {
    if ((err as Error).name === "AbortError") {
      throw new Error(`No response after ${REQUEST_TIMEOUT_MS / 1000} s.`);
    }
    throw new Error(
      "The request did not complete. Check that the API is running at this base URL and that its CORS settings allow this site.",
    );
  } finally {
    clearTimeout(timer);
  }
}
