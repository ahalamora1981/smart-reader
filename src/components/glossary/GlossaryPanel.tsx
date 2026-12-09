import { useEffect, useMemo, useState } from 'react';
import { Download, Trash2, X } from 'lucide-react';
import type { LookupIntent, TermEntry } from '../../types/models';
import { deleteLookupData, listTerms, upsertTerm } from '../../lib/db/lookupRepo';
import { patchDoc } from '../../lib/db/docsRepo';
import { useDocs } from '../../lib/store/docs';
import { useScan } from '../../lib/store/scan';
import { useTerms } from '../../lib/store/terms';
import { useReader } from '../../lib/store/reader';
import { useChat } from '../../lib/store/chat';
import { useSettings } from '../../lib/store/settings';
import { IconButton } from '../ui/IconButton';
import { Toggle } from '../ui/Toggle';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { toast } from '../../lib/toast';
import { useT } from '../../lib/i18n';
import { cn } from '../../lib/utils';

interface Props {
  open: boolean;
  docId: string;
  docTitle: string;
  onClose: () => void;
}

interface Row {
  key: string;
  term: string;
  gloss: string;
  pageNo: number | null;
}

export function GlossaryPanel({ open, docId, docTitle, onClose }: Props) {
  const t = useT();
  const [terms, setTerms] = useState<TermEntry[]>([]);
  const [confirmScan, setConfirmScan] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const pages = useScan((s) => s.pages);
  const scanEnabled = useSettings((s) => s.scanEnabled);
  const setScanEnabled = useSettings((s) => s.setScanEnabled);

  const reload = () => {
    void listTerms(docId)
      .then(setTerms)
      .catch(() => setTerms([]));
  };

  useEffect(() => {
    if (!open) return;
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, docId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // 划过的词 (explained) and 预扫描的词 (candidates) stay in separate lists.
  const explained = useMemo<Row[]>(
    () =>
      [...terms]
        .sort((a, b) => (a.pageNo ?? 0) - (b.pageNo ?? 0) || a.term.localeCompare(b.term))
        .map((entry) => ({
          key: entry.key,
          term: entry.term,
          gloss: entry.gloss ?? entry.definition,
          pageNo: entry.pageNo,
        })),
    [terms]
  );

  const candidates = useMemo<Row[]>(() => {
    const known = new Set(terms.map((entry) => entry.key));
    const map = new Map<string, Row>();
    for (const [key, page] of Object.entries(pages)) {
      if (!key.startsWith(docId + ':') || page.status !== 'ready') continue;
      for (const item of page.items) {
        const itemKey = item.term.toLocaleLowerCase();
        if (known.has(itemKey) || map.has(itemKey)) continue;
        map.set(itemKey, { key: itemKey, term: item.term, gloss: item.gloss, pageNo: page.pageNo });
      }
    }
    return [...map.values()].sort(
      (a, b) => (a.pageNo ?? 0) - (b.pageNo ?? 0) || a.term.localeCompare(b.term)
    );
  }, [pages, terms, docId]);

  if (!open) return null;

  const openTerm = (row: Row) => {
    const intent: LookupIntent = {
      docId,
      docTitle,
      docKind: 'pdf',
      term: row.term,
      key: row.key,
      rawSelection: row.term,
      pageNo: row.pageNo,
      sentence: row.gloss,
      paragraph: row.gloss,
      rect: { x: 0, y: 0, w: 0, h: 0 },
      origin: 'drilldown',
    };
    void useChat.getState().openFromCard({ intent, question: row.term + ' 在这篇文档里具体指什么？' });
    onClose();
  };

  /** Asking about a scanned word promotes it into the explained list. */
  const promote = (row: Row) => {
    void upsertTerm({
      docId,
      key: row.key,
      term: row.term,
      definition: row.gloss,
      gloss: row.gloss,
      pageNo: row.pageNo,
      sentence: row.gloss,
      source: 'scan',
    })
      .then(() => {
        reload();
        void useTerms.getState().load(docId);
        void patchDoc(docId, { termCount: Math.max(1, terms.length + 1) }).catch(() => undefined);
      })
      .catch(() => undefined);
    openTerm(row);
  };

  const clearAll = () => {
    setConfirmClear(false);
    void deleteLookupData(docId)
      .then(() => {
        useScan.getState().reset();
        void useTerms.getState().load(docId);
        setTerms([]);
        useDocs.getState().applyTermCount(docId, 0);
        void patchDoc(docId, { termCount: 0 }).catch(() => undefined);
        toast(t('glossary.cleared'));
      })
      .catch(() => undefined);
  };

  const exportMarkdown = () => {
    const lines = ['# ' + t('glossary.title') + ' — ' + docTitle, '', '## ' + t('glossary.sectionQuery'), ''];
    for (const row of explained) {
      lines.push('### ' + row.term + (row.pageNo ? '  ·  ' + t('library.pageN').replace('{n}', String(row.pageNo)) : ''));
      lines.push(row.gloss, '');
    }
    if (candidates.length > 0) {
      lines.push('## ' + t('glossary.sectionScan'), '');
      for (const row of candidates) {
        lines.push('### ' + row.term + (row.pageNo ? '  ·  ' + t('library.pageN').replace('{n}', String(row.pageNo)) : ''));
        lines.push(row.gloss, '');
      }
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = docTitle.replace(/[\\/:*?"<>|]/g, '_').slice(0, 60) + '.md';
    link.click();
    URL.revokeObjectURL(url);
  };

  const total = explained.length + candidates.length;

  const section = (label: string, rows: Row[], kind: 'query' | 'scan') =>
    rows.length > 0 && (
      <div key={kind} className={cn('px-2', kind === 'scan' && 'mt-2')}>
        <div className="flex items-center gap-2 px-2 pb-2 pt-3">
          {kind === 'query' ? (
            <span className="h-[14px] w-[2px] rounded-full bg-primary" />
          ) : (
            <span className="h-[14px] w-[2px] border-l-2 border-dashed border-primary/45" />
          )}
          <span
            className={cn(
              'text-[13.5px] tracking-[0.02em]',
              kind === 'query' ? 'font-medium text-ink' : 'text-muted'
            )}
          >
            {label}
          </span>
          <span className="font-mono text-[12px] text-muted-soft">{rows.length}</span>
        </div>

        <div className={cn(kind === 'query' ? 'space-y-1' : 'space-y-0.5')}>
          {rows.map((row) => (
            <button
              key={kind + row.key}
              type="button"
              onClick={() => (kind === 'scan' ? promote(row) : openTerm(row))}
              className={cn(
                'block w-full text-left transition-colors duration-150',
                kind === 'query'
                  ? 'rounded-[8px] border border-hairline bg-surface-soft px-3.5 py-2.5 hover:border-hairline-strong'
                  : 'rounded-[6px] border-l border-dashed border-primary/30 py-2 pl-3 pr-2 hover:bg-surface-soft'
              )}
            >
              <div className="flex items-baseline gap-2">
                <span
                  className={cn(
                    kind === 'query' ? 'text-[17px] text-ink' : 'text-[16px] text-body'
                  )}
                >
                  {row.term}
                </span>
                {row.pageNo && (
                  <span className="font-mono text-[12.5px] text-muted-soft">
                    {t('library.pageN').replace('{n}', String(row.pageNo))}
                  </span>
                )}
              </div>
              <p
                className={cn(
                  'mt-1 line-clamp-2 leading-[1.55]',
                  kind === 'query' ? 'text-[14.5px] text-body' : 'text-[14px] text-muted'
                )}
              >
                {row.gloss}
              </p>
            </button>
          ))}
        </div>
      </div>
    );

  return (
    <>
      <div
        className="fixed inset-0 z-[75] flex items-center justify-center bg-ink/12 px-4 py-6 backdrop-blur-[2px]"
        onClick={onClose}
      >
        <div
          onClick={(event) => event.stopPropagation()}
          className="flex max-h-[86vh] w-full max-w-[660px] flex-col overflow-hidden rounded-xl border border-hairline bg-canvas shadow-sheet"
        >
          <header className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-3.5">
            <div>
              <h2 className="font-display text-[26px] leading-tight text-ink">{t('glossary.title')}</h2>
              <p className="mt-1.5 text-[14px] text-muted">
                {t('glossary.count')
                  .replace('{n}', String(total))
                  .replace('{m}', String(explained.length))}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <IconButton size={36} aria-label={t('glossary.clear')} onClick={() => setConfirmClear(true)}>
                <Trash2 size={18} strokeWidth={1.8} />
              </IconButton>
              <IconButton size={36} aria-label={t('glossary.export')} onClick={exportMarkdown} disabled={total === 0}>
                <Download size={18} strokeWidth={1.8} />
              </IconButton>
              <IconButton size={36} aria-label={t('common.close')} onClick={onClose}>
                <X size={18} strokeWidth={1.9} />
              </IconButton>
            </div>
          </header>

          <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-2.5">
            <span className="text-[15px] text-body">{t('glossary.scanToggle')}</span>
            <Toggle
              checked={scanEnabled}
              label={t('reader.scan')}
              onChange={(value) => {
                if (value) {
                  setConfirmScan(true);
                  return;
                }
                setScanEnabled(false);
                useScan.getState().stop();
                toast(t('toast.scanOff'));
              }}
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
            {total === 0 ? (
              <p className="px-4 py-12 text-center text-[15px] text-muted">{t('glossary.empty')}</p>
            ) : (
              <>
                {section(t('glossary.sectionQuery'), explained, 'query')}
                {section(t('glossary.sectionScan'), candidates, 'scan')}
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmScan}
        title={t('scan.confirmTitle')}
        body={t('scan.confirmBody')}
        confirmLabel={t('scan.confirmOk')}
        onCancel={() => setConfirmScan(false)}
        onConfirm={() => {
          setConfirmScan(false);
          setScanEnabled(true);
          const reader = useReader.getState();
          useScan.getState().scanAround(docId, reader.currentPage || 1, reader.sizes.length);
          toast(t('toast.scanOn'));
        }}
      />

      <ConfirmDialog
        open={confirmClear}
        title={t('glossary.clearTitle')}
        body={t('glossary.clearBody')}
        confirmLabel={t('glossary.clear')}
        onCancel={() => setConfirmClear(false)}
        onConfirm={clearAll}
      />
    </>
  );
}
