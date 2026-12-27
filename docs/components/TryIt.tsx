"use client";

import { useEffect, useId, useState } from "react";
import {
  BASE_URL_STORAGE_KEY,
  DEFAULT_BASE_URL,
  buildRequestUrl,
  exampleFor,
  pathParams,
  sendRequest,
  TryItInputError,
  type TryItResponse,
} from "@/lib/tryIt";

/**
 * Collapsible "Try it" panel: fill in path parameters and an optional query
 * string, then send a real GET request to the configured API base URL and see
 * the status, timing and response body without leaving the docs (#915).
 */
export function TryIt({ path }: { path: string }) {
  const id = useId();
  const params = pathParams(path);
  const [open, setOpen] = useState(false);
  const [baseUrl, setBaseUrl] = useState(DEFAULT_BASE_URL);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(params.map((p) => [p, exampleFor(p)])),
  );
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<TryItResponse | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(BASE_URL_STORAGE_KEY);
      if (saved) setBaseUrl(saved);
    } catch {
      // Storage unavailable: keep the default.
    }
  }, []);

  let requestUrl = "";
  let inputError: string | null = null;
  try {
    requestUrl = buildRequestUrl(baseUrl, path, values, query);
  } catch (err) {
    inputError = err instanceof TryItInputError ? err.message : String(err);
  }

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!requestUrl) return;
    try {
      window.localStorage.setItem(BASE_URL_STORAGE_KEY, baseUrl.trim());
    } catch {
      // Ignore: remembering the base URL is a convenience.
    }
    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      setResponse(await sendRequest(requestUrl));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const field =
    "w-full rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 font-mono text-xs text-base-100 focus:border-brand-400/50 focus:outline-none";

  return (
    <div className="mt-4 border-t border-white/5 pt-3">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        onClick={() => setOpen((v) => !v)}
        className="rounded-md px-2 py-1 text-xs font-semibold text-brand-300 hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400"
      >
        {open ? "Hide Try it" : "Try it"}
      </button>
      {open && (
        <form id={`${id}-panel`} onSubmit={send} className="mt-3 space-y-3" aria-label={`Try GET ${path}`}>
          <div>
            <label htmlFor={`${id}-base`} className="mb-1 block text-xs text-base-300">
              API base URL
            </label>
            <input id={`${id}-base`} className={field} value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} />
          </div>
          {params.map((name) => (
            <div key={name}>
              <label htmlFor={`${id}-${name}`} className="mb-1 block text-xs text-base-300">
                {name}
              </label>
              <input
                id={`${id}-${name}`}
                className={field}
                value={values[name] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [name]: e.target.value }))}
              />
            </div>
          ))}
          <div>
            <label htmlFor={`${id}-query`} className="mb-1 block text-xs text-base-300">
              Query string (optional)
            </label>
            <input
              id={`${id}-query`}
              className={field}
              placeholder="limit=5&fields=id,name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <p className="break-all font-mono text-xs text-base-300">
            GET {requestUrl || "…"}
          </p>
          {inputError && (
            <p role="alert" className="text-xs text-red-300">
              {inputError}
            </p>
          )}
          <button
            type="submit"
            disabled={!requestUrl || loading}
            className="rounded-md bg-brand-500/15 px-3 py-1.5 text-xs font-semibold text-brand-300 hover:bg-brand-500/25 disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400"
          >
            {loading ? "Sending…" : "Send request"}
          </button>
          <div aria-live="polite">
            {error && (
              <p role="alert" className="text-xs text-red-300">
                {error}
              </p>
            )}
            {response && (
              <div className="space-y-2">
                <p className="font-mono text-xs text-base-200">
                  <span className={response.status < 400 ? "text-brand-300" : "text-red-300"}>
                    {response.status} {response.statusText}
                  </span>{" "}
                  · {response.elapsedMs} ms{response.requestId ? ` · x-request-id ${response.requestId}` : ""}
                </p>
                <pre
                  tabIndex={0}
                  aria-label="Response body"
                  className="code-surface max-h-96 overflow-auto rounded-lg border p-3 text-xs"
                >
                  <code>{response.body || "(empty body)"}</code>
                </pre>
                {response.truncated && <p className="text-xs text-base-300">Response truncated for display.</p>}
              </div>
            )}
          </div>
        </form>
      )}
    </div>
  );
}

export default TryIt;
