import { useCallback, useEffect, useRef, useState } from 'react';
import type { LookupIntent } from '../../types/models';
import { normalizeTerm } from '../../lib/lookup/normalize';
import { offsetFromNode, paragraphAt, readPageText, sentenceAt } from '../../lib/lookup/context';

export interface PendingSelection {
  intent: LookupIntent;
  anchor: { x: number; y: number; w: number; h: number };
}

interface Options {
  docId: string;
  docTitle: string;
  docKind: string;
  sectionForPage: (pageNo: number) => string | undefined;
  enabled?: boolean;
}

/**
 * Watches text selections inside the reader and turns them into a lookup
 * intent plus a viewport anchor for the toolbar. (SPEC §6.1.1)
 */
export function useSelectionLookup({ docId, docTitle, docKind, sectionForPage, enabled = true }: Options) {
  const [pending, setPending] = useState<PendingSelection | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setPending(null);
  }, []);

  const inspect = useCallback(() => {
    if (!enabled) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setPending(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const startNode = range.startContainer;
    const startElement =
      startNode.nodeType === Node.TEXT_NODE ? startNode.parentElement : (startNode as HTMLElement);
    if (!startElement?.closest('.reader-scroll')) {
      setPending(null);
      return;
    }

    const pageElement = startElement.closest('[data-page]') as HTMLElement | null;
    const textLayer = startElement.closest('.textLayer') as HTMLElement | null;
    const pageNo = pageElement ? Number(pageElement.dataset.page) : null;

    const raw = selection.toString();
    const normalized = normalizeTerm(raw);
    if (!normalized) {
      setPending(null);
      return;
    }

    let sentence = '';
    let paragraph = '';
    if (textLayer) {
      try {
        const pageText = readPageText(textLayer);
        const offset = offsetFromNode(pageText, range.startContainer, range.startOffset) ?? 0;
        sentence = sentenceAt(pageText.text, offset).value;
        paragraph = paragraphAt(pageText, offset);
      } catch (error) {
        console.warn('[lookup] context extraction failed', error);
      }
    }

    const rect = range.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      setPending(null);
      return;
    }

    setPending({
      anchor: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
      intent: {
        docId,
        docTitle,
        docKind,
        term: normalized.term,
        key: normalized.key,
        rawSelection: raw,
        pageNo,
        sentence: sentence || raw.trim(),
        paragraph: paragraph || sentence || raw.trim(),
        sectionTitle: pageNo ? sectionForPage(pageNo) : undefined,
        rect: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
        origin: 'select',
      },
    });
  }, [docId, docTitle, docKind, enabled, sectionForPage]);

  useEffect(() => {
    if (!enabled) return;

    const onPointerUp = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-lookup-ui]')) return;
      if (timer.current) clearTimeout(timer.current);
      // 150ms: let the browser finish updating the selection. (SPEC §6.1.1)
      timer.current = setTimeout(inspect, 150);
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key.startsWith('Arrow') || event.key === 'a' || event.key === 'A') {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(inspect, 150);
      }
    };

    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('keyup', onKeyUp);
    return () => {
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('keyup', onKeyUp);
      if (timer.current) clearTimeout(timer.current);
    };
  }, [enabled, inspect]);

  return { pending, clear };
}
