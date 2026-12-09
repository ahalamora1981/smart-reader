import { GlobalWorkerOptions, getDocument } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = workerUrl;

export interface PdfInspection {
  pageCount: number;
  title?: string;
  coverDataUrl?: string;
  hasTextLayer: boolean;
}

const COVER_WIDTH = 480;

function cleanTitle(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const title = value.replace(/\s+/g, ' ').trim();
  if (title.length < 3 || title.length > 200) return undefined;
  if (/^(untitled|microsoft word|document\d*)$/i.test(title)) return undefined;
  return title;
}

/**
 * Reads page count / metadata and renders a cover thumbnail.
 * pdf.js transfers the buffer it is given, so we hand it a copy and keep the
 * original intact for IndexedDB. (See SPEC §6.10.1)
 */
export async function inspectPdf(buffer: ArrayBuffer): Promise<PdfInspection> {
  const loadingTask = getDocument({ data: buffer.slice(0) });
  try {
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);

    let hasTextLayer = false;
    try {
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join('')
        .trim();
      hasTextLayer = text.length >= 50;
    } catch {
      hasTextLayer = false;
    }

    let coverDataUrl: string | undefined;
    try {
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: COVER_WIDTH / base.width });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const context = canvas.getContext('2d');
      if (context) {
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: context, canvas, viewport }).promise;
        coverDataUrl = canvas.toDataURL('image/jpeg', 0.82);
      }
    } catch {
      coverDataUrl = undefined;
    }

    const metadata = await pdf.getMetadata().catch(() => null);
    const info = (metadata?.info ?? {}) as { Title?: unknown };

    return {
      pageCount: pdf.numPages,
      title: cleanTitle(info.Title),
      coverDataUrl,
      hasTextLayer,
    };
  } finally {
    await loadingTask.destroy().catch(() => {});
  }
}
