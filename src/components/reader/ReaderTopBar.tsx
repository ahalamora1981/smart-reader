import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, BookMarked, ChevronDown, MessageSquare, Minus, List, Plus, Settings2 } from 'lucide-react';
import type { ZoomPreset } from '../../types/models';
import { IconButton } from '../ui/IconButton';
import { Toggle } from '../ui/Toggle';
import { useT } from '../../lib/i18n';
import { cn } from '../../lib/utils';

const steps = [50, 75, 100, 125, 150, 200, 250, 300];

interface Props {
  title: string;
  numPages: number;
  currentPage: number;
  zoom: ZoomPreset;
  scalePercent: number;
  hasOutline: boolean;
  scanEnabled: boolean;
  termCount: number;
  onBack: () => void;
  onToggleScan: () => void;
  onOpenGlossary: () => void;
  onJump: (page: number) => void;
  onZoom: (zoom: ZoomPreset) => void;
  onToggleChat: () => void;
  chatOpen: boolean;
  onOpenSettings: () => void;
  onRename?: (title: string) => void;
}

export function ReaderTopBar({
  title,
  numPages,
  currentPage,
  zoom,
  scalePercent,
  hasOutline,
  scanEnabled,
  termCount,
  onBack,
  onToggleScan,
  onOpenGlossary,
  onJump,
  onZoom,
  onToggleChat,
  chatOpen,
  onOpenSettings,
  onRename,
}: Props) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(title);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const jumpRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!jumpOpen && !zoomOpen) return;
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (jumpOpen && !jumpRef.current?.contains(target)) setJumpOpen(false);
      if (zoomOpen && !zoomRef.current?.contains(target)) setZoomOpen(false);
    };
    window.addEventListener('pointerdown', onPointer);
    return () => window.removeEventListener('pointerdown', onPointer);
  }, [jumpOpen, zoomOpen]);

  useEffect(() => {
    if (jumpOpen) {
      setDraft(String(currentPage));
      requestAnimationFrame(() => inputRef.current?.select());
    }
  }, [jumpOpen, currentPage]);

  const commitJump = () => {
    const page = Number.parseInt(draft, 10);
    if (Number.isFinite(page)) onJump(Math.min(numPages, Math.max(1, page)));
    setJumpOpen(false);
  };

  const stepZoom = (direction: 1 | -1) => {
    const current = scalePercent;
    if (direction === 1) {
      onZoom(steps.find((step) => step > current + 0.5) ?? 300);
    } else {
      onZoom([...steps].reverse().find((step) => step < current - 0.5) ?? 50);
    }
  };

  return (
    <header className="relative z-[70] flex h-14 shrink-0 items-center gap-2 border-b border-hairline bg-canvas/88 px-2 backdrop-blur-md sm:h-[76px] sm:gap-2.5 sm:px-4">
      <IconButton size={44} onClick={onBack} aria-label={t('doc.back')} className="h-9 w-9 sm:h-11 sm:w-11">
        <ArrowLeft size={26} strokeWidth={1.7} className="h-[22px] w-[22px] sm:h-[26px] sm:w-[26px]" />
      </IconButton>

      {editing ? (
        <input
          autoFocus
          value={draftTitle}
          onChange={(event) => setDraftTitle(event.target.value)}
          onBlur={() => {
            setEditing(false);
            if (draftTitle.trim() && draftTitle.trim() !== title) onRename?.(draftTitle.trim());
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur();
            } else if (event.key === 'Escape') {
              setDraftTitle(title);
              setEditing(false);
            }
          }}
          className="min-w-0 flex-1 border-b border-primary/40 bg-transparent pb-0.5 text-[15px] text-ink outline-none sm:text-[19px]"
        />
      ) : (
        <span
          onDoubleClick={() => {
            if (!onRename) return;
            setDraftTitle(title);
            setEditing(true);
          }}
          className="min-w-0 flex-1 cursor-text truncate text-[15px] text-ink sm:text-[19px]"
          title={title}
        >
          {title}
        </span>
      )}

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        <div ref={jumpRef} className="relative">
          <button
            type="button"
            onClick={() => setJumpOpen((open) => !open)}
            className="flex h-9 items-center gap-1.5 rounded-[9px] border border-hairline px-2 font-mono text-[14px] text-body transition-colors duration-150 hover:border-hairline-strong hover:text-ink sm:h-11 sm:px-3 sm:text-[16px]"
          >
            <span className="text-ink">{currentPage}</span>
            <span className="text-muted-soft">/</span>
            <span>{numPages}</span>
          </button>

          {jumpOpen && (
            <div className="absolute right-0 top-[52px] z-[71] w-[248px] rounded-[12px] border border-hairline bg-canvas p-4 shadow-sheet">
              <label className="block text-[13px] uppercase tracking-[0.14em] text-muted-soft">
                {t('reader.jump')}
              </label>
              <div className="mt-2 flex gap-1.5">
                <input
                  ref={inputRef}
                  value={draft}
                  inputMode="numeric"
                  onChange={(event) => setDraft(event.target.value.replace(/[^\d]/g, ''))}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') commitJump();
                    if (event.key === 'Escape') setJumpOpen(false);
                  }}
                  className="h-11 w-full min-w-0 rounded-[8px] border border-hairline bg-surface-soft/60 px-3 font-mono text-[15px] text-ink outline-none focus:border-primary/60"
                />
                <button
                  type="button"
                  onClick={commitJump}
                  className="h-11 shrink-0 rounded-[8px] bg-primary px-4 text-[15px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-active"
                >
                  {t('reader.go')}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex h-9 items-center rounded-[9px] border border-hairline sm:h-11">
          <button
            type="button"
            onClick={() => stepZoom(-1)}
            aria-label={t('reader.zoomOut')}
            className="hidden h-full w-9 items-center justify-center text-muted transition-colors duration-150 hover:text-ink disabled:opacity-40 sm:flex"
            disabled={zoom !== 'fit-width' && zoom !== 'fit-page' && zoom <= 50}
          >
            <Minus size={18} strokeWidth={2} />
          </button>

          <div ref={zoomRef} className="relative h-full">
            <button
              type="button"
              onClick={() => setZoomOpen((open) => !open)}
              className="flex h-full min-w-[62px] items-center justify-center gap-1 px-1.5 font-mono text-[14px] text-ink transition-colors duration-150 hover:text-primary sm:min-w-[78px] sm:text-[15px]"
            >
              {scalePercent}%
              <ChevronDown size={15} strokeWidth={2} className="text-muted-soft" />
            </button>

            {zoomOpen && (
              <div className="absolute right-0 top-[50px] z-[71] w-[176px] rounded-[11px] border border-hairline bg-canvas p-1.5 shadow-sheet">
                {(['fit-width', 'fit-page'] as const).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      onZoom(preset);
                      setZoomOpen(false);
                    }}
                    className={cn(
                      'flex h-10 w-full items-center justify-between rounded-[7px] px-3 text-[15px] transition-colors duration-150 hover:bg-surface-soft',
                      zoom === preset ? 'text-primary' : 'text-body'
                    )}
                  >
                    {t(preset === 'fit-width' ? 'reader.fitWidth' : 'reader.fitPage')}
                    {zoom === preset && <span className="h-1 w-1 rounded-full bg-primary" />}
                  </button>
                ))}
                <div className="my-1 h-px bg-hairline" />
                {steps.map((step) => (
                  <button
                    key={step}
                    type="button"
                    onClick={() => {
                      onZoom(step);
                      setZoomOpen(false);
                    }}
                    className={cn(
                      'flex h-10 w-full items-center justify-between rounded-[7px] px-3 font-mono text-[14.5px] transition-colors duration-150 hover:bg-surface-soft',
                      zoom === step ? 'text-primary' : 'text-body'
                    )}
                  >
                    {step}%
                    {zoom === step && <span className="h-1 w-1 rounded-full bg-primary" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => stepZoom(1)}
            aria-label={t('reader.zoomIn')}
            className="hidden h-full w-9 items-center justify-center text-muted transition-colors duration-150 hover:text-ink disabled:opacity-40 sm:flex"
            disabled={zoom !== 'fit-width' && zoom !== 'fit-page' && zoom >= 300}
          >
            <Plus size={18} strokeWidth={2} />
          </button>
        </div>

        {/* A <label> here would associate with the inner <button> and fire the
            click twice — the switch would flip on and straight back off. */}
        <div
          className="hidden select-none items-center gap-2.5 rounded-full border border-hairline px-3.5 py-[9px] transition-colors duration-150 hover:bg-surface-soft sm:inline-flex"
          title={scanEnabled ? t('reader.scanOn') : t('reader.scanOff')}
        >
          <span className={cn('text-[15px] leading-none', scanEnabled ? 'text-ink' : 'text-muted')}>
            {t('glossary.scanToggle')}
          </span>
          <Toggle checked={scanEnabled} onChange={onToggleScan} label={t('reader.scan')} />
        </div>

        <IconButton
          size={44}
          onClick={onOpenGlossary}
          aria-label={t('glossary.open')}
          className="relative h-9 w-9 sm:h-11 sm:w-11"
        >
          <BookMarked size={24} strokeWidth={1.6} className="h-[21px] w-[21px] sm:h-6 sm:w-6" />
          {termCount > 0 && (
            <span className="absolute right-[6px] top-[6px] h-[5px] w-[5px] rounded-full bg-primary" />
          )}
        </IconButton>

        <IconButton
          size={44}
          onClick={onOpenSettings}
          aria-label={t('nav.settings')}
          className="h-9 w-9 sm:h-11 sm:w-11"
        >
          <Settings2 size={24} strokeWidth={1.6} className="h-[21px] w-[21px] sm:h-6 sm:w-6" />
        </IconButton>

        <IconButton
          size={44}
          onClick={onToggleChat}
          aria-label={t('reader.chat')}
          aria-pressed={chatOpen}
          className={cn('h-9 w-9 sm:h-11 sm:w-11', chatOpen && 'bg-surface-soft text-ink')}
        >
          <MessageSquare size={24} strokeWidth={1.6} className="h-[21px] w-[21px] sm:h-6 sm:w-6" />
        </IconButton>
      </div>
    </header>
  );
}
