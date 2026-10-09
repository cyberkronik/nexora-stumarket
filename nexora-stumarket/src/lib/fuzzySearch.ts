/**
 * Lightweight fuzzy match — no dependency.
 * Returns a score (0 = no match, 1 = perfect substring match, higher = looser).
 */
export function fuzzyScore(haystack: string, needle: string): number {
  if (!needle) return 1;
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase();

  // Exact substring gets the best score
  if (h.includes(n)) {
    // Prefer matches at the start of a word
    const idx = h.indexOf(n);
    const prevChar = idx > 0 ? h[idx - 1] : ' ';
    return prevChar === ' ' ? 1.0 : 0.9;
  }

  // Subsequence match — every char of needle appears in order
  let hi = 0;
  let matches = 0;
  for (const ch of n) {
    const found = h.indexOf(ch, hi);
    if (found === -1) return 0;
    hi = found + 1;
    matches++;
  }
  // Score based on how tight the match is
  return 0.3 + (matches / n.length) * 0.3;
}

export function fuzzyMatch(text: string, query: string, threshold = 0.4): boolean {
  if (!query.trim()) return true;
  // Split query into words — the product must match each word
  const words = query.trim().toLowerCase().split(/\s+/);
  return words.every(w => fuzzyScore(text, w) >= threshold);
}