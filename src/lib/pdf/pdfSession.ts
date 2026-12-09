import {
  GlobalWorkerOptions,
  getDocument,
  type PDFDocumentLoadingTask,
  type PDFDocumentProxy,
} from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getFile } from '../db/docsRepo';

GlobalWorkerOptions.workerSrc = workerUrl;

const ASSETS = '/pdfjs-assets';

interface Session {
  task: PDFDocumentLoadingTask;
  pdf: Promise<PDFDocumentProxy>;
}

const sessions = new Map<string, Promise<Session>>();

async function createSession(docId: string): Promise<Session> {
  const data = await getFile(docId);
  if (!data) throw new Error('file not found in storage');

  const task = getDocument({
    data: new Uint8Array(data),
    cMapUrl: ASSETS + '/cmaps/',
    cMapPacked: true,
    standardFontDataUrl: ASSETS + '/standard_fonts/',
    wasmUrl: ASSETS + '/wasm/',
    iccUrl: ASSETS + '/iccs/',
  });

  return { task, pdf: task.promise };
}

export function getSession(docId: string): Promise<Session> {
  let session = sessions.get(docId);
  if (!session) {
    session = createSession(docId).catch((error) => {
      sessions.delete(docId);
      throw error;
    });
    sessions.set(docId, session);
  }
  return session;
}

export async function getPdf(docId: string): Promise<PDFDocumentProxy> {
  return (await getSession(docId)).pdf;
}

export function disposePdf(docId: string) {
  const session = sessions.get(docId);
  sessions.delete(docId);
  if (!session) return;
  void session
    .then(({ task }) => task.destroy())
    .catch(() => {});
}

export interface PageSize {
  w: number;
  h: number;
}

export async function readLayout(pdf: PDFDocumentProxy): Promise<{ sizes: PageSize[]; numPages: number }> {
  const first = await pdf.getPage(1);
  const viewport = first.getViewport({ scale: 1 });
  const size = { w: viewport.width, h: viewport.height };
  return {
    numPages: pdf.numPages,
    sizes: Array.from({ length: pdf.numPages }, () => ({ ...size })),
  };
}

/** Plain text of one page, in reading order — used to build L2/L3 context. */
export async function getPageText(docId: string, pageNo: number): Promise<string> {
  try {
    const pdf = await getPdf(docId);
    const page = await pdf.getPage(pageNo);
    const content = await page.getTextContent();
    const parts: string[] = [];
    for (const item of content.items) {
      if (!('str' in item)) continue;
      parts.push(item.str);
      if (item.hasEOL) parts.push('\n');
    }
    return parts
      .join(' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  } catch (error) {
    console.warn('[pdf] page text failed', pageNo, error);
    return '';
  }
}

export interface OutlineEntry {
  title: string;
  pageNo: number | null;
  depth: number;
}

interface RawOutlineItem {
  title: string;
  dest: string | unknown[] | null;
  items?: RawOutlineItem[];
}

export async function readOutline(pdf: PDFDocumentProxy): Promise<OutlineEntry[]> {
  let raw: RawOutlineItem[] | null = null;
  try {
    raw = (await pdf.getOutline()) as RawOutlineItem[] | null;
  } catch {
    return [];
  }
  if (!raw) return [];

  const out: OutlineEntry[] = [];

  async function resolvePage(dest: RawOutlineItem['dest']): Promise<number | null> {
    try {
      let target = dest;
      if (typeof target === 'string') target = (await pdf.getDestination(target)) ?? null;
      if (!Array.isArray(target) || target.length === 0) return null;
      const ref = target[0];
      if (ref && typeof ref === 'object') return (await pdf.getPageIndex(ref as never)) + 1;
      if (typeof ref === 'number') return ref + 1;
      return null;
    } catch {
      return null;
    }
  }

  async function walk(items: RawOutlineItem[], depth: number) {
    for (const item of items) {
      out.push({ title: item.title.trim() || '—', pageNo: await resolvePage(item.dest), depth });
      if (item.items?.length) await walk(item.items, depth + 1);
    }
  }

  await walk(raw, 0);
  return out;
}
