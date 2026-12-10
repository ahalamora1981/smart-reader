import { useEffect, useRef, useState } from 'react';
import { TextLayer } from 'pdfjs-dist';
import type { PDFPageProxy } from 'pdfjs-dist';
import { getPdf, type PageSize } from '../../lib/pdf/pdfSession';
import { useSettings } from '../../lib/store/settings';
import { useScan } from '../../lib/store/scan';
import { applyMarks, clearMarks } from '../../lib/scan/marks';
import { useTerms } from '../../lib/store/terms';

interface Props {
  docId: string;
  pageNo: number;
  scale: number;
  onSize?: (size: PageSize) => void;
}


/**
 * pdf.js fits each run to its advance width with `--scale-x`, measured against
 * a canvas font. When that measurement disagrees with how the browser actually
 * lays the text out (observed: ~7% on justified lines), the transparent text
 * drifts away from the painted glyphs and the selection highlight misses its
 * word. Recomputing the factor from the real layout box makes the two agree.
 */
type TextItems = Awaited<ReturnType<PDFPageProxy['getTextContent']>>;

function alignTextLayer(layer: TextLayer, content: TextItems, scale: number) {
  const divs = layer.textDivs as HTMLElement[] | undefined;
  if (!divs?.length) return;

  // pdf.js emits one div per text item, *including* whitespace-only runs
  // (hasText = str !== ''). Skipping whitespace here would shift every later
  // div onto the wrong item, so each line would get a neighbour's squeeze and
  // drift away from the painted glyphs mid-line. Pair them 1:1, and resync by
  // text if the two ever fall out of step.
  let cursor = 0;
  for (const item of content.items) {
    if (!('str' in item) || typeof item.str !== 'string') continue;

    let div = divs[cursor];
    if (div && div.textContent !== item.str) {
      const match = divs.findIndex((candidate, index) => index >= cursor && candidate.textContent === item.str);
      if (match >= 0) {
        cursor = match;
        div = divs[cursor];
      }
    }
    cursor += 1;

    if (!div || item.str === '' || !item.width) continue;

    const natural = div.offsetWidth;
    const target = item.width * scale;
    if (natural <= 0 || target <= 0) continue;

    const delta = target - natural;
    // Only correct real disagreements; leave near-identical runs alone.
    if (Math.abs(delta) < 1) continue;

    // Compensate with tracking, not by squeezing the glyphs. A PDF whose text
    // is condensed by letter spacing keeps its glyph widths; scaling the whole
    // run shrinks the glyphs too, so the two ends of a line land correctly but
    // every word in between drifts. (SPEC §6.1.5)
    const chars = div.textContent?.length ?? 0;
    if (chars > 1) {
      div.style.letterSpacing = (delta / chars).toFixed(3) + 'px';
      div.style.setProperty('--scale-x', '1');
    } else {
      div.style.setProperty('--scale-x', (target / natural).toFixed(5));
    }
  }
}

export function PdfPageCanvas({ docId, pageNo, scale, onSize }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const tint = useSettings((s) => s.pdfTint);
  const scanEnabled = useSettings((s) => s.scanEnabled);
  const pageState = useScan((s) => s.pages[docId + ':' + pageNo]);
  const knownTerms = useTerms((s) => s.byDoc[docId]);
  const [renderToken, setRenderToken] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let renderTask: { cancel: () => void } | null = null;

    (async () => {
      const pdf = await getPdf(docId);
      if (cancelled) return;
      const page: PDFPageProxy = await pdf.getPage(pageNo);
      if (cancelled) return;

      const base = page.getViewport({ scale: 1 });
      onSize?.({ w: base.width, h: base.height });

      const viewport = page.getViewport({ scale });
      const canvas = canvasRef.current;
      const context = canvas?.getContext('2d');
      if (!canvas || !context) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(viewport.width * dpr));
      canvas.height = Math.max(1, Math.floor(viewport.height * dpr));
      canvas.style.width = viewport.width + 'px';
      canvas.style.height = viewport.height + 'px';

      const task = page.render({
        canvasContext: context,
        canvas,
        viewport,
        transform: dpr === 1 ? undefined : [dpr, 0, 0, dpr, 0, 0],
      });
      renderTask = task;
      try {
        await task.promise;
      } catch (error) {
        // Rendering is cancellable; a cancelled task is not a failure.
        if (!cancelled) console.warn('[pdf] render failed', pageNo, error);
        return;
      }
      if (cancelled) return;

      const container = textRef.current;
      if (!container) return;
      container.replaceChildren();

      // Trust the box the canvas actually occupies, not the viewport we asked
      // for: a quick zoom can finish the canvas render of one pass and the text
      // layer of another, and a text layer built for a 2.29 scale held inside a
      // 2.22 box drifts ~3% to the right by the end of a line — which is
      // exactly what a misplaced underline looks like.
      const actualScale = canvas.getBoundingClientRect().width / base.width || viewport.scale;
      container.style.setProperty('--total-scale-factor', String(actualScale));
      try {
        const content = await page.getTextContent();
        if (cancelled) return;
        const layer = new TextLayer({ textContentSource: content, container, viewport });
        await layer.render();
        if (cancelled) return;
        alignTextLayer(layer, content, actualScale);

        setRenderToken((token) => token + 1);
      } catch (error) {
        if (!cancelled) console.warn('[pdf] text layer failed', pageNo, error);
      }
    })().catch((error) => {
      if (!cancelled) console.warn('[pdf] page load failed', pageNo, error);
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [docId, pageNo, scale, onSize]);

  // Re-apply term marks whenever the layer is rebuilt or a scan lands.
  useEffect(() => {
    const container = textRef.current;
    if (!container || renderToken === 0) return;
    let cancelled = false;

    clearMarks(container);
    if (cancelled) return;

    // Words you looked up keep a solid underline and their saved definition,
    // even on pages the scan never covered. (SPEC §6.1.4)
    const known = knownTerms ?? [];
    const knownKeys = new Set(known.map((entry) => entry.key));
    const knownItems = known.map((entry) => ({
      term: entry.term,
      gloss: entry.gloss ?? entry.definition,
      confidence: 1,
    }));
    const scanned = scanEnabled && pageState?.status === 'ready' ? pageState.items : [];
    const items = [...knownItems, ...scanned.filter((item) => !knownKeys.has(item.term.toLocaleLowerCase()))];

    if (items.length > 0) applyMarks(container, items, knownKeys, canvasRef.current);

    return () => {
      cancelled = true;
    };
  }, [pageState, renderToken, docId, scanEnabled, knownTerms]);

  return (
    <div className="pdf-page h-full w-full" data-tint={tint ? 'on' : 'off'}>
      <canvas ref={canvasRef} />
      <div ref={textRef} className="textLayer" />
    </div>
  );
}
