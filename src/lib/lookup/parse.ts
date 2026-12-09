import type { ExplainSections } from '../../types/models';

const MARKER = /^##([A-Z]+)##\s?(.*)$/;

export interface ParsedExplain {
  sections: ExplainSections;
  whyQuote?: string;
  whyNote?: string;
  hasMarkers: boolean;
}

const QUOTE_LEAD = /^\s*[“"«『]([\s\S]{3,320}?)[”"»』]\s*(?:[—–-]{1,2}\s*)?([\s\S]*)$/u;

function splitWhy(value: string): { quote?: string; note?: string } {
  const match = value.match(QUOTE_LEAD);
  if (!match) return { note: value.trim() || undefined };
  const note = match[2]?.trim();
  return { quote: match[1].trim(), note: note || undefined };
}

/**
 * Parses the marker protocol on the accumulated raw text. Anything before the
 * first marker is treated as HERE; a reply with no markers degrades to plain
 * text rather than rendering an empty card. (SPEC §7.2)
 */
export function parseExplain(raw: string): ParsedExplain {
  const sections: ExplainSections = { points: [], rel: [], items: [] };
  const lines = raw.split(/\r?\n/);
  const entries: Array<{ marker: string; lines: string[] }> = [];
  let hasMarkers = false;

  for (const line of lines) {
    const match = line.match(MARKER);
    if (match) {
      hasMarkers = true;
      entries.push({ marker: match[1], lines: match[2] ? [match[2]] : [] });
    } else if (entries.length > 0) {
      entries[entries.length - 1].lines.push(line);
    } else if (line.trim()) {
      entries.push({ marker: 'HERE', lines: [line] });
    }
  }

  let whyQuote: string | undefined;
  let whyNote: string | undefined;

  for (const entry of entries) {
    const value = entry.lines.join('\n').trim();
    if (!value) continue;

    switch (entry.marker) {
      case 'TERM': {
        // Models often write "SPAD (single-photon avalanche diode)" instead of
        // the "|" separator; accept both so the header stays clean.
        const pipe = value.split('|');
        let name = (pipe[0] ?? '').trim();
        let expansion = pipe[1]?.trim() || undefined;
        if (!expansion) {
          const paren = name.match(/^(.*?)s*[（(]([^()（）]{2,80})[)）]s*$/);
          if (paren) {
            name = paren[1].trim();
            expansion = paren[2].trim();
          }
        }
        sections.term = {
          name: name || sections.term?.name || '',
          expansion: expansion || undefined,
        };
        break;
      }
      case 'HERE':
        sections.here = sections.here ? sections.here + '\n' + value : value;
        break;
      case 'WHY': {
        sections.why = value;
        const split = splitWhy(value);
        whyQuote = split.quote;
        whyNote = split.note;
        break;
      }
      case 'POINT':
        sections.points.push(value);
        break;
      case 'REL':
        sections.rel.push(
          ...value
            .split(/[,，、/]/)
            .map((item) => item.trim())
            .filter(Boolean)
        );
        break;
      case 'ITEM': {
        const [term, gloss] = value.split('|');
        if (term?.trim()) sections.items.push({ term: term.trim(), gloss: (gloss ?? '').trim() });
        break;
      }
      case 'MECH':
        sections.mech = value;
        break;
      case 'ANALOGY':
        sections.analogy = value;
        break;
      case 'ALT':
        sections.alt = value;
        break;
      case 'NOTERM':
        sections.noterm = value;
        break;
      case 'UNSURE':
        sections.unsure = value;
        break;
      case 'CORRECTION':
        sections.correction = value;
        break;
      case 'OVERVIEW':
        sections.overview = value;
        break;
      default:
        break;
    }
  }

  sections.rel = Array.from(new Set(sections.rel)).slice(0, 4);
  sections.points = sections.points.slice(0, 5);

  if (!hasMarkers && raw.trim()) {
    sections.here = raw.trim();
    sections.degraded = true;
  }

  return { sections, whyQuote, whyNote, hasMarkers };
}

/** Quote grounding check: does the cited text really appear in the passage? */
export function quoteIsGrounded(quote: string | undefined, passage: string): boolean {
  if (!quote) return false;
  const clean = (value: string) =>
    value
      .toLocaleLowerCase()
      .replace(/[“”"'‘’…—–]/g, '')
      .replace(/\s+/g, '')
      .trim();
  const needle = clean(quote);
  if (!needle) return false;
  if (clean(passage).includes(needle)) return true;
  if (needle.length >= 18) {
    const head = needle.slice(0, Math.max(18, Math.floor(needle.length * 0.7)));
    return clean(passage).includes(head);
  }
  return false;
}
