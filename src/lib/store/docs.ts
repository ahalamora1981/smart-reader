import { create } from 'zustand';
import { nanoid } from 'nanoid';
import type { DocMeta, DocProgress } from '../../types/models';
import { deleteDoc, listDocs, patchDoc, putDoc } from '../db/docsRepo';
import { importFiles, type ImportErrorCode } from '../import/importFile';

export interface ImportJob {
  id: string;
  name: string;
}

export interface ImportOutcomeSummary {
  imported: DocMeta[];
  existing: DocMeta[];
  errors: Array<{ name: string; code: ImportErrorCode }>;
}

interface DocsState {
  status: 'idle' | 'loading' | 'ready';
  docs: DocMeta[];
  jobs: ImportJob[];
  removed: Record<string, DocMeta>;
  load: () => Promise<void>;
  importFrom: (files: File[]) => Promise<ImportOutcomeSummary>;
  rename: (id: string, title: string) => Promise<void>;
  saveProgress: (id: string, progress: DocProgress) => void;
  applyTermCount: (id: string, count: number) => void;
  remove: (id: string) => void;
  undoRemove: (id: string) => void;
}

const pendingDeletes = new Map<string, ReturnType<typeof setTimeout>>();

const sortByOpened = (docs: DocMeta[]) => [...docs].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt);

export const useDocs = create<DocsState>()((set, get) => ({
  status: 'idle',
  docs: [],
  jobs: [],
  removed: {},

  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    const docs = await listDocs();
    set({ docs, status: 'ready' });
  },

  importFrom: async (files) => {
    const summary: ImportOutcomeSummary = { imported: [], existing: [], errors: [] };

    for (const file of files) {
      const jobId = nanoid(6);
      set((state) => ({ jobs: [...state.jobs, { id: jobId, name: file.name }] }));

      const [outcome] = await importFiles([file]);

      set((state) => ({ jobs: state.jobs.filter((job) => job.id !== jobId) }));

      if (!outcome) continue;
      if (outcome.error) {
        summary.errors.push({ name: file.name, code: outcome.error.code });
        continue;
      }
      if (outcome.result?.existing) {
        summary.existing.push(outcome.result.existing);
        continue;
      }
      if (outcome.result?.doc) {
        const doc = outcome.result.doc;
        summary.imported.push(doc);
        set((state) => ({ docs: sortByOpened([doc, ...state.docs]) }));
      }
    }

    return summary;
  },

  rename: async (id, title) => {
    const trimmed = title.trim();
    const current = get().docs.find((doc) => doc.id === id);
    if (!current) return;
    const next = trimmed.length === 0 ? current.title : trimmed;
    if (next === current.title) return;
    await patchDoc(id, { title: next, titleSource: trimmed.length === 0 ? current.titleSource : 'user' });
    set((state) => ({
      docs: state.docs.map((doc) => (doc.id === id ? { ...doc, title: next, titleSource: 'user' } : doc)),
    }));
  },

  remove: (id) => {
    const doc = get().docs.find((item) => item.id === id);
    if (!doc) return;

    set((state) => ({
      docs: state.docs.filter((item) => item.id !== id),
      removed: { ...state.removed, [id]: doc },
    }));

    const timer = setTimeout(() => {
      pendingDeletes.delete(id);
      void deleteDoc(id);
      set((state) => {
        const next = { ...state.removed };
        delete next[id];
        return { removed: next };
      });
    }, 6000);
    pendingDeletes.set(id, timer);
  },

  saveProgress: (id, progress) => {
    void patchDoc(id, { progress });
    set((state) => ({
      docs: state.docs.map((doc) => (doc.id === id ? { ...doc, progress } : doc)),
    }));
  },

  applyTermCount: (id, count) => {
    set((state) => ({
      docs: state.docs.map((doc) => (doc.id === id ? { ...doc, termCount: count } : doc)),
    }));
  },

  undoRemove: (id) => {
    const timer = pendingDeletes.get(id);
    if (timer) {
      clearTimeout(timer);
      pendingDeletes.delete(id);
    }
    const doc = get().removed[id];
    if (!doc) return;
    void putDoc(doc);
    set((state) => {
      const next = { ...state.removed };
      delete next[id];
      return { docs: sortByOpened([doc, ...state.docs]), removed: next };
    });
  },
}));
