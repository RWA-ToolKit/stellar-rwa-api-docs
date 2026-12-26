"use client";

import { useState, useRef, useEffect, useId, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { search, type SearchResult } from "@/lib/search";
import { highlightSegments } from "@/lib/highlight";
import searchIndex from "@/lib/search-index.json";

/** Build-time one-line previews, keyed by result href (#918). */
const SNIPPETS: Map<string, string> = new Map(
  (searchIndex as { href: string; snippet?: string }[])
    .filter((doc) => doc.snippet)
    .map((doc) => [doc.href, doc.snippet as string]),
);

/** The preview line for a result: the query-aware excerpt, else the indexed snippet. */
export function previewFor(result: SearchResult): string {
  return result.excerpt || SNIPPETS.get(result.href) || "";
}

/** Snippet text with the query's terms wrapped in <mark>. */
function Highlighted({ text, query }: { text: string; query: string }) {
  const segments = useMemo(() => highlightSegments(text, query), [text, query]);
  return (
    <>
      {segments.map((segment, i) =>
        segment.match ? (
          <mark key={i} className="rounded-sm bg-brand-400/20 px-0.5 text-brand-200">
            {segment.text}
          </mark>
        ) : (
          <span key={i}>{segment.text}</span>
        ),
      )}
    </>
  );
}

/**
 * Client-side full-text documentation search with keyboard shortcuts. Each
 * result shows its page, section and a one-line matched snippet.
 */
export function Search() {
  // The sidebar renders twice (desktop + mobile drawer): keep ids unique.
  const idPrefix = useId();
  const listId = `${idPrefix}-search-results`;
  const optionId = (index: number) => `${idPrefix}-search-result-${index}`;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    setActiveIndex(-1);
    if (query.trim()) {
      setResults(search(query));
      setIsOpen(true);
    } else {
      setResults([]);
      setIsOpen(false);
    }
  }, [query]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function selectResult(result: SearchResult) {
    setQuery("");
    setIsOpen(false);
    setActiveIndex(-1);
    router.push(result.href);
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!isOpen || results.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? results.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      if (activeIndex >= 0 && activeIndex < results.length) {
        e.preventDefault();
        selectResult(results[activeIndex]);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  }

  const showEmptyState = isOpen && query.trim().length > 0 && results.length === 0;

  return (
    <div className="mb-6">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          placeholder="Search docs..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query && setIsOpen(true)}
          onKeyDown={handleInputKeyDown}
          role="combobox"
          aria-label="Search documentation"
          aria-expanded={isOpen}
          aria-controls={listId}
          aria-activedescendant={activeIndex >= 0 ? optionId(activeIndex) : undefined}
          aria-autocomplete="list"
          className="w-full rounded-lg border border-base-300/40 bg-base-900/60 px-3 py-2 pr-12 text-sm text-base-100 placeholder-base-300 transition-colors focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-400/80"
        />
        {query.length === 0 && (
          <kbd
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-base-300/40 px-1.5 py-0.5 font-mono text-xs text-base-300"
          >
            ⌘K
          </kbd>
        )}
        {isOpen && results.length > 0 && (
          <div className="absolute top-full z-50 mt-2 w-full overflow-hidden rounded-lg border border-base-300/20 bg-base-900 shadow-lg">
            <ul id={listId} role="listbox" aria-label="Search suggestions" className="max-h-96 overflow-y-auto py-1">
              {results.map((result, index) => (
                <li key={`${result.href}-${index}`} id={optionId(index)} role="option" aria-selected={index === activeIndex}>
                  <Link
                    href={result.href}
                    onClick={() => {
                      setQuery("");
                      setIsOpen(false);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={`block px-3 py-2 text-sm transition-colors hover:bg-base-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-400 ${
                      index === activeIndex ? "bg-base-800 text-brand-300" : ""
                    }`}
                  >
                    <div className="font-medium text-base-100">{result.title}</div>
                    <div className="text-xs text-base-300">{result.section}</div>
                    {previewFor(result) && (
                      <div data-testid="search-snippet" className="mt-1 line-clamp-2 text-xs text-base-200">
                        <Highlighted text={previewFor(result)} query={query} />
                      </div>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        {showEmptyState && (
          <div className="absolute top-full z-50 mt-2 w-full overflow-hidden rounded-lg border border-base-300/20 bg-base-900 shadow-lg">
            <p className="px-3 py-4 text-center text-sm text-base-200">
              No results for &ldquo;{query}&rdquo;.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Search;
