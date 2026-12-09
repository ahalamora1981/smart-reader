import { getDB, storageEstimate } from './db';
import { deleteLookupData } from './lookupRepo';
import type { DocMeta } from '../../types/models';

export async function listDocs(): Promise<DocMeta[]> {
  const db = await getDB();
  const docs = await db.getAllFromIndex('docs', 'lastOpenedAt');
  return docs.reverse();
}

export async function getDoc(id: string): Promise<DocMeta | undefined> {
  const db = await getDB();
  return db.get('docs', id);
}

export async function putDoc(doc: DocMeta): Promise<void> {
  const db = await getDB();
  await db.put('docs', doc);
}

export async function patchDoc(id: string, patch: Partial<DocMeta>): Promise<DocMeta | undefined> {
  const db = await getDB();
  const tx = db.transaction('docs', 'readwrite');
  const current = await tx.store.get(id);
  if (!current) {
    await tx.done;
    return undefined;
  }
  const next = { ...current, ...patch };
  await tx.store.put(next);
  await tx.done;
  return next;
}

export async function touchDoc(id: string, at = Date.now()): Promise<DocMeta | undefined> {
  const db = await getDB();
  const tx = db.transaction('docs', 'readwrite');
  const current = await tx.store.get(id);
  if (!current) {
    await tx.done;
    return undefined;
  }
  const next = { ...current, lastOpenedAt: at };
  await tx.store.put(next);
  await tx.done;
  return next;
}

export async function deleteDoc(id: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['docs', 'files'], 'readwrite');
  await tx.objectStore('docs').delete(id);
  await tx.objectStore('files').delete(id);
  await tx.done;
  await deleteLookupData(id);
}

export async function putFile(docId: string, data: ArrayBuffer, mime: string): Promise<void> {
  const db = await getDB();
  await db.put('files', { docId, data, mime });
}

export async function getFile(docId: string): Promise<ArrayBuffer | undefined> {
  const db = await getDB();
  const record = await db.get('files', docId);
  return record?.data;
}

export async function estimateFreeSpace() {
  const { usage, quota } = await storageEstimate();
  return { usage, quota, free: Math.max(0, quota - usage) };
}
