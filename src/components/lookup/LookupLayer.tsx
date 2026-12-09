import { useCallback, useEffect, useState } from 'react';
import { useSelectionLookup } from '../../lib/hooks/useSelectionLookup';
import { useLookup } from '../../lib/store/lookup';
import { useChat } from '../../lib/store/chat';
import { SelectionToolbar } from './SelectionToolbar';
import { ExplainCard } from './ExplainCard';

interface Props {
  docId: string;
  docTitle: string;
  docKind: string;
  sectionForPage: (pageNo: number) => string | undefined;
  enabled?: boolean;
}

export function LookupLayer({ docId, docTitle, docKind, sectionForPage, enabled = true }: Props) {
  const { pending, clear } = useSelectionLookup({ docId, docTitle, docKind, sectionForPage, enabled });
  const status = useLookup((s) => s.status);
  const intent = useLookup((s) => s.intent);
  const anchor = useLookup((s) => s.anchor);
  const parsed = useLookup((s) => s.parsed);
  const error = useLookup((s) => s.error);
  const ungrounded = useLookup((s) => s.ungrounded);
  const cachedAt = useLookup((s) => s.cachedAt);
  const priorAt = useLookup((s) => s.priorAt);
  const [scrollRoot, setScrollRoot] = useState<HTMLElement | null>(null);

  // The card must live inside the scroller so it travels with the text. (SPEC §6.2)
  useEffect(() => {
    setScrollRoot(document.querySelector<HTMLElement>('.reader-scroll'));
  }, [docId]);

  const close = useCallback(() => {
    useLookup.getState().reset();
  }, []);

  const openPanel = useCallback(
    (question?: string) => {
      const current = useLookup.getState();
      if (!current.intent) return;
      void useChat.getState().openFromCard({
        intent: current.intent,
        sections: current.parsed?.sections,
        whyQuote: current.parsed?.whyQuote,
        question,
      });
      close();
    },
    [close]
  );

  // Esc peels one layer: card first, then the toolbar. (SPEC §6.9)
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (useLookup.getState().status !== 'idle') {
          close();
          return;
        }
        clear();
      }
      if ((event.metaKey || event.ctrlKey) && (event.key === 'e' || event.key === 'E')) {
        if (!pending) return;
        event.preventDefault();
        void useLookup.getState().start(pending.intent, pending.anchor);
        clear();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pending, close, clear]);

  // Clicking away from the card dismisses it; the reader stays where it was.
  useEffect(() => {
    if (status === 'idle') return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-lookup-ui]')) return;
      close();
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [status, close]);

  const drilldown = useCallback(
    (term: string) => {
      if (!intent) return;
      void useChat.getState().openFromCard({
        intent: { ...intent, term, key: term.toLocaleLowerCase(), rawSelection: term, origin: 'drilldown' },
        question: term + ' 在这个语境里具体指什么？',
      });
      close();
    },
    [intent, close]
  );

  const retry = useCallback(() => {
    const current = useLookup.getState();
    if (!current.intent) return;
    void current.start(current.intent, current.anchor ?? undefined, { fresh: true });
  }, []);

  return (
    <>
      {pending && status === 'idle' && (
        <SelectionToolbar
          anchor={pending.anchor}
          scrollRoot={scrollRoot}
          onExplain={() => {
            void useLookup.getState().start(pending.intent, pending.anchor);
            clear();
          }}
          onCopy={() => {
            void navigator.clipboard.writeText(pending.intent.rawSelection);
            clear();
          }}
        />
      )}

      {status !== 'idle' && intent && anchor && (
        <ExplainCard
          anchor={anchor}
          scrollRoot={scrollRoot}
          state={{
            status: status === 'loading' ? 'loading' : status === 'streaming' ? 'streaming' : status === 'error' ? 'error' : 'done',
            intent,
            parsed,
            error,
            ungrounded,
            cachedAt,
            priorAt,
          }}
          onClose={close}
          onRetry={retry}
          onFresh={retry}
          onExplainTerm={drilldown}
          onExpand={() => openPanel()}
          onFollowup={(text) => openPanel(text)}
        />
      )}
    </>
  );
}
