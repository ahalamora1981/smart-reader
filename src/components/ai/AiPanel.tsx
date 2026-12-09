import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowUp, ChevronDown, RotateCw, Trash2, X } from 'lucide-react';
import type { Conversation, ConversationMessage } from '../../types/models';
import type { ChatError } from '../../lib/store/chat';
import { IconButton } from '../ui/IconButton';
import { InlineText } from '../lookup/InlineText';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import { useT } from '../../lib/i18n';
import type { MessageKey } from '../../lib/i18n';
import { cn } from '../../lib/utils';

interface Props {
  conversation: Conversation;
  breadcrumb: string[];
  streaming: boolean;
  error: ChatError | null;
  onAsk: (text: string) => void;
  onBack: () => void;
  onClose: () => void;
  onDrilldown: (term: string) => void;
  onLevel: (level: 1 | 2 | 3) => void;
  onRetry: () => void;
  onClear: () => void;
  inline?: boolean;
}

const LEVELS: Array<{ value: 1 | 2 | 3; key: MessageKey; hint: MessageKey }> = [
  { value: 1, key: 'panel.level1', hint: 'panel.level1Hint' },
  { value: 2, key: 'panel.level2', hint: 'panel.level2Hint' },
  { value: 3, key: 'panel.level3', hint: 'panel.level3Hint' },
];

/** A document-level thread has no selection, so level 1 is the page itself. */
const DOC_LEVELS: typeof LEVELS = [
  { value: 1, key: 'panel.docLevel1', hint: 'panel.docLevel1Hint' },
  { value: 2, key: 'panel.level2', hint: 'panel.level2Hint' },
  { value: 3, key: 'panel.level3', hint: 'panel.level3Hint' },
];

/** Assistant prose: [[term]] becomes a drill-down pill, the rest stays inline markdown. */
function Answer({ text, onDrilldown }: { text: string; onDrilldown: (term: string) => void }) {
  const parts = useMemo(() => text.split(/(\[\[[^\]]{1,60}\]\])/g), [text]);
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('[[') && part.endsWith(']]') ? (
          <button
            key={index}
            type="button"
            onClick={() => onDrilldown(part.slice(2, -2).trim())}
            className="mx-[1px] inline-flex translate-y-[-1px] items-center rounded-full bg-primary/10 px-1.5 text-[15.5px] font-medium text-primary-active transition-colors duration-150 hover:bg-primary/18"
          >
            {part.slice(2, -2).trim()}
          </button>
        ) : (
          <InlineText key={index} text={part} />
        )
      )}
    </>
  );
}

function Message({
  message,
  onDrilldown,
  onRetry,
}: {
  message: ConversationMessage;
  onDrilldown: (term: string) => void;
  onRetry: () => void;
}) {
  const t = useT();

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <p className="max-w-[82%] rounded-[12px] rounded-br-[4px] bg-surface-card px-3 py-2 text-[15px] leading-[1.6] text-ink">
          {message.content}
        </p>
      </div>
    );
  }

  if (message.status === 'error') {
    return (
      <div className="rounded-[8px] border border-hairline-soft bg-surface-soft px-3 py-2.5">
        <p className="text-[15px] leading-relaxed text-error">
          {/no provider/.test(message.content) ? t('lookup.errNoProvider') : message.content}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 inline-flex items-center gap-1 rounded-[5px] border border-hairline bg-canvas px-2 py-1 text-[13px] text-body transition-colors duration-150 hover:bg-surface-soft"
        >
          <RotateCw size={10.5} strokeWidth={2} />
          {t('common.retry')}
        </button>
      </div>
    );
  }

  return (
    <p className="whitespace-pre-line text-[15.5px] leading-[1.72] text-body">
      <Answer text={message.content} onDrilldown={onDrilldown} />
      {message.status === 'streaming' && (
        <span className="ml-0.5 inline-block h-[13px] w-[2px] translate-y-[2px] animate-pulse bg-primary/70" />
      )}
    </p>
  );
}

