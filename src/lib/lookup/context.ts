/**
 * Reconstructs readable text from the pdf.js text layer.
 *
 * The layer is a flat list of absolutely positioned spans, so "line" and
 * "paragraph" have to be recovered from geometry. Reading order is DOM order,
 * which pdf.js guarantees, so we only need vertical gaps.
 *
 * All of this is best-effort: any failure degrades to "no context", never to a
 * broken selection. (SPEC §6.1.5)
 */

export interface PageText {
  text: string;
  paragraphs: Array<{ start: number; end: number }>;
  spans: Array<{ el: HTMLElement; start: number; end: number }>;
}

interface LineBox {
  top: number;
  bottom: number;
  items: Array<{ el: HTMLElement; text: string; left: number; right: number }>;
}

export function readPageText(root: HTMLElement): PageText {
  const empty: PageText = { text: '', paragraphs: [], spans: [] };
  // Term marks are spans *inside* a text-layer span — including them would
  // duplicate the text and corrupt every offset. (SPEC §6.1.5)
  const elements = Array.from(root.querySelectorAll<HTMLElement>('.textLayer span')).filter(
    (el) => !el.closest('.term-mark')
  );
  if (elements.length === 0) return empty;

  const lines: LineBox[] = [];

  for (const el of elements) {
    const text = el.textContent ?? '';
    if (!text.trim()) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;

    let line = lines[lines.length - 1];
    if (!line || Math.abs(rect.top - line.top) > Math.max(2, rect.height * 0.4)) {
      line = { top: rect.top, bottom: rect.bottom, items: [] };
      lines.push(line);
    }
    line.bottom = Math.max(line.bottom, rect.bottom);
    line.items.push({ el, text, left: rect.left, right: rect.right });
  }

  if (lines.length === 0) return empty;

  const charParts: string[] = [];
  const spans: PageText['spans'] = [];
  const paragraphs: PageText['paragraphs'] = [];
  let cursor = 0;
  let paragraphStart = 0;
  let previousBottom = lines[0].top;

  lines.forEach((line, lineIndex) => {
    const height = Math.max(1, line.bottom - line.top);
    const paragraphBreak = lineIndex > 0 && line.top - previousBottom > height * 0.55;

    if (lineIndex > 0) {
      if (paragraphBreak) {
        paragraphs.push({ start: paragraphStart, end: cursor });
        charParts.push('\n\n');
        cursor += 2;
        paragraphStart = cursor;
      } else {
        charParts.push('\n');
        cursor += 1;
      }
    }

    line.items.forEach((item, itemIndex) => {
      if (itemIndex > 0) {
        const previous = line.items[itemIndex - 1];
        const gap = item.left - previous.right;
        if (gap > height * 0.22) {
          charParts.push(' ');
          cursor += 1;
        }
      }
      spans.push({ el: item.el, start: cursor, end: cursor + item.text.length });
      charParts.push(item.text);
      cursor += item.text.length;
    });

    previousBottom = line.bottom;
  });

  paragraphs.push({ start: paragraphStart, end: cursor });
  return { text: charParts.join(''), paragraphs, spans };
}

/** Character offset of a DOM position inside readPageText().text */
export function offsetFromNode(page: PageText, node: Node, offset: number): number | null {
  const element = node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
  if (!element) return null;

  const span = page.spans.find((entry) => entry.el === element || entry.el.contains(element));
  if (!span) return null;

  try {
    const range = document.createRange();
    range.setStart(span.el, 0);
    range.setEnd(node, offset);
    return span.start + Math.min(range.toString().length, span.end - span.start);
  } catch {
    return null;
  }
}

const ABBREVIATION = /\b(e\.g|i\.e|et al|Fig|Figs|Eq|Eqs|Ref|Refs|vs|cf|Sec|Secs|No|pp|Ch|Tab|approx|resp)\.$/i;

function isBoundary(text: string, index: number): boolean {
  const char = text[index];
  if (!'.!?。！？'.includes(char)) return false;
  if (char === '。' || char === '！' || char === '？') return true;

  const before = text[index - 1];
  const after = text[index + 1];
  if (/\d/.test(before ?? '') && /\d/.test(after ?? '')) return false;
  if (after && !/\s/.test(after)) return false;
  const head = text.slice(Math.max(0, index - 12), index + 1);
  if (ABBREVIATION.test(head)) return false;
  return true;
}

export function sentenceAt(text: string, index: number, max = 420): { start: number; end: number; value: string } {
  let start = 0;
  for (let i = Math.min(index, text.length) - 1; i >= 0; i -= 1) {
    if (isBoundary(text, i)) {
      start = i + 1;
      break;
    }
    if (index - i > max) {
      start = i;
      break;
    }
  }

  let end = text.length;
  for (let i = Math.min(index, text.length); i < text.length; i += 1) {
    if (isBoundary(text, i)) {
      end = i + 1;
      break;
    }
    if (i - index > max) {
      end = i;
      break;
    }
  }

  const value = text.slice(start, end).replace(/\s+/g, ' ').trim();
  return { start, end, value };
}

export function paragraphAt(page: PageText, index: number, max = 1200): string {
  const hit = page.paragraphs.find((p) => index >= p.start && index <= p.end);
  if (!hit) return '';

  let value = page.text.slice(hit.start, hit.end).replace(/[ \t]+/g, ' ').trim();
  if (value.length <= max) return value;

  // Keep the sentence of interest in view when trimming a long paragraph.
  const localIndex = Math.max(0, index - hit.start);
  const from = Math.max(0, Math.min(localIndex - max * 0.6, value.length - max));
  value = value.slice(Math.floor(from), Math.floor(from) + max);
  const firstBreak = value.indexOf('\n');
  if (firstBreak > 0 && firstBreak < 120) value = value.slice(firstBreak + 1);
  const lastBreak = value.lastIndexOf('\n');
  if (lastBreak > value.length - 160) value = value.slice(0, lastBreak);
  return value.trim();
}

export function countWords(value: string): number {
  return value.split(/\s+/).filter(Boolean).length;
}
