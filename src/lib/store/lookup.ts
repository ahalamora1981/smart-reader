import { create } from 'zustand';
import type { ExplainRecord, Locale, LookupIntent } from '../../types/models';
import { fetchProviders, streamChat } from '../llm/client';
import { TOKEN_BUDGET, TEMPERATURE } from '../llm/budgets';
import type { ProvidersResponse } from '../llm/types';
import { countTerms, findExplain, findLatestExplain, getTerm, putExplain, upsertTerm } from '../db/lookupRepo';
import { patchDoc } from '../db/docsRepo';
import { buildExplainMessages } from '../lookup/prompt';
import { hash8 } from '../lookup/hash';
import { parseExplain, quoteIsGrounded, type ParsedExplain } from '../lookup/parse';
import { useSettings } from './settings';
import { useTerms } from './terms';
import { useDocs } from './docs';

export interface LookupError {
  code: 'no-provider' | 'network' | 'empty' | 'aborted' | 'provider';
  message?: string;
}

interface LookupState {
  status: 'idle' | 'loading' | 'streaming' | 'done' | 'error';
  intent: LookupIntent | null;
  anchor: { x: number; y: number; w: number; h: number } | null;
  parsed: ParsedExplain | null;
  error: LookupError | null;
  ungrounded: boolean;
  cachedAt: number | null;
  priorAt: number | null;
  firstTokenMs: number | null;
  start: (
    intent: LookupIntent,
    anchor?: { x: number; y: number; w: number; h: number },
    options?: { fresh?: boolean }
  ) => Promise<void>;
  stop: () => void;
  reset: () => void;
}

let controller: AbortController | null = null;
let providersCache: Promise<ProvidersResponse> | null = null;

async function resolveProvider() {
  providersCache ??= fetchProviders();
  const response = await providersCache;
  const wanted = useSettings.getState().providerId;
  const provider =
    response.providers.find((item) => item.id === wanted) ?? response.providers[0];
  if (!provider) throw Object.assign(new Error('no provider'), { code: 'no-provider' });
  return provider;
}

function toError(error: unknown): LookupError {
  const code = (error as { code?: string }).code;
  if (code === 'no-provider') return { code: 'no-provider' };
  if ((error as Error)?.name === 'AbortError') return { code: 'aborted' };
  const message = (error as Error)?.message ?? '';
  if (/Failed to fetch|NetworkError|load failed/i.test(message)) return { code: 'network' };
  return { code: 'provider', message };
}

export const useLookup = create<LookupState>()((set, get) => ({
  status: 'idle',
  intent: null,
  anchor: null,
  parsed: null,
  error: null,
  ungrounded: false,
  cachedAt: null,
  priorAt: null,
  firstTokenMs: null,

  start: async (intent, anchor, options) => {
    controller?.abort();
    controller = new AbortController();
    const locale: Locale = useSettings.getState().locale;

    set({
      intent,
      anchor: anchor ?? { x: intent.rect.x, y: intent.rect.y, w: intent.rect.w, h: intent.rect.h },
      status: 'loading',
      parsed: null,
      error: null,
      ungrounded: false,
      cachedAt: null,
      priorAt: null,
      firstTokenMs: null,
    });

    const passage = intent.paragraph || intent.sentence;
    const ctxHash = hash8(intent.sentence + '|' + intent.paragraph + '|' + (intent.sectionTitle ?? ''));
    const startedAt = performance.now();

    try {
      const provider = await resolveProvider();

      if (!options?.fresh) {
        const hit = await findExplain({
          docId: intent.docId,
          key: intent.key,
          locale,
          providerId: provider.id,
          ctxHash,
        });
        if (hit) {
          const parsed = parseExplain(hit.raw);
          set({
            status: 'done',
            parsed,
            cachedAt: hit.createdAt,
            ungrounded: Boolean(parsed.whyQuote) && !quoteIsGrounded(parsed.whyQuote, passage),
          });
          return;
        }
        const prior = await findLatestExplain(intent.docId, intent.key).catch(() => undefined);
        if (prior) set({ priorAt: prior.createdAt });
      }

      const existing = await getTerm(intent.docId, intent.key).catch(() => undefined);
      const messages = buildExplainMessages({
        term: intent.term,
        locale,
        docTitle: intent.docTitle,
        docKind: intent.docKind,
        docLang: locale === 'zh' ? 'zh' : 'en',
        sectionTitle: intent.sectionTitle,
        sentence: intent.sentence,
        paragraph: intent.paragraph,
        established: existing?.definition,
      });

      let raw = '';
      let firstTokenMs: number | null = null;

      for await (const delta of streamChat(
        {
          providerId: provider.id,
          model: provider.model,
          messages,
          temperature: TEMPERATURE.explain,
          max_tokens: TOKEN_BUDGET.explain,
        },
        controller.signal
      )) {
        if (firstTokenMs === null) firstTokenMs = Math.round(performance.now() - startedAt);
        raw += delta;
        set({ status: 'streaming', parsed: parseExplain(raw), firstTokenMs });
      }

      const parsed = parseExplain(raw);
      if (!raw.trim() || (!parsed.sections.here && !parsed.sections.unsure && !parsed.sections.noterm)) {
        set({ status: 'error', error: { code: 'empty' } });
        return;
      }

      const record: ExplainRecord = {
        id: 'e_' + Math.random().toString(36).slice(2, 10),
        docId: intent.docId,
        key: intent.key,
        locale,
        providerId: provider.id,
        model: provider.model,
        ctxHash,
        sections: parsed.sections,
        raw,
        createdAt: Date.now(),
      };
      await putExplain(record).catch(() => undefined);

      const definition = (parsed.sections.here ?? parsed.sections.noterm ?? '').split('\n')[0];
      // The gloss is shown as plain text (hover tip, glossary), so drop markdown.
      const plain = definition.replace(/\*\*|__|`|\*/g, '').replace(/\s+/g, ' ').trim();

      await upsertTerm({
        docId: intent.docId,
        key: intent.key,
        term: intent.term,
        expansion: parsed.sections.term?.expansion,
        definition,
        gloss: plain.length > 90 ? plain.slice(0, 88) + '…' : plain,
        pageNo: intent.pageNo,
        sentence: intent.sentence,
        source: 'query',
      }).catch(() => undefined);

      void useTerms.getState().load(intent.docId);

      void countTerms(intent.docId)
        .then((count) => {
          useDocs.getState().applyTermCount(intent.docId, count);
          return patchDoc(intent.docId, { termCount: count });
        })
        .catch(() => undefined);

      set({
        status: 'done',
        parsed,
        ungrounded: Boolean(parsed.whyQuote) && !quoteIsGrounded(parsed.whyQuote, passage),
      });
    } catch (error) {
      const mapped = toError(error);
      if (mapped.code === 'aborted') {
        set({ status: get().parsed ? 'done' : 'idle', error: mapped });
        return;
      }
      set({ status: 'error', error: mapped });
    }
  },

  stop: () => {
    controller?.abort();
    controller = null;
  },

  reset: () => {
    controller?.abort();
    controller = null;
    set({
      status: 'idle',
      intent: null,
      anchor: null,
      parsed: null,
      error: null,
      ungrounded: false,
      cachedAt: null,
      priorAt: null,
      firstTokenMs: null,
    });
  },
}));
