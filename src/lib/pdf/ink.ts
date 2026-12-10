/**
 * The text layer is invisible text set in a *substitute* font: pdf.js can only
 * match each line's total width, so individual words sit a few pixels off the
 * glyphs painted on the canvas — differently for every word, because the PDF's
 * font and the browser's substitute disagree on individual advances. Nothing in
 * CSS can fix that.
 *
 * What can: the canvas itself. Snap a box to the ink actually drawn under it,
 * and the underline / highlight lands exactly on the letters. (SPEC §6.1.5)
 */

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Snapped {
  left: number;
  width: number;
}

const DARK = 150;
/** Columns closer than this belong to the same word (device px). */
const WORD_GAP = 3;

/**
 * @param canvas the page canvas (CSS px and device px differ by dpr)
 * @param box    the text-layer box, relative to the canvas' top-left corner
 * @returns the ink span, or null when there is nothing to snap to
 */
export function snapToInk(canvas: HTMLCanvasElement, box: Box): Snapped | null {
  const style = canvas.getBoundingClientRect();
  if (!style.width || !style.height) return null;

  const sx = canvas.width / style.width;
  const sy = canvas.height / style.height;

  // Look a little to either side: the box can be off by ~1% of a line, which is
  // a few pixels at this type size.
  const pad = Math.max(8, Math.min(28, box.height * 0.45));
  const x0 = Math.max(0, Math.floor((box.left - pad) * sx));
  const x1 = Math.min(canvas.width, Math.ceil((box.left + box.width + pad) * sx));
  const y0 = Math.max(0, Math.floor(box.top * sy));
  const y1 = Math.min(canvas.height, Math.ceil((box.top + box.height) * sy));
  if (x1 - x0 < 2 || y1 - y0 < 2) return null;

  let data: ImageData;
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    data = ctx.getImageData(x0, y0, x1 - x0, y1 - y0);
  } catch {
    return null; // tainted canvas — leave the text-layer box alone
  }

  const w = x1 - x0;
  const columns = new Uint8Array(w);
  for (let y = 0; y < data.height; y += 1) {
    const row = y * w * 4;
    for (let x = 0; x < w; x += 1) {
      const i = row + x * 4;
      if ((data.data[i] + data.data[i + 1] + data.data[i + 2]) / 3 < DARK) columns[x] = 1;
    }
  }

  // Word-sized clusters: letters touch within a word, words leave a gap.
  const runs: Array<[number, number]> = [];
  let start = -1;
  let gap = 0;
  for (let x = 0; x < w; x += 1) {
    if (columns[x]) {
      if (start < 0) start = x;
      gap = 0;
    } else if (start >= 0) {
      gap += 1;
      if (gap > WORD_GAP) {
        runs.push([start, x - gap]);
        start = -1;
        gap = 0;
      }
    }
  }
  if (start >= 0) runs.push([start, w - 1]);
  if (runs.length === 0) return null;

  // Every cluster the box covers belongs to the selection — letters inside a
  // word are separated by 2-4 device px, so they arrive as separate runs on
  // some documents and merged on others. Take their union rather than guessing
  // at a single run.
  const wantLeft = Math.max(0, (box.left - x0 / sx) * sx);
  const wantRight = wantLeft + box.width * sx;

  let best: [number, number] | null = null;
  for (const [a, b] of runs) {
    if (b < wantLeft - 2 || a > wantRight + 2) continue;
    best = best ? [Math.min(best[0], a), Math.max(best[1], b)] : [a, b];
  }

  if (!best) {
    // The box missed the ink entirely: fall back to the nearest cluster.
    let bestDistance = Infinity;
    for (const [a, b] of runs) {
      const distance = Math.abs((a + b) / 2 - (wantLeft + wantRight) / 2);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = [a, b];
      }
    }
  }
  if (!best) return null;

  // Punctuation touches the word before it ("SAE)"), so a cluster can be wider
  // than the text it belongs to. Never let the snapped box run away from the
  // text-layer box it replaces.
  const limit = box.width * sx * 1.15;
  if (best[1] - best[0] + 1 > limit) best = [best[0], best[0] + limit];

  return { left: (best[0] + x0) / sx, width: (best[1] - best[0] + 1) / sx };
}
