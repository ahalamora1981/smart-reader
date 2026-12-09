import { create } from 'zustand';
import type {
  Conversation,
  ConversationAnchor,
  ConversationMessage,
  ExplainSections,
  Locale,
  LookupIntent,
} from '../../types/models';
import { fetchProviders, streamChat } from '../llm/client';
import { TOKEN_BUDGET, TEMPERATURE } from '../llm/budgets';
import type { ProvidersResponse } from '../llm/types';
import { getConversation, listConversations, putConversation } from '../db/conversationsRepo';
import { listTerms } from '../db/lookupRepo';
import { getPageText } from '../pdf/pdfSession';
import { buildContext } from '../lookup/contextBuilder';
import { buildFollowupMessages } from '../lookup/prompt';
import { useSettings } from './settings';

export interface ChatError {
  code: 'no-provider' | 'network' | 'provider' | 'aborted';
  message?: string;
}

interface ChatState {
  open: boolean;
  activeId: string | null;
  threads: Record<string, Conversation>;
  trail: string[];
  streaming: boolean;
  error: ChatError | null;

  openFromCard: (payload: {
    intent: LookupIntent;
    sections?: ExplainSections;
    whyQuote?: string;
    question?: string;
  }) => Promise<void>;
  openDocument: (payload: {
    docId: string;
    docTitle: string;
    pageNo: number | null;
    sectionTitle?: string;
  }) => Promise<void>;
  drilldown: (term: string) => Promise<void>;
  ask: (text: string) => Promise<void>;
  setLevel: (level: 1 | 2 | 3) => void;
  back: () => Promise<void>;
  /** Drops every message in the active thread but keeps the thread itself. */
  clearThread: () => void;
  close: () => void;
}

let controller: AbortController | null = null;
let providersCache: Promise<ProvidersResponse> | null = null;

async function resolveProvider() {
  providersCache ??= fetchProviders();
  const response = await providersCache;
  const wanted = useSettings.getState().providerId;
  const provider = response.providers.find((item) => item.id === wanted) ?? response.providers[0];
  if (!provider) throw Object.assign(new Error('no provider'), { code: 'no-provider' });
  return provider;
}

function makeId(prefix: string) {
  return prefix + '_' + Math.random().toString(36).slice(2, 10);
}

function anchorFromIntent(intent: LookupIntent, sections?: ExplainSections, whyQuote?: string): ConversationAnchor {
  return {
    term: sections?.term?.name || intent.term,
    expansion: sections?.term?.expansion,
    here: sections?.here,
    quote: whyQuote,
    pageNo: intent.pageNo,
    sentence: intent.sentence,
    paragraph: intent.paragraph,
    sectionTitle: intent.sectionTitle,
  };
}

