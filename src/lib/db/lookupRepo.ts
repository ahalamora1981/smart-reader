import { getDB } from './db';
import type { ExplainRecord, PageScan, TermEntry } from '../../types/models';

export interface ExplainLookup {
  docId: string;
  key: string;
  locale: string;
  providerId: string;
  ctxHash: string;
}

export async function findExplain(lookup: ExplainLookup): Promise<ExplainRecord | undefined> {
  const db = await getDB();
  return db.getFromIndex('explains', 'cacheKey', [
    lookup.docId,
    lookup.key,
    lookup.locale,
    lookup.providerId,
    lookup.ctxHash,
  ]);
}

export async function findLatestExplain(
  docId: string,
  key: string
): Promise<ExplainRecord | undefined> {
  const db = await getDB();
  const all = await db.getAllFromIndex('explains', 'docId', docId);
  return all
    .filter((record) => record.key === key)
    .sort((a, b) => b.createdAt - a.createdAt)[0];
}

export async function putExplain(record: ExplainRecord): Promise<void> {
  const db = await getDB();
  await db.put('explains', record);
}

export async function getTerm(docId: string, key: string): Promise<TermEntry | undefined> {
  const db = await getDB();
  return db.getFromIndex('terms', 'docKey', [docId, key]);
}

export async function listTerms(docId: string): Promise<TermEntry[]> {
  const db = await getDB();
  const terms = await db.getAllFromIndex('terms', 'docId', docId);
  return terms.sort((a, b) => b.updatedAt - a.updatedAt);
}

/**
 * Upserts the term trace. A repeated explanation of the same word in the same
 * document keeps one entry and bumps \`explainCount\`, so the glossary can say
 * "seen 3 times" instead of listing duplicates. (SPEC §6.4)
 */
export async function upsertTerm(entry: Omit<TermEntry, 'id' | 'createdAt' | 'updatedAt' | 'explainCount'>): Promise<TermEntry> {
  const db = await getDB();
  const tx = db.transaction('terms', 'readwrite');
  const existing = await tx.store.index('docKey').get([entry.docId, entry.key]);
  const now = Date.now();

  if (existing) {
    const next: TermEntry = {
      ...existing,
      ...entry,
      explainCount: existing.explainCount + 1,
      updatedAt: now,
      revisions: existing.definition !== entry.definition
        ? [...(existing.revisions ?? []), { definition: existing.definition, at: existing.updatedAt }].slice(-5)
        : existing.revisions,
    };
    await tx.store.put(next);
    await tx.done;
    return next;
  }

  const created: TermEntry = {
    ...entry,
    id: 't_' + Math.random().toString(36).slice(2, 10),
    explainCount: 1,
    createdAt: now,
    updatedAt: now,
  };
  await tx.store.put(created);
  await tx.done;
  return created;
}

export async function countTerms(docId: string): Promise<number> {
  const db = await getDB();
  return db.countFromIndex('terms', 'docId', docId);
}

export async function putScan(scan: PageScan): Promise<void> {
  const db = await getDB();
  await db.put('scans', scan);
}

export async function getScan(
  docId: string,
  pageNo: number,
  locale: string,
  providerId: string
): Promise<PageScan | undefined> {
  const db = await getDB();
  return db.get('scans', [docId, pageNo, locale, providerId]);
}

/** Cascade cleanup when a document is removed. (SPEC §7.6) */
export async function deleteLookupData(docId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['terms', 'explains', 'scans'], 'readwrite');
  const termKeys = await tx.objectStore('terms').index('docId').getAllKeys(docId);
  const explainKeys = await tx.objectStore('explains').index('docId').getAllKeys(docId);
  const scanKeys = await tx.objectStore('scans').index('docId').getAllKeys(docId);
  await Promise.all([
    ...(termKeys ?? []).map((key) => tx.objectStore('terms').delete(key)),
    ...(explainKeys ?? []).map((key) => tx.objectStore('explains').delete(key)),
    ...(scanKeys ?? []).map((key) => tx.objectStore('scans').delete(key)),
  ]);
  await tx.done;
}
