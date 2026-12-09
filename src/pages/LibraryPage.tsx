import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { TopNav } from '../components/shell/TopNav';
import { Button } from '../components/ui/Button';
import { DocCard } from '../components/library/DocCard';
import { DocCardSkeleton, DocGrid } from '../components/library/DocGrid';
import { useDocs } from '../lib/store/docs';
import { useT } from '../lib/i18n';
import { toast } from '../lib/toast';
import type { ImportErrorCode } from '../lib/import/importFile';

function PaperStack() {
  return (
    <div className="relative mx-auto mt-14 h-[120px] w-[204px] sm:mt-16 sm:h-[136px] sm:w-[232px]" aria-hidden="true">
      <div className="absolute inset-x-7 top-4 h-[104px] rounded-[6px] border border-hairline bg-surface-soft/70" />
      <div className="absolute inset-x-3.5 top-2 h-[104px] rounded-[6px] border border-hairline bg-surface-card" />
      <div className="absolute inset-x-0 top-0 h-[106px] rounded-[6px] border border-hairline bg-paper px-5 pt-5 shadow-page">
        <div className="h-[3px] w-[46%] rounded-full bg-ink/25" />
        <div className="mt-2.5 space-y-[7px]">
          <div className="h-[2px] w-full rounded-full bg-hairline-strong/70" />
          <div className="h-[2px] w-[92%] rounded-full bg-hairline-strong/70" />
          <div className="flex items-center gap-1">
            <div className="h-[2px] w-[38%] rounded-full bg-hairline-strong/70" />
            <div className="h-[2px] w-[16%] rounded-full bg-primary/55" />
            <div className="h-[2px] w-[20%] rounded-full bg-hairline-strong/70" />
          </div>
          <div className="h-[2px] w-[86%] rounded-full bg-hairline-strong/70" />
          <div className="h-[2px] w-[64%] rounded-full bg-hairline-strong/70" />
        </div>
      </div>
    </div>
  );
}

export function LibraryPage() {
  const t = useT();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const status = useDocs((s) => s.status);
  const docs = useDocs((s) => s.docs);
  const jobs = useDocs((s) => s.jobs);
  const load = useDocs((s) => s.load);
  const importFrom = useDocs((s) => s.importFrom);
  const rename = useDocs((s) => s.rename);
  const remove = useDocs((s) => s.remove);
  const undoRemove = useDocs((s) => s.undoRemove);

  useEffect(() => {
    void load();
  }, [load]);

  function errorText(code: ImportErrorCode, name: string) {
    switch (code) {
      case 'too-large':
        return t('library.errTooLarge');
      case 'quota':
        return t('library.errQuota');
      case 'unsupported':
        return t('library.errUnsupported');
      default:
        return t('library.errFailed', { name });
    }
  }

  async function handleFiles(files: FileList | File[] | null) {
    const list = files ? Array.from(files) : [];
    if (list.length === 0) return;

    const summary = await importFrom(list);

    for (const failure of summary.errors) {
      toast(errorText(failure.code, failure.name), { tone: 'error' });
    }
    if (summary.existing[0]) {
      toast(t('library.duplicate', { title: summary.existing[0].title }));
    }
    if (summary.imported.length === 1 && list.length === 1) {
      navigate('/read/' + summary.imported[0].id);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void handleFiles(event.dataTransfer.files);
  }

  const totalTerms = docs.reduce((sum, doc) => sum + doc.termCount, 0);
  const hasDocs = docs.length > 0 || jobs.length > 0;

  return (
    <div
      className="min-h-screen bg-canvas"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <TopNav />

      {hasDocs ? (
        <main className="mx-auto max-w-[1200px] px-4 pb-24 pt-9 sm:px-6 lg:px-8 lg:pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-7">
            <div>
              <p className="font-mono text-[12.5px] uppercase tracking-[0.18em] text-muted-soft">LIBRARY</p>
              <h1 className="mt-3 font-display text-[38px] leading-[1.1] tracking-[-0.018em] text-ink sm:text-[42px]">
                {t('library.heading')}
              </h1>
              <p className="mt-2 text-[15px] text-muted">
                {t('library.docsCount', { n: docs.length, m: totalTerms })}
              </p>
            </div>
            <Button onClick={() => inputRef.current?.click()}>{t('library.open')}</Button>
          </div>

          <div className="border-t border-hairline pt-7">
            <DocGrid>
              {jobs.map((job) => (
                <DocCardSkeleton key={job.id} name={job.name} label={t('library.importing')} />
              ))}
              {docs.map((doc) => (
                <DocCard
                  key={doc.id}
                  doc={doc}
                  onOpen={(item) => navigate('/read/' + item.id)}
                  onRename={(id, title) => void rename(id, title)}
                  onRemove={(item) => {
                    remove(item.id);
                    toast(t('library.removed', { title: item.title }), {
                      action: { label: t('library.undo'), onClick: () => undoRemove(item.id) },
                      duration: 6000,
                    });
                  }}
                />
              ))}
            </DocGrid>
          </div>
        </main>
      ) : (
        <main className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1200px] flex-col items-center justify-center px-6 pb-28">
          <div className="w-full max-w-[560px] text-center">
            <p className="font-mono text-[12.5px] uppercase tracking-[0.18em] text-muted-soft">
              {t('library.eyebrow')}
            </p>

            <h1 className="mt-5 text-balance font-display text-[42px] leading-[1.08] tracking-[-0.022em] text-ink sm:text-[54px]">
              {t('library.title')}
            </h1>

            <p className="mx-auto mt-4 max-w-[480px] text-pretty font-reading text-[18px] leading-[1.7] text-body sm:text-[19px]">
              {t('library.desc')}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-3">
              <Button onClick={() => inputRef.current?.click()}>{t('library.open')}</Button>
              <Link
                to="/design"
                className="text-[15px] text-primary underline-offset-4 transition-opacity duration-150 hover:underline"
              >
                {t('library.designLink')}
              </Link>
            </div>

            <p className="mt-6 text-[14px] text-muted-soft">{t('library.hint')}</p>

            {status === 'loading' ? (
              <div className="mx-auto mt-12 grid max-w-[640px] grid-cols-3 gap-3 opacity-60">
                <div className="h-[120px] animate-pulse rounded-lg bg-surface-card" />
                <div className="h-[120px] animate-pulse rounded-lg bg-surface-card" />
                <div className="h-[120px] animate-pulse rounded-lg bg-surface-card" />
              </div>
            ) : (
              <PaperStack />
            )}
          </div>
        </main>
      )}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".pdf,.md,.markdown,.txt"
        className="hidden"
        onChange={(event) => {
          void handleFiles(event.target.files);
          event.target.value = '';
        }}
      />

      {dragging && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-canvas/85 backdrop-blur-[3px]">
          <div
            className="flex flex-col items-center rounded-xl border border-dashed border-primary/50 px-16 py-14"
            onDragOver={(event) => event.preventDefault()}
          >
            <p className="font-display text-[32px] tracking-[-0.01em] text-ink">{t('library.dropTitle')}</p>
            <p className="mt-2 text-[15px] text-muted">{t('library.dropSub')}</p>
          </div>
        </div>
      )}
    </div>
  );
}
