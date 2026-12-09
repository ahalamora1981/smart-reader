import { create } from 'zustand';
import { chatOnce, fetchProviders } from '../llm/client';
import { TOKEN_BUDGET, TEMPERATURE } from '../llm/budgets';
import type { ProvidersResponse } from '../llm/types';
import { getDB } from '../db/db';
import { getScan, putScan } from '../db/lookupRepo';
import { getPageText } from '../pdf/pdfSession';
import { buildScanMessages } from '../lookup/prompt';
import { parseScan, type ScanItem } from '../lookup/parseScan';
import { useSettings } from './settings';

export interface PageScanState {
  pageNo: number;
  status: 'queued' | 'loading' | 'ready' | 'error' | 'skipped';
  items: ScanItem[];
}

interface ScanStore {
  pages: Record<string, PageScanState>;
  scanAround: (docId: string, pageNo: number, numPages: number) => void;
  stop: () => void;
  reset: () => void;
}

interface Task {
  docId: string;
  pageNo: number;
  pageText?: string;
  bulk?: boolean;
}

const queue: Task[] = [];
const queued = new Set<string>();
const inflight = new Set<string>();
let inflightAbort: AbortController | null = null;
let running = false;
let providersCache: Promise<ProvidersResponse> | null = null;

const keyOf = (docId: string, pageNo: number) => docId + ':' + pageNo;

async function resolveProvider() {
  providersCache ??= fetchProviders();
  const response = await providersCache;
  const wanted = useSettings.getState().providerId;
  return response.providers.find((item) => item.id === wanted) ?? response.providers[0];
}

/**
 * Pages already cached for this locale + provider. This is the whole "scan once"
 * rule: a page that has a row never costs another token. (SPEC §6.1.2)
 */
async function scannedPages(docId: string, locale: string, providerId: string): Promise<Set<number>> {
  try {
    const db = await getDB();
    const keys = (await db.getAllKeysFromIndex('scans', 'docId', docId)) as [string, number, string, string][];
    return new Set(keys.filter((key) => key[2] === locale && key[3] === providerId).map((key) => key[1]));
  } catch {
    return new Set();
  }
}

function enqueue(set: (fn: (state: ScanStore) => Partial<ScanStore>) => void, task: Task, front = false) {
  const key = keyOf(task.docId, task.pageNo);
  if (queued.has(key)) return;
  queued.add(key);
  if (front) queue.unshift(task);
  else queue.push(task);
  set((state) => ({
    pages: { ...state.pages, [key]: { pageNo: task.pageNo, status: 'queued', items: [] } },
  }));
}

async function pump(set: (fn: (state: ScanStore) => Partial<ScanStore>) => void) {
  if (running) return;
  const task = queue.shift();
  if (!task) return;

  running = true;
  const key = keyOf(task.docId, task.pageNo);
  set((state) => ({ pages: { ...state.pages, [key]: { pageNo: task.pageNo, status: 'loading', items: [] } } }));

  const settle = (status: PageScanState['status'], items: ScanItem[] = []) => {
    set((state) => ({ pages: { ...state.pages, [key]: { pageNo: task.pageNo, status, items } } }));
  };

  try {
    const locale = useSettings.getState().locale;
    const provider = await resolveProvider();
    if (!provider) throw new Error('no provider');

    const cached = await getScan(task.docId, task.pageNo, locale, provider.id).catch(() => undefined);
    if (cached) {
      settle('ready', cached.items);
    } else {
      const pageText = task.pageText ?? (await getPageText(task.docId, task.pageNo).catch(() => ''));
      if (pageText.trim().length < 200) {
        // Nothing to read here — remember that, so we never look again.
        await putScan({
          docId: task.docId,
          pageNo: task.pageNo,
          locale,
          providerId: provider.id,
          items: [],
          createdAt: Date.now(),
        }).catch(() => undefined);
        settle('skipped');
      } else {
        // A stalled upstream must never wedge the queue. (SPEC §6.1.2)
        const controller = new AbortController();
        inflightAbort = controller;
        const timer = window.setTimeout(() => controller.abort(), 90_000);
        let raw: string;
        try {
          raw = await chatOnce(
            {
              providerId: provider.id,
              model: provider.model,
              messages: buildScanMessages({ locale, docTitle: '', pageText, scanMax: 10 }),
              temperature: TEMPERATURE.scan,
              max_tokens: TOKEN_BUDGET.scan,
            },
            controller.signal
          );
        } finally {
          window.clearTimeout(timer);
          inflightAbort = null;
        }

        const items = parseScan(raw, 10);
        await putScan({
          docId: task.docId,
          pageNo: task.pageNo,
          locale,
          providerId: provider.id,
          items,
          createdAt: Date.now(),
        }).catch((error) => console.warn('[scan] cache write failed', error));

        settle('ready', items);
      }
    }
  } catch (error) {
    // Scanning never blocks reading — failures stay quiet. (SPEC §6.1.2)
    // No cache row is written, so the page is retried on a later visit.
    console.warn('[scan] page failed', task.pageNo, error);
    settle('error');
  } finally {
    running = false;
    queued.delete(key);
    void pump(set);
  }
}

export const useScan = create<ScanStore>()((set, get) => ({
  pages: {},

  /**
   * Only the page you are on, plus its neighbours. Each page costs at most one
   * request ever — a cache hit resolves in milliseconds. (SPEC §6.1.2)
   */
  scanAround: (docId, pageNo, numPages) => {
    if (!useSettings.getState().scanEnabled) return;

    const targets = [pageNo, pageNo - 1, pageNo + 1].filter((n) => n >= 1 && n <= numPages);
    let front = true;
    for (const target of targets) {
      const key = keyOf(docId, target);
      const existing = get().pages[key];
      // A failed page never wrote a cache row, so it may be retried.
      if (queued.has(key) || (existing && existing.status !== 'error')) {
        front = false;
        continue;
      }
      enqueue(set, { docId, pageNo: target }, front);
      front = false;
    }
    void pump(set);
  },

  /** Turning pre-scan off must actually stop spending. */
  stop: () => {
    queue.length = 0;
    queued.clear();
    inflightAbort?.abort();
    inflightAbort = null;
    set((state) => {
      const next: Record<string, PageScanState> = {};
      for (const [key, value] of Object.entries(state.pages)) {
        if (value.status !== 'queued' && value.status !== 'loading') next[key] = value;
      }
      return { pages: next };
    });
  },

  reset: () => {
    queue.length = 0;
    queued.clear();
    inflightAbort?.abort();
    inflightAbort = null;
    set(() => ({ pages: {} }));
  },
}));
