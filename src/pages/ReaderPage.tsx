import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { List, Loader2, ScanText, X } from 'lucide-react';
import type { DocProgress, ZoomPreset } from '../types/models';
import { useDocs } from '../lib/store/docs';
import { useReader } from '../lib/store/reader';
import { useSettings } from '../lib/store/settings';
import { disposePdf, getPdf, readLayout, readOutline } from '../lib/pdf/pdfSession';
import { PdfViewer } from '../components/pdf/PdfViewer';
import { ReaderTopBar } from '../components/reader/ReaderTopBar';
import { TocDrawer } from '../components/reader/TocDrawer';
import { SelectionInk } from '../components/pdf/SelectionInk';
import { SettingsModal } from '../components/shell/SettingsModal';
import { LookupLayer } from '../components/lookup/LookupLayer';
import { TermHover } from '../components/lookup/TermHover';
import { GlossaryPanel } from '../components/glossary/GlossaryPanel';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useScan } from '../lib/store/scan';
import { useTerms } from '../lib/store/terms';
import { toast } from '../lib/toast';
import { AiPanel } from '../components/ai/AiPanel';
import { useChat } from '../lib/store/chat';
import { Button } from '../components/ui/Button';
import { useT } from '../lib/i18n';
import type { MessageKey } from '../lib/i18n';
import { cn, formatBytes, formatDate } from '../lib/utils';

const STEPS = [50, 75, 100, 125, 150, 200, 250, 300];

function nextStep(percent: number, direction: 1 | -1): ZoomPreset {
  if (direction === 1) return STEPS.find((step) => step > percent + 0.5) ?? 300;
  return [...STEPS].reverse().find((step) => step < percent - 0.5) ?? 50;
}

