export interface ScanItem {
  term: string;
  gloss: string;
  confidence: number;
}

/**
 * Models sometimes wrap JSON in a code fence or add a sentence before it.
 * Pull out the first array that parses and drop anything that fails the
 * strictness rules from the prompt. (SPEC §6.1.2)
 */
export function parseScan(raw: string, max = 10): ScanItem[] {
  const start = raw.indexOf('[');
  const end = raw.lastIndexOf(']');
  if (start < 0 || end <= start) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const seen = new Set<string>();
  const items: ScanItem[] = [];

  for (const entry of parsed) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;
    const term = typeof record.term === 'string' ? record.term.trim() : '';
    const gloss = typeof record.gloss === 'string' ? record.gloss.trim() : '';
    const confidence = typeof record.confidence === 'number' ? record.confidence : 0.7;

    if (!term || !gloss) continue;
    if (term.length > 40) continue;
    if (!/[\p{L}]/u.test(term)) continue;
    if (term.replace(/[^\p{L}]/gu, '').length < 2) continue;
    if (confidence < 0.6) continue;

    const key = term.toLocaleLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({ term, gloss, confidence });
    if (items.length >= max) break;
  }

  return items;
}
