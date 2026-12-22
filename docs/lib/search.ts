import searchIndexData from "./search-index.json";
import { FLAT_NAV } from "@/components/nav";

export interface SearchResult {
  title: string;
  href: string;
  section: string;
  excerpt: string;
}

export interface SearchDocument {
  id: string;
  title: string;
  pageTitle: string;
  href: string;
  section: string;
  description: string;
  content: string;
}
const PAGES = FLAT_NAV;

const DOCUMENTS: SearchDocument[] = searchIndexData as SearchDocument[];

/**
 * Typo tolerance (#926). A query term that appears nowhere in the corpus is
 * replaced by the corpus words within a small edit distance of it, so
 * "complaince" finds "compliance". Terms that already match exactly are left
 * alone, which keeps exact searches as precise as before.
 */
const MIN_FUZZY_LENGTH = 4;
const MAX_CORRECTIONS = 5;

/** One edit for 4–7 characters, two from 8; shorter terms must match exactly. */
export function maxTypoDistance(term: string): number {
  if (term.length < MIN_FUZZY_LENGTH) return 0;
  return term.length >= 8 ? 2 : 1;
}

/**
 * Optimal string alignment distance (Levenshtein plus adjacent transposition),
 * giving up early once it exceeds `max`. Returns max + 1 when it is further.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let value = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        value = Math.min(value, prevPrev[j - 2] + 1);
      }
      row.push(value);
      if (value < rowMin) rowMin = value;
    }
    if (rowMin > max) return max + 1;
    prevPrev = prev;
    prev = row;
  }
  return prev[b.length];
}

let vocabulary: string[] | null = null;
let corpus: string | null = null;

function searchableText(doc: SearchDocument): string {
  return `${doc.title} ${doc.pageTitle} ${doc.description || ""} ${doc.content}`.toLowerCase();
}

function getCorpus(): string {
  corpus ??= DOCUMENTS.map(searchableText).join("\n");
  return corpus;
}

function getVocabulary(): string[] {
  if (!vocabulary) {
    const words = new Set<string>();
    for (const word of getCorpus().split(/[^a-z0-9_]+/)) {
      if (word.length >= MIN_FUZZY_LENGTH - 1) words.add(word);
    }
    vocabulary = [...words];
  }
  return vocabulary;
}

/**
 * Corpus words closest to `term`, nearest first, or [] when the term already
 * occurs somewhere or is too short to correct safely.
 */
export function corrections(term: string): string[] {
  const max = maxTypoDistance(term);
  if (max === 0 || getCorpus().includes(term)) return [];
  const found: { word: string; distance: number }[] = [];
  for (const word of getVocabulary()) {
    const distance = editDistance(term, word, max);
    if (distance <= max) found.push({ word, distance });
  }
  found.sort((x, y) => x.distance - y.distance || x.word.localeCompare(y.word));
  return found.slice(0, MAX_CORRECTIONS).map((f) => f.word);
}

/**
 * Extracts a contextual snippet around matching query terms in content,
 * trimmed cleanly at word boundaries with ellipsis.
 */
function extractSnippet(content: string, queryTerms: string[], fullQuery: string): string {
  if (!content) return "";

  const contentLower = content.toLowerCase();

  // Try finding exact full query first
  let matchIndex = contentLower.indexOf(fullQuery.toLowerCase());

  // Otherwise find the first matching term
  if (matchIndex === -1) {
    for (const term of queryTerms) {
      const idx = contentLower.indexOf(term);
      if (idx !== -1) {
        matchIndex = idx;
        break;
      }
    }
  }

  if (matchIndex === -1) {
    const snippet = content.slice(0, 140).trim();
    return snippet.length < content.length ? `${snippet}...` : snippet;
  }

  // Extract window around matchIndex
  const start = Math.max(0, matchIndex - 50);
  const end = Math.min(content.length, matchIndex + fullQuery.length + 90);

  let snippet = content.slice(start, end).trim();

  // Trim to nearest word boundaries
  if (start > 0) {
    const firstSpace = snippet.indexOf(" ");
    if (firstSpace !== -1 && firstSpace < 20) {
      snippet = snippet.slice(firstSpace + 1);
    }
    snippet = "..." + snippet;
  }

  if (end < content.length) {
    const lastSpace = snippet.lastIndexOf(" ");
    if (lastSpace !== -1 && lastSpace > snippet.length - 20) {
      snippet = snippet.slice(0, lastSpace);
    }
    snippet = snippet + "...";
  }

  return snippet;
}

