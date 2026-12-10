import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { snapToInk } from '../../lib/pdf/ink';

interface Piece {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * The browser paints a selection using the text layer's boxes, which sit a few
 * pixels off the painted glyphs on documents whose font we have to substitute.
 * This repaints the selection from the ink instead. The native highlight inside
 * the text layer is turned off in CSS, so there is only ever one highlight.
 * (SPEC §6.1.5)
 */
export function SelectionInk() {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [sizer, setSizer] = useState<HTMLElement | null>(null);
  const [pieces, setPieces] = useState<Piece[]>([]);

  useEffect(() => {
    setRoot(document.querySelector<HTMLElement>('.reader-scroll'));
    setSizer(document.querySelector<HTMLElement>('.reader-scroll > div'));
  }, []);

  useEffect(() => {
    if (!root) return;
    let frame = 0;

    const paint = () => {
      const selection = window.getSelection();
      if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
        setPieces([]);
        return;
      }

      const range = selection.getRangeAt(0);
      const start = range.startContainer.parentElement;
      if (!start?.closest('.textLayer')) {
        setPieces([]);
        return;
      }

      const scrollRect = root.getBoundingClientRect();
      const next: Piece[] = [];
      const rects = Array.from(range.getClientRects()).filter((rect) => rect.width >= 1 && rect.height >= 1);
      // Reading the canvas back costs a GPU sync; a long drag would feel it.
      // Past a handful of lines the plain boxes are good enough.
      const snap = rects.length <= 8;

      for (const rect of rects) {
        if (rect.width < 1 || rect.height < 1) continue;

        // Which page is this line on, and where is its canvas?
        const page = document
          .elementFromPoint(rect.left + Math.min(8, rect.width / 2), rect.top + rect.height / 2)
          ?.closest('.pdf-page');
        const canvas = page?.querySelector('canvas');
        let left = rect.left - scrollRect.left + root.scrollLeft;
        let width = rect.width;
        let top = rect.top - scrollRect.top + root.scrollTop;
        let height = rect.height;

        if (snap && canvas && canvas instanceof HTMLCanvasElement) {
          const canvasRect = canvas.getBoundingClientRect();
          const snapped = snapToInk(canvas, {
            left: rect.left - canvasRect.left,
            top: rect.top - canvasRect.top,
            width: rect.width,
            height: rect.height,
          });
          if (snapped) {
            left = canvasRect.left + snapped.left - scrollRect.left + root.scrollLeft;
            width = snapped.width;
            top = canvasRect.top + snapped.top - scrollRect.top + root.scrollTop;
            height = snapped.height;
          }
        }

        next.push({ left, top, width, height });
      }

      setPieces(next);
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(paint);
    };

    document.addEventListener('selectionchange', schedule);
    root.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('selectionchange', schedule);
      root.removeEventListener('scroll', schedule);
    };
  }, [root]);

  if (!root || !sizer || pieces.length === 0) return null;

  return createPortal(
    <div className="pointer-events-none absolute inset-0 z-[2]">
      {pieces.map((piece, index) => (
        <span
          key={index}
          className="absolute rounded-[2px] bg-primary/22 mix-blend-multiply"
          style={{ left: piece.left, top: piece.top, width: piece.width, height: piece.height }}
        />
      ))}
    </div>,
    sizer
  );
}