export const useChat = create<ChatState>()((set, get) => {
  const patchThread = (id: string, patch: Partial<Conversation>) => {
    const current = get().threads[id];
    if (!current) return;
    const next = { ...current, ...patch, updatedAt: Date.now() };
    set((state) => ({ threads: { ...state.threads, [id]: next } }));
    void putConversation(next).catch(() => undefined);
  };

  const appendMessage = (id: string, message: ConversationMessage) => {
    const current = get().threads[id];
    if (!current) return;
    patchThread(id, { messages: [...current.messages, message] });
  };

  const updateMessage = (id: string, messageId: string, patch: Partial<ConversationMessage>) => {
    const current = get().threads[id];
    if (!current) return;
    patchThread(id, {
      messages: current.messages.map((item) => (item.id === messageId ? { ...item, ...patch } : item)),
    });
  };

  const run = async (id: string, question: string) => {
    const thread = get().threads[id];
    if (!thread) return;

    controller?.abort();
    controller = new AbortController();
    const signal = controller.signal;

    const locale: Locale = useSettings.getState().locale;
    const startedAt = performance.now();

    const userMessage: ConversationMessage = {
      id: makeId('m'),
      role: 'user',
      content: question,
      createdAt: Date.now(),
      status: 'done',
    };
    const answerId = makeId('m');
    const answer: ConversationMessage = {
      id: answerId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      status: 'streaming',
    };
    const base = get().threads[id];
    if (!base) return;
    patchThread(id, { messages: [...base.messages, userMessage, answer] });
    set({ streaming: true, error: null });

    try {
      const provider = await resolveProvider();
      const level = get().threads[id]?.contextLevel ?? useSettings.getState().contextLevel;

      const pageNo = thread.anchor.pageNo;
      const isDocThread = thread.kind === 'doc';
      const [pageText, firstPageText, neighborText, glossary] = await Promise.all([
        (isDocThread || level >= 2) && pageNo ? getPageText(thread.docId, pageNo) : Promise.resolve(''),
        level >= 2 ? getPageText(thread.docId, 1) : Promise.resolve(''),
        level >= 3 && pageNo
          ? Promise.all(
              [pageNo - 3, pageNo - 2, pageNo - 1, pageNo + 1, pageNo + 2, pageNo + 3]
                .filter((n) => n > 0)
                .map((n) => getPageText(thread.docId, n))
            ).then((pages) => pages.join('\n\n'))
          : Promise.resolve(''),
        level >= 2 ? listTerms(thread.docId) : Promise.resolve([]),
      ]);

      const context = buildContext(
        {
          term: thread.anchor.term,
          sentence: thread.anchor.sentence ?? '',
          paragraph: thread.anchor.paragraph ?? '',
          sectionTitle: thread.anchor.sectionTitle,
          pageNo,
          pageText,
          firstPageText,
          neighborText,
          glossary,
        },
        level
      );

      // Five rounds (10 messages) of history: enough for "what about the other
      // one" follow-ups without dragging the whole thread into every request.
      const history = (get().threads[id]?.messages ?? [])
        .filter((message) => message.id !== answerId && message.status !== 'error')
        .slice(-11, -1)
        .map((message) => ({ role: message.role, content: message.content }));

      const messages = buildFollowupMessages({
        term: thread.anchor.term,
        locale,
        level,
        context: context.text,
        established: thread.anchor.here,
        history,
        question,
      });

      let raw = '';
      for await (const delta of streamChat(
        {
          providerId: provider.id,
          model: provider.model,
          messages,
          temperature: TEMPERATURE.followup,
          max_tokens: TOKEN_BUDGET.followup,
        },
        signal
      )) {
        raw += delta;
        updateMessage(id, answerId, { content: raw, status: 'streaming' });
      }

      updateMessage(id, answerId, {
        content: raw.trim() || '（模型没有返回内容）',
        status: 'done',
        meta: {
          providerId: provider.id,
          model: provider.model,
          level,
          chars: context.chars,
          ms: Math.round(performance.now() - startedAt),
        },
      });
      set({ streaming: false });
    } catch (error) {
      const name = (error as Error)?.name;
      const message = (error as Error)?.message ?? '';
      if (name === 'AbortError') {
        updateMessage(id, answerId, { status: 'aborted', content: rawOf(get(), id, answerId) });
        set({ streaming: false });
        return;
      }
      const code = (error as { code?: string }).code === 'no-provider' ? 'no-provider' : /fetch|network/i.test(message) ? 'network' : 'provider';
      updateMessage(id, answerId, { status: 'error', content: message });
      set({ streaming: false, error: { code, message } });
    }
  };

  return {
    open: false,
    activeId: null,
    threads: {},
    trail: [],
    streaming: false,
    error: null,

    openFromCard: async ({ intent, sections, whyQuote, question }) => {
      const anchor = anchorFromIntent(intent, sections, whyQuote);

      // Reopening the same term in the same document continues its thread
      // instead of piling up duplicates. (SPEC §6.3.4)
      const existing = await listConversations(intent.docId).catch(() => []);
      const reuse = existing.find((item) => item.kind === 'term' && !item.parentId && item.key === intent.key);
      if (reuse) {
        set((state) => ({
          open: true,
          activeId: reuse.id,
          trail: [reuse.id],
          threads: { ...state.threads, [reuse.id]: state.threads[reuse.id] ?? reuse },
        }));
        if (question) await run(reuse.id, question);
        return;
      }

      const conversation: Conversation = {
        id: makeId('c'),
        docId: intent.docId,
        key: intent.key,
        kind: 'term',
        title: anchor.term,
        anchor,
        messages: [],
        contextLevel: useSettings.getState().contextLevel,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await putConversation(conversation).catch(() => undefined);
      set((state) => ({
        open: true,
        activeId: conversation.id,
        trail: [conversation.id],
        threads: { ...state.threads, [conversation.id]: conversation },
      }));
      if (question) await run(conversation.id, question);
    },

    openDocument: async ({ docId, docTitle, pageNo, sectionTitle }) => {
      // One standing "ask about this document" thread per doc.
      const existing = await listConversations(docId).catch(() => []);
      const reuse = existing.find((item) => item.kind === 'doc' && !item.parentId);
      if (reuse) {
        set((state) => ({
          open: true,
          activeId: reuse.id,
          trail: [reuse.id],
          threads: { ...state.threads, [reuse.id]: state.threads[reuse.id] ?? reuse },
        }));
        return;
      }

      const conversation: Conversation = {
        id: makeId('c'),
        docId,
        key: 'document',
        kind: 'doc',
        title: docTitle,
        anchor: { term: '', pageNo, sectionTitle },
        messages: [],
        contextLevel: useSettings.getState().contextLevel,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await putConversation(conversation).catch(() => undefined);
      set((state) => ({
        open: true,
        activeId: conversation.id,
        trail: [conversation.id],
        threads: { ...state.threads, [conversation.id]: conversation },
      }));
    },

    drilldown: async (term) => {
      const parentId = get().activeId;
      const parent = parentId ? get().threads[parentId] : undefined;
      if (!parent) return;

      const conversation: Conversation = {
        id: makeId('c'),
        docId: parent.docId,
        key: term.toLocaleLowerCase(),
        kind: 'drilldown',
        title: term,
        parentId: parent.id,
        anchor: {
          term,
          pageNo: parent.anchor.pageNo,
          sentence: parent.anchor.sentence,
          paragraph: parent.anchor.paragraph,
          sectionTitle: parent.anchor.sectionTitle,
        },
        messages: [],
        contextLevel: useSettings.getState().contextLevel,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await putConversation(conversation).catch(() => undefined);
      set((state) => ({
        threads: { ...state.threads, [conversation.id]: conversation },
        activeId: conversation.id,
        trail: [...state.trail, conversation.id],
        open: true,
      }));
      await run(conversation.id, term + ' 在这个语境里具体指什么？');
    },

    ask: async (text) => {
      const id = get().activeId;
      if (!id) return;
      await run(id, text);
    },

    setLevel: (level) => {
      const id = get().activeId;
      if (!id) return;
      patchThread(id, { contextLevel: level });
    },

    back: async () => {
      const { trail } = get();
      if (trail.length < 2) return;
      const nextTrail = trail.slice(0, -1);
      const id = nextTrail[nextTrail.length - 1];
      if (!get().threads[id]) {
        const stored = await getConversation(id).catch(() => undefined);
        if (stored) set((state) => ({ threads: { ...state.threads, [id]: stored } }));
      }
      set({ trail: nextTrail, activeId: id });
    },

    clearThread: () => {
      const id = get().activeId;
      if (!id) return;
      controller?.abort();
      controller = null;
      patchThread(id, { messages: [] });
      set({ streaming: false, error: null });
    },

    close: () => {
      controller?.abort();
      controller = null;
      set({ open: false, streaming: false, error: null });
    },
  };
});

function rawOf(state: ChatState, id: string, messageId: string): string {
  const thread = state.threads[id];
  return thread?.messages.find((message) => message.id === messageId)?.content ?? '';
}
