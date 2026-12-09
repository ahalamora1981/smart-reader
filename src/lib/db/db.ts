import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { Conversation, DocMeta, ExplainRecord, PageScan, TermEntry } from '../../types/models';

export interface StoredFile {
  docId: string;
  data: ArrayBuffer;
  mime: string;
}

interface SmartReaderDB extends DBSchema {
  docs: {
    key: string;
    value: DocMeta;
    indexes: { lastOpenedAt: number };
  };
  files: {
    key: string;
    value: StoredFile;
  };
  terms: {
    key: string;
    value: TermEntry;
    indexes: { docKey: [string, string]; docId: string };
  };
  explains: {
    key: string;
    value: ExplainRecord;
    indexes: { cacheKey: [string, string, string, string, string]; docId: string };
  };
  scans: {
    key: [string, number, string, string];
    value: PageScan;
    indexes: { docId: string };
  };
  conversations: {
    key: string;
    value: Conversation;
    indexes: { docId: string; updatedAt: number };
  };
  kv: {
    key: string;
    value: unknown;
  };
}

export const DB_NAME = 'smart-reader';
export const DB_VERSION = 3;

let dbPromise: Promise<IDBPDatabase<SmartReaderDB>> | null = null;

export function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<SmartReaderDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const docs = db.createObjectStore('docs', { keyPath: 'id' });
          docs.createIndex('lastOpenedAt', 'lastOpenedAt');
          db.createObjectStore('files', { keyPath: 'docId' });
          db.createObjectStore('kv');
        }

        if (oldVersion < 2) {
          const terms = db.createObjectStore('terms', { keyPath: 'id' });
          terms.createIndex('docKey', ['docId', 'key'], { unique: true });
          terms.createIndex('docId', 'docId');

          const explains = db.createObjectStore('explains', { keyPath: 'id' });
          explains.createIndex('cacheKey', ['docId', 'key', 'locale', 'providerId', 'ctxHash'], {
            unique: true,
          });
          explains.createIndex('docId', 'docId');

          const scans = db.createObjectStore('scans', {
            keyPath: ['docId', 'pageNo', 'locale', 'providerId'],
          });
          scans.createIndex('docId', 'docId');
        }

        if (oldVersion < 3) {
          const conversations = db.createObjectStore('conversations', { keyPath: 'id' });
          conversations.createIndex('docId', 'docId');
          conversations.createIndex('updatedAt', 'updatedAt');
        }
      },
    });
  }
  return dbPromise;
}

export async function storageEstimate() {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { usage: 0, quota: 0 };
  }
  const { usage = 0, quota = 0 } = await navigator.storage.estimate();
  return { usage, quota };
}
