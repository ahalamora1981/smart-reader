import { create } from 'zustand';
import type { ZoomPreset } from '../../types/models';
import type { OutlineEntry, PageSize } from '../pdf/pdfSession';

interface ReaderState {
  docId: string | null;
  numPages: number;
  sizes: PageSize[];
  outline: OutlineEntry[];
  zoom: ZoomPreset;
  currentPage: number;
  requestScroll: ((page: number) => void) | null;
  open: (payload: { docId: string; sizes: PageSize[]; zoom: ZoomPreset }) => void;
  setSize: (pageNo: number, size: PageSize) => void;
  setOutline: (outline: OutlineEntry[]) => void;
  setZoom: (zoom: ZoomPreset) => void;
  setCurrentPage: (page: number) => void;
  setRequestScroll: (fn: ((page: number) => void) | null) => void;
  reset: () => void;
}

export const useReader = create<ReaderState>()((set) => ({
  docId: null,
  numPages: 0,
  sizes: [],
  outline: [],
  zoom: 'fit-width',
  currentPage: 1,
  requestScroll: null,

  open: ({ docId, sizes, zoom }) =>
    set({ docId, sizes, numPages: sizes.length, zoom, currentPage: 1, outline: [] }),

  setSize: (pageNo, size) =>
    set((state) => {
      const index = pageNo - 1;
      const current = state.sizes[index];
      if (!current) return state;
      if (Math.abs(current.w - size.w) < 1 && Math.abs(current.h - size.h) < 1) return state;
      const sizes = state.sizes.slice();
      sizes[index] = size;
      return { sizes };
    }),

  setOutline: (outline) => set({ outline }),
  setZoom: (zoom) => set({ zoom }),
  setCurrentPage: (currentPage) => set((state) => (state.currentPage === currentPage ? state : { currentPage })),
  setRequestScroll: (requestScroll) => set({ requestScroll }),
  reset: () => set({ docId: null, numPages: 0, sizes: [], outline: [], currentPage: 1 }),
}));
