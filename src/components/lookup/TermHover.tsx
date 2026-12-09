import { useCallback, useEffect, useRef, useState } from 'react';
import type { LookupIntent } from '../../types/models';
import { useLookup } from '../../lib/store/lookup';
import { offsetFromNode, paragraphAt, readPageText, sentenceAt } from '../../lib/lookup/context';
import { GlossTip } from './GlossTip';
import { clamp } from '../../lib/utils';

interface Props {
  docId: string;
  docTitle: string;
  sectionForPage: (pageNo: number) => string | undefined;
}

interface Tip {
  term: string;
  gloss: string;
  x: number;
  y: number;
  mark: HTMLElement;
}

/**
 * Hover shows a one-line gloss; clicking asks for the full card. Both are
 * delegated from the document so re-rendered pages need no wiring.
 * (SPEC §6.1.3)
 */
export function TermHover({ docId, docTitle, sectionForPage }: Props) {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const schedule = useCallback((next: () => void, delay: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(next, delay);
  }, []);

  useEffect(() => {
    const onOver = (event: PointerEvent) => {
      const mark = (event.target as HTMLElement | null)?.closest?.('.term-mark') as HTMLElement | null;
      if (!mark) return;
      if (hideTimer.current) clearTimeout(hideTimer.current);
      const rect = mark.getBoundingClientRect();
      schedule(() => {
        setTip({
          term: mark.dataset.term ?? '',
          gloss: mark.dataset.gloss ?? '',
          x: clamp(rect.left + rect.width / 2, 180, window.innerWidth - 180),
          y: rect.top - 6,
          mark,
        });
      }, 220);
    };

    const onOut = (event: PointerEvent) => {
      const mark = (event.target as HTMLElement | null)?.closest?.('.term-mark');
      if (!mark) return;
      if (timer.current) clearTimeout(timer.current);
      // Long enough to travel up into the tip itself.
      hideTimer.current = setTimeout(() => setTip(null), 260);
    };

    document.addEventListener('pointerover', onOver);
    document.addEventListener('pointerout', onOut);
    return () => {
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('pointerout', onOut);
      if (timer.current) clearTimeout(timer.current);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, [schedule]);

  const explain = useCallback(
    (mark: HTMLElement) => {
      const term = mark.dataset.term ?? mark.textContent ?? '';
      if (!term.trim()) return;
      const pageElement = mark.closest('[data-page]') as HTMLElement | null;
      const layer = mark.closest('.textLayer') as HTMLElement | null;
      const pageNo = pageElement ? Number(pageElement.dataset.page) : null;

      let sentence = '';
      let paragraph = '';
      if (layer) {
        try {
          const pageText = readPageText(layer);
          const offset = offsetFromNode(pageText, mark.firstChild ?? mark, 0) ?? 0;
          sentence = sentenceAt(pageText.text, offset).value;
          paragraph = paragraphAt(pageText, offset);
        } catch {
          /* context is optional */
        }
      }

      const rect = mark.getBoundingClientRect();
      const intent: LookupIntent = {
        docId,
        docTitle,
        docKind: 'pdf',
        term,
        key: term.toLocaleLowerCase(),
        rawSelection: term,
        pageNo,
        sentence: sentence || term,
        paragraph: paragraph || sentence || term,
        sectionTitle: pageNo ? sectionForPage(pageNo) : undefined,
        rect: { x: rect.left, y: rect.top, w: rect.width, h: rect.height },
        origin: 'scan',
      };
      setTip(null);
      void useLookup.getState().start(intent, intent.rect);
    },
    [docId, docTitle, sectionForPage]
  );

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const mark = (event.target as HTMLElement | null)?.closest?.('.term-mark') as HTMLElement | null;
      if (!mark) return;
      event.preventDefault();
      explain(mark);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [explain]);

  if (!tip) return null;

  return (
    <div
      data-lookup-ui
      style={{ left: tip.x, top: tip.y, transform: 'translate(-50%, -100%)' }}
      className="fixed z-[66]"
      onPointerEnter={() => {
        if (hideTimer.current) clearTimeout(hideTimer.current);
      }}
      onPointerLeave={() => {
        hideTimer.current = setTimeout(() => setTip(null), 180);
      }}
    >
      <GlossTip
        term={tip.term}
        gloss={tip.gloss}
        onExpand={() => {
          const mark = tip.mark;
          setTip(null);
          explain(mark);
        }}
      />
    </div>
  );
}
