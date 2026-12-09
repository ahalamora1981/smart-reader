import { create } from 'zustand';
import type { TermEntry } from '../../types/models';
import { listTerms } from '../db/lookupRepo';

interface TermsStore {
  byDoc: Record<string, TermEntry[]>;
  load: (docId: string) => Promise<void>;
  forget: (docId: string) => void;
}

/**
 * The document's explained terms, kept in memory so the page can underline
 * them the moment a lookup finishes. (SPEC §6.1.4)
 */
export const useTerms = create<TermsStore>()((set) => ({
  byDoc: {},

  load: async (docId) => {
    const terms = await listTerms(docId).catch(() => []);
    set((state) => ({ byDoc: { ...state.byDoc, [docId]: terms } }));
  },

  forget: (docId) => {
    set((state) => {
      const next = { ...state.byDoc };
      delete next[docId];
      return { byDoc: next };
    });
  },
}));
