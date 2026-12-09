import { nanoid } from 'nanoid';
import type { DocMeta, DocKind, TextFormat } from '../../types/models';
import { estimateFreeSpace, listDocs, putDoc, putFile } from '../db/docsRepo';
import { inspectText } from './textImport';

export const MAX_FILE_BYTES = 80 * 1024 * 1024;

export type ImportErrorCode = 'too-large' | 'quota' | 'unsupported' | 'read-failed' | 'pdf-failed';

export class ImportError extends Error {
  code: ImportErrorCode;
  constructor(code: ImportErrorCode, message: string) {
    super(message);
    this.name = 'ImportError';
    this.code = code;
  }
}

export interface ImportResult {
  doc?: DocMeta;
  existing?: DocMeta;
}

function classify(file: File): { kind: DocKind; format?: TextFormat } {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return { kind: 'pdf' };
  if (name.endsWith('.md') || name.endsWith('.markdown')) return { kind: 'text', format: 'md' };
  if (name.endsWith('.txt') || file.type === 'text/plain') return { kind: 'text', format: 'txt' };
  throw new ImportError('unsupported', 'unsupported file type: ' + file.name);
}

function baseName(fileName: string) {
  return fileName.replace(/\.[^.]+$/, '').trim() || fileName;
}

export async function importFile(file: File): Promise<ImportResult> {
  if (file.size > MAX_FILE_BYTES) {
    throw new ImportError('too-large', 'file exceeds ' + Math.round(MAX_FILE_BYTES / 1024 / 1024) + ' MB');
  }

  const { kind, format } = classify(file);

  const existingDocs = await listDocs();
  const duplicate = existingDocs.find(
    (doc) =>
      doc.fileName === file.name &&
      doc.sizeBytes === file.size &&
      doc.sourceLastModified === file.lastModified
  );
  if (duplicate) return { existing: duplicate };

  const { quota, free } = await estimateFreeSpace();
  if (quota > 0 && free < file.size * 1.6) {
    throw new ImportError('quota', 'not enough local storage');
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await file.arrayBuffer();
  } catch {
    throw new ImportError('read-failed', 'cannot read file');
  }

  const now = Date.now();
  const id = nanoid();
  let pageCount: number | null = null;
  let charCount: number | undefined;
  let coverDataUrl: string | undefined;
  let hasTextLayer = false;
  let title = baseName(file.name);
  let titleSource: DocMeta['titleSource'] = 'filename';

  if (kind === 'pdf') {
    try {
      const { inspectPdf } = await import('./pdfImport');
      const inspection = await inspectPdf(buffer);
      pageCount = inspection.pageCount;
      coverDataUrl = inspection.coverDataUrl;
      hasTextLayer = inspection.hasTextLayer;
      if (inspection.title) {
        title = inspection.title;
        titleSource = 'metadata';
      }
    } catch (error) {
      throw new ImportError('pdf-failed', error instanceof Error ? error.message : 'cannot read pdf');
    }
  } else {
    const inspection = inspectText(buffer);
    charCount = inspection.charCount;
    hasTextLayer = true;
    if (inspection.title) {
      title = inspection.title;
      titleSource = 'filename';
    }
  }

  const doc: DocMeta = {
    id,
    kind,
    format,
    title,
    titleSource,
    fileName: file.name,
    sourceLastModified: file.lastModified,
    mime: file.type || (kind === 'pdf' ? 'application/pdf' : 'text/plain'),
    sizeBytes: file.size,
    pageCount,
    charCount,
    hasTextLayer,
    createdAt: now,
    lastOpenedAt: now,
    progress: { page: 1, ratio: 0, scrollTop: 0, zoom: 'fit-width' },
    coverDataUrl,
    termCount: 0,
  };

  await putFile(doc.id, buffer, doc.mime);
  await putDoc(doc);
  return { doc };
}

export async function importFiles(files: File[]): Promise<Array<{ file: File; result?: ImportResult; error?: ImportError }>> {
  const out: Array<{ file: File; result?: ImportResult; error?: ImportError }> = [];
  for (const file of files) {
    try {
      out.push({ file, result: await importFile(file) });
    } catch (error) {
      out.push({
        file,
        error:
          error instanceof ImportError
            ? error
            : new ImportError('read-failed', error instanceof Error ? error.message : 'unknown error'),
      });
    }
  }
  return out;
}