/**
 * Client-side documentation search matching titles, descriptions, and body content.
 */
export function search(query: string): SearchResult[] {
  if (!query || !query.trim()) return [];

  const rawQuery = query.trim();
  const normalizedQuery = rawQuery.toLowerCase();
  const terms = normalizedQuery.split(/\s+/).filter(Boolean);

  if (terms.length === 0) return [];

  // Each term matches itself, or failing that its typo corrections (#926).
  const termAlternatives = terms.map((term) => {
    const fixes = corrections(term);
    return fixes.length > 0
      ? { words: fixes, fuzzy: true }
      : { words: [term], fuzzy: false };
  });
  const snippetTerms = termAlternatives.flatMap((alt) => alt.words);

  const scoredResults: { doc: SearchDocument; score: number }[] = [];

  for (const doc of DOCUMENTS) {
    const titleLower = doc.title.toLowerCase();
    const pageTitleLower = doc.pageTitle.toLowerCase();
    const contentLower = doc.content.toLowerCase();
    const descLower = (doc.description || "").toLowerCase();

    let score = 0;
    let termsMatched = 0;

    // Check full query match
    if (titleLower === normalizedQuery) {
      score += 200;
    } else if (titleLower.includes(normalizedQuery)) {
      score += 100;
    }

    if (descLower.includes(normalizedQuery)) {
      score += 40;
    }

    if (contentLower.includes(normalizedQuery)) {
      score += 50;
    }

    // Check individual terms
    for (const { words, fuzzy } of termAlternatives) {
      let termMatched = false;
      // A corrected term scores half as much as an exact one.
      const weight = fuzzy ? 0.5 : 1;
      const term =
        words.find(
          (w) =>
            titleLower.includes(w) ||
            pageTitleLower.includes(w) ||
            descLower.includes(w) ||
            contentLower.includes(w),
        ) ?? words[0];

      if (titleLower.includes(term)) {
        score += 30 * weight;
        termMatched = true;
      }
      if (pageTitleLower.includes(term)) {
        score += 20 * weight;
        termMatched = true;
      }
      if (descLower.includes(term)) {
        score += 15 * weight;
        termMatched = true;
      }

      // Check occurrences in content
      if (contentLower.includes(term)) {
        termMatched = true;
        let count = 0;
        let pos = 0;
        while ((pos = contentLower.indexOf(term, pos)) !== -1 && count < 5) {
          count++;
          pos += term.length;
        }
        score += count * 6 * weight;
      }

      if (termMatched) {
        termsMatched++;
      }
    }

    if (terms.length > 1) {
      if (termsMatched === terms.length) {
        score += 40;
      } else if (termsMatched === 0) {
        continue;
      } else {
        score = score * (termsMatched / terms.length);
      }
    } else if (termsMatched === 0) {
      continue;
    }

    if (score > 0) {
      scoredResults.push({ doc, score });
    }
  }

  scoredResults.sort((a, b) => b.score - a.score);

  // Group/diversify results: at most 2 results from the same page
  const pageCounts = new Map<string, number>();
  const finalResults: SearchResult[] = [];

  for (const { doc } of scoredResults) {
    const count = pageCounts.get(doc.pageTitle) || 0;
    if (count >= 2) continue;
    pageCounts.set(doc.pageTitle, count + 1);

    const excerpt =
      extractSnippet(doc.content, snippetTerms, rawQuery) ||
      doc.description ||
      "";

    finalResults.push({
      title: doc.title,
      href: doc.href,
      section: doc.section,
      excerpt,
    });

    if (finalResults.length >= 8) break;
  }

  return finalResults;
}

/**
 * Returns all unique documentation pages.
 */
export function getAllPages(): SearchResult[] {
  return PAGES.flatMap((page) => {
    const document = DOCUMENTS.find((doc) => doc.href === page.href);
    if (!document) return [];

    return [{
      title: page.title,
      href: page.href,
      section: document.section,
      excerpt: document.description || "",
    }];
  });
}
