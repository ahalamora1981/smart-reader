const EDGE = /^[\s,.;:!?"'“”‘’()\[\]{}\/\\—–\-·…。，、；：！？（）【】《》「」]+|[\s,.;:!?"'“”‘’()\[\]{}\/\\—–\-·…。，、；：！？（）【】《》「」]+$/gu;

export interface NormalizedTerm {
  term: string;
  key: string;
  isAcronym: boolean;
}

/**
 * Turns a raw selection into the term we query and cache under. (SPEC §6.1.4)
 * Display keeps the original casing; the key is lower-case for matching.
 */
export function normalizeTerm(raw: string): NormalizedTerm | null {
  let value = raw.replace(/\r/g, '');

  // "coher-\nent" / "coher- ent" are one word split across a line break.
  value = value.replace(/(\p{L})-\s*\n\s*(\p{Ll})/gu, '$1$2');
  value = value.replace(/\s+/g, ' ').trim();
  value = value.replace(EDGE, '');
  value = value.replace(/['’]s$/i, '');
  value = value.replace(/\s+/g, ' ').trim();

  if (!value) return null;
  if (!/[\p{L}\p{N}]/u.test(value)) return null;
  if (value.length > 80) return null;

  return {
    term: value,
    key: value.toLocaleLowerCase(),
    isAcronym: /^[A-Z0-9][A-Z0-9-]{1,11}$/.test(value),
  };
}

/** Long or multi-sentence selections are a passage problem, not a term problem. */
export function isPassageSelection(raw: string): boolean {
  const value = raw.trim();
  if (value.length > 140) return true;
  const sentenceEnds = value.match(/[.!?。！？](\s|$)/g);
  return Boolean(sentenceEnds && sentenceEnds.length >= 2);
}