export function AiPanel({
  conversation,
  breadcrumb,
  streaming,
  error,
  onAsk,
  onBack,
  onClose,
  onDrilldown,
  onLevel,
  onRetry,
  onClear,
  inline = false,
}: Props) {
  const t = useT();
  const [draft, setDraft] = useState('');
  const [levelOpen, setLevelOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const levelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    element.scrollTop = element.scrollHeight;
  }, [conversation.messages.length, conversation.messages[conversation.messages.length - 1]?.content]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      if (levelOpen && !levelRef.current?.contains(target)) setLevelOpen(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [onClose, levelOpen]);

  const submit = () => {
    const value = draft.trim();
    if (!value || streaming) return;
    setDraft('');
    onAsk(value);
  };

  const level = conversation.contextLevel;

  return (
    <aside
      data-lookup-ui
      className={cn(
        'flex w-[460px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-xl border border-hairline bg-canvas shadow-sheet',
        inline ? 'relative h-[640px]' : 'fixed bottom-6 right-6 top-[72px] z-[60] sm:top-[92px]'
      )}
    >
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-hairline px-3">
        <div className="flex min-w-0 items-center gap-1">
          {breadcrumb.length > 1 && (
            <IconButton size={36} aria-label={t('panel.back')} onClick={onBack}>
              <ArrowLeft size={18} strokeWidth={1.9} />
            </IconButton>
          )}
          <div className="flex min-w-0 items-center gap-1 text-[16.5px]">
            {breadcrumb.map((crumb, index) => (
              <span key={crumb + index} className="flex min-w-0 items-center gap-1">
                {index > 0 && <span className="text-muted-soft">›</span>}
                <span
                  className={cn(
                    'truncate',
                    index === breadcrumb.length - 1 ? 'text-ink' : 'text-muted'
                  )}
                >
                  {crumb}
                </span>
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {conversation.messages.length > 0 && (
            <IconButton size={36} aria-label={t('panel.clear')} onClick={() => setConfirmClear(true)}>
              <Trash2 size={17} strokeWidth={1.9} />
            </IconButton>
          )}
          <IconButton size={36} aria-label={t('common.close')} onClick={onClose}>
            <X size={18} strokeWidth={1.9} />
          </IconButton>
        </div>
      </header>

      <div className="flex shrink-0 items-center gap-1.5 border-b border-hairline-soft px-3.5 py-2 text-[15px] text-muted">
        <span className="truncate">
          {conversation.anchor.pageNo ? t('library.pageN').replace('{n}', String(conversation.anchor.pageNo)) : t('panel.doc')}
        </span>
        <span className="text-muted-soft">·</span>
        <div ref={levelRef} className="relative">
          <button
            type="button"
            onClick={() => setLevelOpen((open) => !open)}
            className="inline-flex items-center gap-1 rounded-[5px] px-1.5 py-1 text-body transition-colors duration-150 hover:bg-surface-soft"
          >
            {t(
              (conversation.kind === 'doc' ? DOC_LEVELS : LEVELS).find((item) => item.value === level)?.key ??
                ('panel.level2' as MessageKey)
            )}
            <ChevronDown size={10} strokeWidth={2} className="text-muted-soft" />
          </button>
          {levelOpen && (
            <div className="absolute left-0 top-[22px] z-30 w-[236px] rounded-[9px] border border-hairline bg-canvas p-1 shadow-sheet">
              {(conversation.kind === 'doc' ? DOC_LEVELS : LEVELS).map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => {
                    onLevel(item.value);
                    setLevelOpen(false);
                  }}
                  className={cn(
                    'block w-full rounded-[5px] px-2 py-1.5 text-left transition-colors duration-150 hover:bg-surface-soft',
                    item.value === level && 'bg-surface-soft/60'
                  )}
                >
                  <span className={cn('text-[14.5px]', item.value === level ? 'text-ink' : 'text-body')}>
                    {t(item.key)}
                  </span>
                  <span className="mt-0.5 block text-[12.5px] leading-snug text-muted-soft">
                    {t(item.hint)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
        {error && <span className="ml-auto text-[12.5px] text-error">{t('panel.errHint')}</span>}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {conversation.kind === 'doc' && conversation.messages.length === 0 && (
          <p className="rounded-[10px] border border-hairline-soft bg-surface-soft px-4 py-3 text-[14.5px] leading-[1.65] text-muted">
            {t('panel.docHint')}
          </p>
        )}

        {(conversation.anchor.here || conversation.anchor.quote || conversation.anchor.expansion) && (
          <div className="rounded-[10px] border border-hairline-soft bg-surface-soft px-3.5 py-3">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h4 className="font-display text-[22px] leading-tight tracking-[-0.01em] whitespace-nowrap text-ink">
                {conversation.anchor.term}
              </h4>
              {conversation.anchor.expansion && (
                <span className="min-w-0 flex-1 truncate text-[13px] text-muted">
                  {conversation.anchor.expansion}
                </span>
              )}
            </div>
            {conversation.anchor.here && (
              <p className="mt-1.5 text-[15px] leading-[1.6] text-body">
                <InlineText text={conversation.anchor.here} />
              </p>
            )}
            {conversation.anchor.quote && (
              <p className="mt-2 line-clamp-2 border-l-[1.5px] border-primary/40 pl-2.5 font-reading text-[13.5px] leading-[1.55] text-muted">
                “{conversation.anchor.quote}”
              </p>
            )}
          </div>
        )}

        <div className="mt-4 space-y-4 empty:mt-0">
          {conversation.messages.map((message) => (
            <Message key={message.id} message={message} onDrilldown={onDrilldown} onRetry={onRetry} />
          ))}
          {streaming && conversation.messages[conversation.messages.length - 1]?.content === '' && (
            <p className="font-mono text-[13px] text-muted-soft">{t('panel.thinking')}</p>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-hairline-soft px-3 pb-3 pt-2">
        <div className="flex items-end gap-2 rounded-[10px] border border-hairline bg-canvas px-2.5 py-2 transition-colors duration-150 focus-within:border-primary/40 focus-within:ring-[3px] focus-within:ring-primary/10">
          <input
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                submit();
              }
            }}
            placeholder={t('panel.placeholder')}
            className="min-w-0 flex-1 bg-transparent text-[15.5px] text-ink placeholder:text-muted-soft focus:outline-none"
          />
          <button
            type="button"
            onClick={submit}
            disabled={!draft.trim() || streaming}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-colors duration-150 hover:bg-primary-active disabled:opacity-30"
            aria-label={t('panel.send')}
          >
            <ArrowUp size={16} strokeWidth={2.2} />
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title={t('panel.clearTitle')}
        body={t('panel.clearBody')}
        confirmLabel={t('panel.clear')}
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false);
          onClear();
        }}
      />
    </aside>
  );
}
