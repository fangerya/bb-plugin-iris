// Text helpers the README's atlas and its tiles share. No Node imports: the stage page bundles this too.

/**
 * The summary's first sentence; a long one ends at its first semicolon. Only punctuation outside
 * parentheses counts, so "(CSV, JSON, SQL; 10,000+ rows)" and "(, and . keys)" stay whole. A colon
 * stays, so "A test run: counts, failures first" keeps what follows it.
 */
export function firstSentence(s: string): string {
  let depth = 0;
  let end = s.length;
  let semicolon = -1;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(") depth++;
    else if (c === ")") depth = Math.max(0, depth - 1);
    else if (depth === 0 && c === ";" && semicolon < 0) semicolon = i;
    else if (depth === 0 && c === "." && (i + 1 === s.length || /\s/.test(s[i + 1]))) {
      end = i + 1;
      break;
    }
  }
  const out = s.slice(0, end);
  return out.length > 150 && semicolon >= 0 && semicolon < end ? `${s.slice(0, semicolon)}.` : out;
}
