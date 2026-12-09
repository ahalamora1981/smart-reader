import { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { DocMeta } from '../../types/models';
import { useT } from '../../lib/i18n';
import { cn } from '../../lib/utils';
import { InlineTitle } from './InlineTitle';
import { IconButton } from '../ui/IconButton';

const COVER_HEIGHT = 168;

function TextCover({ title, format }: { title: string; format?: string }) {
  return (
    <div
      className="relative flex flex-col justify-between overflow-hidden rounded-[8px] border border-hairline bg-paper px-5 py-4"
      style={{ height: COVER_HEIGHT }}
    >
      <span className="font-mono text-[11.5px] uppercase tracking-[0.18em] text-muted-soft">
        {format === 'md' ? 'MARKDOWN' : 'TEXT'}
      </span>
      <p className="line-clamp-3 font-display text-[19px] leading-[1.25] tracking-[-0.01em] text-ink">{title}</p>
      <div className="space-y-[5px]">
        <div className="h-[2px] w-full rounded-full bg-hairline-strong/60" />
        <div className="h-[2px] w-[86%] rounded-full bg-hairline-strong/60" />
        <div className="h-[2px] w-[58%] rounded-full bg-hairline-strong/60" />
      </div>
    </div>
  );
}

function PdfCover({ doc }: { doc: DocMeta }) {
  if (!doc.coverDataUrl) {
    return (
      <div
        className="flex items-center justify-center rounded-[8px] border border-hairline bg-surface-soft"
        style={{ height: COVER_HEIGHT }}
      >
        <span className="font-mono text-[12.5px] uppercase tracking-[0.16em] text-muted-soft">PDF</span>
      </div>
    );
  }
  return (
    <img
      src={doc.coverDataUrl}
      alt=""
      loading="lazy"
      className="w-full rounded-[8px] border border-hairline bg-paper object-cover object-top"
      style={{ height: COVER_HEIGHT }}
    />
  );
}

export function DocCard({
  doc,
  onOpen,
  onRename,
  onRemove,
}: {
  doc: DocMeta;
  onOpen: (doc: DocMeta) => void;
  onRename: (id: string, title: string) => void;
  onRemove: (doc: DocMeta) => void;
}) {
  const t = useT();
  const [hovered, setHovered] = useState(false);
  const [editSignal, setEditSignal] = useState(0);
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function cancelPendingOpen() {
    if (openTimer.current) {
      clearTimeout(openTimer.current);
      openTimer.current = null;
    }
  }

  function handleClick(event: React.MouseEvent<HTMLElement>) {
    // A double-click on the title means "rename"; never open because of it.
    if (event.detail > 1) {
      cancelPendingOpen();
      return;
    }
    const onTitle = (event.target as HTMLElement).closest('[data-card-title]');
    if (!onTitle) {
      onOpen(doc);
      return;
    }
    // Single click on the title still opens, but waits out the double-click window.
    if (openTimer.current) return;
    openTimer.current = setTimeout(() => {
      openTimer.current = null;
      onOpen(doc);
    }, 220);
  }

  const percent =
    doc.kind === 'pdf' && doc.pageCount
      ? Math.round(((doc.progress.page - 1) / doc.pageCount) * 100)
      : Math.round(doc.progress.ratio * 100);

  const kindLabel =
    doc.kind === 'pdf'
      ? t('library.kindPdf')
      : doc.format === 'md'
        ? t('library.kindMd')
        : t('library.kindTxt');

  const extent =
    doc.kind === 'pdf'
      ? doc.pageCount
        ? t('library.pagesN', { n: doc.pageCount })
        : ''
      : doc.charCount
        ? t('library.charsN', { n: new Intl.NumberFormat(undefined, { notation: 'compact' }).format(doc.charCount) })
        : '';

  return (
    <article
      role="button"
      tabIndex={0}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        cancelPendingOpen();
      }}
      onClick={handleClick}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(doc);
        }
      }}
      data-doc-id={doc.id}
      className="group relative w-full cursor-pointer rounded-lg bg-surface-card p-4 text-left transition-colors duration-150 hover:bg-surface-cream focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25"
    >
      {doc.kind === 'pdf' ? <PdfCover doc={doc} /> : <TextCover title={doc.title} format={doc.format} />}

      <div
        className={cn(
          'absolute right-3 top-3 transition-opacity duration-150',
          hovered ? 'opacity-100' : 'opacity-0'
        )}
      >
        <IconButton
          size={28}
          bordered
          aria-label={t('library.remove')}
          onClick={(event) => {
            event.stopPropagation();
            onRemove(doc);
          }}
        >
          <Trash2 size={13} strokeWidth={1.8} />
        </IconButton>
      </div>

      <div
        className="mt-3.5"
        data-card-title="true"
        onDoubleClick={(event) => {
          event.stopPropagation();
          cancelPendingOpen();
          setEditSignal((value) => value + 1);
        }}
      >
        <InlineTitle
          value={doc.title}
          title={doc.title + ' · ' + t('library.renameHint')}
          editSignal={editSignal}
          onCommit={(next) => onRename(doc.id, next)}
          className="line-clamp-2 font-display text-[19px] leading-[1.28] tracking-[-0.005em] text-ink"
        />
      </div>

      <div className="mt-1.5 flex items-center gap-1.5 text-[14px] text-muted">
        <span>
          {kindLabel}
          {extent ? ' · ' + extent : ''}
        </span>
        {doc.kind === 'pdf' && !doc.hasTextLayer && (
          <span className="rounded-full bg-canvas px-1.5 py-[1px] text-[12.5px] text-muted-soft">
            {t('library.scanned')}
          </span>
        )}
      </div>

      <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-canvas">
        {percent > 0 && (
          <div className="h-full rounded-full bg-primary/80" style={{ width: Math.min(100, percent) + '%' }} />
        )}
      </div>

      <div className="mt-2 flex items-center justify-between text-[13.5px] text-muted">
        <span>
          {doc.kind === 'pdf' && doc.pageCount
            ? t('library.pageN', { n: doc.progress.page })
            : percent + '%'}
        </span>
        <span>{t('library.terms', { n: doc.termCount })}</span>
      </div>
    </article>
  );
}
