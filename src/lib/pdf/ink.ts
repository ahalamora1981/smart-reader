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
  /** Ink bounds, so a line box that is taller than the type cannot push the
   *  underline into the next line. */
  top: number;
  height: number;
  /** Where the letters sit, ignoring descenders. */
  baseline: number;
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

  const wantLeft = (box.left - x0 / sx) * sx;
  const width = box.width * sx;
  const wantRight = wantLeft + width;
  if (wantRight <= 0 || wantLeft >= w) return null;

  // Slide the box over the ink and keep the offset that covers the most of it.
  // Matching the *shape* rather than the extremes is what keeps a word whose
  // text-layer box is shifted right from reaching back into the previous word.
  const slide = Math.min(24, Math.ceil(box.height * 0.9));
  let bestShift = 0;
  let bestScore = -Infinity;
  for (let shift = -slide; shift <= slide; shift += 1) {
    const l = Math.round(wantLeft + shift);
    const r = Math.round(wantRight + shift);
    let inside = 0;
    for (let x = Math.max(0, l); x < Math.min(w, r); x += 1) inside += columns[x];
    // Penalise ink just outside the box, so a neighbouring word cannot win.
    let outside = 0;
    for (let x = Math.max(0, l - 6); x < l; x += 1) outside += columns[x];
    for (let x = r; x < Math.min(w, r + 6); x += 1) outside += columns[x];
    const score = inside - outside * 0.6 - Math.abs(shift) * 0.01;
    if (score > bestScore) {
      bestScore = score;
      bestShift = shift;
    }
  }

  // Trim to the ink the shift landed on, so a box that is a little too wide
  // does not underline the space after the word.
  let first = -1;
  let last = -1;
  const l = Math.round(wantLeft + bestShift);
  const r = Math.round(wantRight + bestShift);
  for (let x = Math.max(0, l); x < Math.min(w, r); x += 1) {
    if (columns[x]) {
      if (first < 0) first = x;
      last = x;
    }
  }
  if (first < 0) return null;

  let inkTop = -1;
  let inkBottom = -1;
  let dense = 0;
  const rowInk = new Uint16Array(data.height);
  for (let y = 0; y < data.height; y += 1) {
    const row = y * w * 4;
    let count = 0;
    for (let x = first; x <= last; x += 1) {
      const i = row + x * 4;
      if ((data.data[i] + data.data[i + 1] + data.data[i + 2]) / 3 < DARK) count += 1;
    }
    if (count > 0) {
      rowInk[y] = count;
      if (inkTop < 0) inkTop = y;
      inkBottom = y;
      if (count > dense) dense = count;
    }
  }
  if (inkTop < 0) return null;

  // The baseline is the last row that still carries most of the letters; rows
  // below it are the odd descender ("g", "p") and must not drag the underline
  // down into the next line.
  let baseline = inkBottom;
  for (let y = inkBottom; y >= inkTop; y -= 1) {
    if (rowInk[y] >= dense * 0.35) {
      baseline = y;
      break;
    }
  }
  const baselineCss = (baseline + y0 + 1) / sy;

  return {
    left: (first + x0) / sx,
    width: (last - first + 1) / sx,
    top: (inkTop + y0) / sy,
    height: (inkBottom - inkTop + 1) / sy,
    baseline: baselineCss,
  };
}