export function ReaderPage() {
  const { docId = '' } = useParams();
  const navigate = useNavigate();
  const t = useT();
  const locale = useSettings((s) => s.locale);

  const status = useDocs((s) => s.status);
  const docs = useDocs((s) => s.docs);
  const loadDocs = useDocs((s) => s.load);
  const saveProgress = useDocs((s) => s.saveProgress);
  const rename = useDocs((s) => s.rename);
  const doc = docs.find((item) => item.id === docId);

  const open = useReader((s) => s.open);
  const reset = useReader((s) => s.reset);
  const setOutline = useReader((s) => s.setOutline);
  const zoom = useReader((s) => s.zoom);
  const setZoom = useReader((s) => s.setZoom);
  const outline = useReader((s) => s.outline);
  const numPages = useReader((s) => s.numPages);
  const currentPage = useReader((s) => s.currentPage);
  const requestScroll = useReader((s) => s.requestScroll);

  const chatOpen = useChat((s) => s.open);
  const activeId = useChat((s) => s.activeId);
  const threads = useChat((s) => s.threads);
  const trail = useChat((s) => s.trail);
  const chatStreaming = useChat((s) => s.streaming);
  const chatError = useChat((s) => s.error);
  const conversation = activeId ? threads[activeId] : undefined;

  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [scalePercent, setScalePercent] = useState(100);
  const [tocOpen, setTocOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [confirmScan, setConfirmScan] = useState(false);
  const scanEnabled = useSettings((s) => s.scanEnabled);
  const setScanEnabled = useSettings((s) => s.setScanEnabled);
  const [hintOpen, setHintOpen] = useState(false);

  useEffect(() => {
    if (status === 'idle') void loadDocs();
  }, [status, loadDocs]);

  const hintKey = 'sr.scanned.' + docId;

  useEffect(() => {
    if (!doc || doc.kind !== 'pdf') return;
    let cancelled = false;
    setPhase('loading');

    void (async () => {
      try {
        const pdf = await getPdf(doc.id);
        const [layout, entries] = await Promise.all([readLayout(pdf), readOutline(pdf)]);
        if (cancelled) return;
        open({ docId: doc.id, sizes: layout.sizes, zoom: doc.progress.zoom });
        setOutline(entries);
        setPhase('ready');
        void useTerms.getState().load(doc.id);
      } catch (error) {
        console.error('[reader] open failed', error);
        if (!cancelled) setPhase('error');
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.id]);

  useEffect(() => {
    if (!doc || doc.kind !== 'pdf') return;
    if (doc.hasTextLayer) return;
    setHintOpen(sessionStorage.getItem(hintKey) !== '1');
  }, [doc, docId, hintKey]);

  useEffect(() => {
    return () => {
      const id = useReader.getState().docId;
      if (id) disposePdf(id);
      useScan.getState().reset();
      if (id) useTerms.getState().forget(id);
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pre-scan is a 3-page window around wherever you land — after a short dwell,
  // so flying past pages never costs a call. (SPEC §6.1.2)
  useEffect(() => {
    if (phase !== 'ready' || !doc || doc.kind !== 'pdf') return;
    const timer = window.setTimeout(() => {
      useScan.getState().scanAround(doc.id, currentPage, numPages);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [phase, doc, currentPage, numPages]);

  const handleScale = useCallback((scale: number) => {
    setScalePercent(Math.round(scale * 100));
  }, []);

  const handleProgress = useCallback(
    (progress: DocProgress) => {
      saveProgress(docId, progress);
    },
    [docId, saveProgress]
  );

  const sectionForPage = useCallback(
    (pageNo: number) => {
      let title: string | undefined;
      for (const entry of outline) {
        if (entry.pageNo && entry.pageNo <= pageNo) title = entry.title;
      }
      return title;
    },
    [outline]
  );

  const jumpTo = useCallback(
    (page: number) => {
      requestScroll?.(page);
    },
    [requestScroll]
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey)) return;
      if (event.key === '=' || event.key === '+') {
        event.preventDefault();
        setZoom(nextStep(scalePercent, 1));
      } else if (event.key === '-') {
        event.preventDefault();
        setZoom(nextStep(scalePercent, -1));
      } else if (event.key === '0') {
        event.preventDefault();
        setZoom('fit-width');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [scalePercent, setZoom]);

  const dismissHint = () => {
    sessionStorage.setItem(hintKey, '1');
    setHintOpen(false);
  };

  const meta = useMemo(() => {
    if (!doc) return [];
    const items: Array<[MessageKey, string]> = [['doc.size', formatBytes(doc.sizeBytes)]];
    if (doc.kind === 'pdf') {
      items.unshift(['doc.pages', String(doc.pageCount ?? '—')]);
    } else {
      items.unshift(['doc.chars', String(doc.charCount ?? 0)]);
    }
    items.push(['doc.added', formatDate(doc.createdAt, locale)]);
    return items;
  }, [doc, locale]);

  const back = () => navigate('/');

  if (status === 'ready' && !doc) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6">
        <p className="font-serif text-[22px] text-ink">{t('doc.notFound')}</p>
        <Button variant="secondary" onClick={back}>
          {t('doc.back')}
        </Button>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <Loader2 size={16} className="animate-spin text-muted" />
      </div>
    );
  }

  const isPdf = doc.kind === 'pdf';

  // Ctrl / Cmd + wheel zooms the document, not the browser. (SPEC §6.8)
  useEffect(() => {
    if (phase !== 'ready' || !isPdf) return;
    let lastApplied = 0;

    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();

      const now = performance.now();
      if (now - lastApplied < 80) return;
      lastApplied = now;

      const reader = useReader.getState();
      const base = typeof reader.zoom === 'number' ? reader.zoom : scalePercent;
      const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
      const next = Math.min(300, Math.max(50, Math.round(base * factor)));
      if (next !== base) reader.setZoom(next);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [phase, isPdf, scalePercent]);

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-canvas">
      <ReaderTopBar
        title={doc.title}
        numPages={isPdf ? numPages : 1}
        currentPage={isPdf ? currentPage : 1}
        zoom={zoom}
        scalePercent={scalePercent}
        hasOutline={outline.length > 0}
        scanEnabled={scanEnabled}
        termCount={doc.termCount}
        onToggleScan={() => {
          if (scanEnabled) {
            setScanEnabled(false);
            useScan.getState().stop();
            toast(t('toast.scanOff'));
            return;
          }
          setConfirmScan(true);
        }}
        onOpenGlossary={() => setGlossaryOpen(true)}
        onBack={back}
        onJump={jumpTo}
        onZoom={setZoom}
        onToggleChat={() => {
          if (chatOpen) {
            useChat.getState().close();
            return;
          }
          const page = useReader.getState().currentPage;
          void useChat.getState().openDocument({
            docId: doc.id,
            docTitle: doc.title,
            pageNo: page || null,
            sectionTitle: sectionForPage(page),
          });
        }}
        chatOpen={chatOpen}
        onOpenSettings={() => setSettingsOpen(true)}
        onRename={(next) => void rename(doc.id, next)}
      />

      {isPdf && phase === 'ready' && (
        <div className="relative min-h-0 flex-1">
          <PdfViewer
            docId={doc.id}
            initial={doc.progress}
            onProgress={handleProgress}
            onScaleChange={handleScale}
          />

          {hintOpen && (
            <div className="pointer-events-auto absolute left-1/2 top-4 z-30 w-[min(440px,calc(100%-24px))] -translate-x-1/2">
              <div className="flex items-start gap-2.5 rounded-[10px] border border-hairline bg-canvas/95 px-3.5 py-3 shadow-card backdrop-blur">
                <ScanText size={14} strokeWidth={1.7} className="mt-[2px] shrink-0 text-muted" />
                <p className="flex-1 text-[12.5px] leading-relaxed text-body">{t('reader.scanned')}</p>
                <button
                  type="button"
                  onClick={dismissHint}
                  aria-label={t('reader.dismiss')}
                  className="-mr-1 -mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] text-muted-soft transition-colors duration-150 hover:bg-surface-soft hover:text-ink"
                >
                  <X size={12} strokeWidth={2} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {isPdf && phase === 'loading' && (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
          <Loader2 size={15} className="animate-spin text-muted-soft" />
          <p className="font-mono text-[11px] text-muted-soft">{t('reader.opening')}</p>
        </div>
      )}

      {isPdf && phase === 'error' && (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
          <p className="font-serif text-[20px] text-ink">{t('reader.error')}</p>
          <p className="max-w-[320px] text-[12.5px] leading-relaxed text-muted">{t('reader.errorHint')}</p>
          <Button variant="secondary" className="mt-2" onClick={back}>
            {t('doc.back')}
          </Button>
        </div>
      )}

      {!isPdf && (
        <div className="min-h-0 flex-1 overflow-y-auto px-6 py-10">
          <div className="mx-auto max-w-[520px]">
            {doc.coverDataUrl ? (
              <img src={doc.coverDataUrl} alt="" className="mx-auto w-[180px] rounded-[6px] shadow-page" />
            ) : null}
            <h1 className="mt-6 font-serif text-[26px] leading-tight text-ink">{doc.title}</h1>
            <dl className="mt-5 space-y-1.5">
              {meta.map(([key, value]) => (
                <div key={key} className="flex gap-3 text-[12px]">
                  <dt className="w-[52px] shrink-0 text-muted-soft">{t(key)}</dt>
                  <dd className="text-body">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 border-t border-hairline pt-4 font-mono text-[11px] text-muted-soft">
              {t('reader.textSoon')}
            </p>
          </div>
        </div>
      )}

      {isPdf && phase === 'ready' && <SelectionInk />}

      {isPdf && phase === 'ready' && (
        <LookupLayer
          docId={doc.id}
          docTitle={doc.title}
          docKind="pdf"
          sectionForPage={sectionForPage}
        />
      )}

      {/* Always in the same place — the drawer's header makes room for it. */}
      {isPdf && phase === 'ready' && (
        <button
          type="button"
          onClick={() => setTocOpen((open) => !open)}
          aria-label={t('reader.toc')}
          aria-pressed={tocOpen}
          title={t('reader.toc')}
          className={cn(
            'fixed left-4 top-[72px] z-[57] flex h-10 w-10 items-center justify-center rounded-[10px] border border-hairline bg-canvas transition-colors duration-150 hover:border-hairline-strong hover:text-primary sm:top-[92px]',
            tocOpen ? 'text-ink shadow-none' : 'text-muted shadow-sheet'
          )}
        >
          <List size={19} strokeWidth={1.8} />
        </button>
      )}

      {isPdf && phase === 'ready' && (
        <TermHover docId={doc.id} docTitle={doc.title} sectionForPage={sectionForPage} />
      )}

      <GlossaryPanel
        open={glossaryOpen}
        docId={doc.id}
        docTitle={doc.title}
        onClose={() => setGlossaryOpen(false)}
      />

      {chatOpen && conversation && (
        <AiPanel
          conversation={conversation}
          breadcrumb={trail.map((id) => threads[id]?.title ?? '…')}
          streaming={chatStreaming}
          error={chatError}
          onAsk={(text) => void useChat.getState().ask(text)}
          onBack={() => void useChat.getState().back()}
          onClose={() => useChat.getState().close()}
          onDrilldown={(term) => void useChat.getState().drilldown(term)}
          onLevel={(level) => useChat.getState().setLevel(level)}
          onClear={() => useChat.getState().clearThread()}
          onRetry={() => {
            const last = [...conversation.messages].reverse().find((message) => message.role === 'user');
            if (last) void useChat.getState().ask(last.content);
          }}
        />
      )}

      <TocDrawer
        open={tocOpen}
        outline={outline}
        currentPage={currentPage}
        numPages={numPages}
        onClose={() => setTocOpen(false)}
        onJump={jumpTo}
      />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <ConfirmDialog
        open={confirmScan}
        title={t('scan.confirmTitle')}
        body={t('scan.confirmBody')}
        confirmLabel={t('scan.confirmOk')}
        onCancel={() => setConfirmScan(false)}
        onConfirm={() => {
          setConfirmScan(false);
          setScanEnabled(true);
          toast(t('toast.scanOn'));
        }}
      />
    </div>
  );
}
