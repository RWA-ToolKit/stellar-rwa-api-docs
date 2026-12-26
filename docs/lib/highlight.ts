/**
 * Split text into plain and matched segments for highlighting query terms in
 * search result snippets (#918). Matching is case-insensitive; terms shorter
 * than two characters are ignored so a stray letter doesn't light up every word.
 */
export interface HighlightSegment {
  text: string;
  match: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function highlightSegments(text: string, query: string): HighlightSegment[] {
  if (!text) return [];
  const terms = [...new Set(query.toLowerCase().split(/\s+/).filter((t) => t.length >= 2))]
    // Longest first so "rate-limit" wins over "rate" at the same position.
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);
  if (terms.length === 0) return [{ text, match: false }];

  const pattern = new RegExp(`(${terms.join("|")})`, "gi");
  const segments: HighlightSegment[] = [];
  let last = 0;
  for (const m of text.matchAll(pattern)) {
    const start = m.index ?? 0;
    if (start > last) segments.push({ text: text.slice(last, start), match: false });
    segments.push({ text: m[0], match: true });
    last = start + m[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last), match: false });
  return segments;
}
