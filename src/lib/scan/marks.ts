import type { ScanItem } from '../lookup/parseScan';
import { snapToInk } from '../pdf/ink';

const escapeRegExp = (value: string) => value.replace(/[.*+?^\${}()|[\]\\]/g, '\\$&');

function patternFor(term: string): RegExp {
  const parts = term.trim().split(/\s+/).map(escapeRegExp);
  return new RegExp('(^|[^\\p{L}\\p{N}])(' + parts.join('[\\s\\u00ad-]*') + ')(?![\\p{L}\\p{N}])', 'giu');
}

/**
 * Wraps scanned terms inside the pdf.js text layer. Wrapping only adds inline
 * elements inside existing spans, so glyph positions — and the selection
 * alignment fixed earlier — stay untouched. (SPEC §6.1.5)
 */
export function applyMarks(
  container: HTMLElement,
  items: ScanItem[],
  knownKeys: Set<string>,
  canvas?: HTMLCanvasElement | null
) {
  if (items.length === 0) return;

  const textNodes: Text[] = [];
  const marks: HTMLElement[] = [];
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node as Text;
    if (text.parentElement?.closest('.term-mark')) continue;
    if (text.nodeValue && text.nodeValue.trim()) textNodes.push(text);
  }

  for (const node of textNodes) {
    const value = node.nodeValue ?? '';
    const matches: Array<{ start: number; end: number; term: string; gloss: string }> = [];

    for (const item of items) {
      patternFor(item.term).lastIndex = 0;
      const regex = patternFor(item.term);
      let match: RegExpExecArray | null;
      while ((match = regex.exec(value)) !== null) {
        const prefix = match[1] ?? '';
        const start = match.index + prefix.length;
        const end = start + (match[2]?.length ?? 0);
        if (end <= start) continue;
        if (matches.some((hit) => start < hit.end && end > hit.start)) continue;
        matches.push({ start, end, term: match[2] ?? item.term, gloss: item.gloss });
      }
    }

    if (matches.length === 0) continue;

    // Replace from the end so earlier offsets stay valid.
    matches.sort((a, b) => b.start - a.start);
    for (const hit of matches) {
      try {
        const range = document.createRange();
        range.setStart(node, hit.start);
        range.setEnd(node, hit.end);
        const wrapper = document.createElement('span');
        wrapper.className = 'term-mark';
        wrapper.dataset.term = hit.term;
        wrapper.dataset.gloss = hit.gloss;
        if (knownKeys.has(hit.term.toLocaleLowerCase())) wrapper.dataset.known = '1';
        range.surroundContents(wrapper);
        marks.push(wrapper);
      } catch {
        /* a split node or a selection edge — skip this hit */
      }
    }
  }

  paintUnderlines(container, canvas, marks);
}

/**
 * Draws the underline on an overlay that sits on top of the canvas, snapped to
 * the ink. Doing it with text-decoration would inherit the text layer's box,
 * which is a few pixels off for the words in the middle of a line.
 */
function paintUnderlines(container: HTMLElement, canvas: HTMLCanvasElement | null | undefined, marks: HTMLElement[]) {
  const layer = container;
  if (!canvas || marks.length === 0) return;

  const canvasRect = canvas.getBoundingClientRect();
  let overlay = layer.querySelector<HTMLElement>(':scope > .ink-underlines');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.className = 'ink-underlines';
    layer.appendChild(overlay);
  }
  overlay.replaceChildren();

  for (const mark of marks) {
    const box = mark.getBoundingClientRect();
    const snapped = snapToInk(canvas, {
      left: box.left - canvasRect.left,
      top: box.top - canvasRect.top,
      width: box.width,
      height: box.height,
    });
    if (!snapped) continue;

    mark.dataset.inked = '1';
    const line = document.createElement('span');
    line.className = 'ink-underline';
    if (mark.dataset.known === '1') line.dataset.known = '1';
    line.style.left = snapped.left + 'px';
    line.style.width = snapped.width + 'px';
    line.style.top = box.bottom - canvasRect.top + 2 + 'px';
    overlay.appendChild(line);
  }
}

export function clearMarks(container: HTMLElement) {
  const marks = container.querySelectorAll('.term-mark');
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    parent.removeChild(mark);
    parent.normalize();
  });
}
