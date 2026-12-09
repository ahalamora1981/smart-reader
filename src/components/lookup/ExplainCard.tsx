import { useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ArrowUp, ChevronRight, Copy, Maximize2, RotateCw, X } from 'lucide-react';
import type { ParsedExplain } from '../../lib/lookup/parse';
import type { LookupError } from '../../lib/store/lookup';
import type { LookupIntent } from '../../types/models';
import { IconButton } from '../ui/IconButton';
import { InlineText } from './InlineText';
import { useT } from '../../lib/i18n';
import { clamp, cn, toContentPoint } from '../../lib/utils';

export interface ExplainCardState {
  status: 'loading' | 'streaming' | 'done' | 'error';
  intent: LookupIntent;
  parsed: ParsedExplain | null;
  error: LookupError | null;
  ungrounded: boolean;
  cachedAt: number | null;
  priorAt: number | null;
}

interface Props {
  state: ExplainCardState;
  anchor?: { x: number; y: number; w: number; h: number };
  onClose?: () => void;
  onRetry?: () => void;
  onFresh?: () => void;
  onExplainTerm?: (term: string) => void;
  onExpand?: () => void;
  onFollowup?: (text: string) => void;
  inline?: boolean;
  /** When set, the card is placed inside this scroller and scrolls with the page. */
  scrollRoot?: HTMLElement | null;
}

const CARD_WIDTH = 380;

function toMarkdown(state: ExplainCardState): string {
  const sections = state.parsed?.sections;
  const lines: string[] = [];
  const name = sections?.term?.name ?? state.intent.term;
  lines.push('## ' + name);
  if (sections?.term?.expansion) lines.push('_' + sections.term.expansion + '_');
  if (sections?.here) lines.push('', sections.here);
  const quote = state.parsed?.whyQuote;
  if (quote) {
    lines.push('', '> ' + quote);
    if (state.parsed?.whyNote) lines.push('>', '> ' + state.parsed.whyNote);
  }
  sections?.points.forEach((point) => lines.push('- ' + point));
  if (sections?.mech) lines.push('', '**机制** ' + sections.mech);
  if (sections?.analogy) lines.push('', '**类比** ' + sections.analogy);
  if (sections?.rel.length) lines.push('', '**相关** ' + sections.rel.join(' · '));
  return lines.join('\n');
}

export function ExplainCard({
  state,
  anchor,
  onClose,
  onRetry,
  onFresh,
  onExplainTerm,
  onExpand,
  onFollowup,
  inline = false,
  scrollRoot = null,
}: Props) {
  const t = useT();
  const [moreOpen, setMoreOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const sections = state.parsed?.sections;
  const streaming = state.status === 'loading' || state.status === 'streaming';

  const position = useMemo(() => {
    const gap = 16;
    const height = Math.min(window.innerHeight * 0.62, 620);
    const spot = anchor ?? { x: 0, y: 0, w: 0, h: 0 };
    let left = spot.x + spot.w + gap;
    if (left + CARD_WIDTH > window.innerWidth - 12) left = spot.x - CARD_WIDTH - gap;
    if (left < 12) left = clamp(spot.x + spot.w / 2 - CARD_WIDTH / 2, 12, window.innerWidth - CARD_WIDTH - 12);
    const top = clamp(spot.y - 8, 68, Math.max(68, window.innerHeight - height - 16));

    // Inside the scroller the card lives in content space, so it travels with
    // the term instead of hanging in the viewport. (SPEC §6.2)
    const point = toContentPoint(scrollRoot, left, top);
    return { left: point.x, top: point.y, maxHeight: height };
  }, [anchor, scrollRoot]);

  const term = sections?.term?.name || state.intent.term;
  const expansion = sections?.term?.expansion;
  const unsureCandidates = sections?.unsure
    ? sections.unsure
        .split(/[|｜]/)
        .map((item) => item.trim())
        .filter(Boolean)
        .slice(0, 2)
    : [];
  const hasMore = Boolean(sections?.mech || sections?.analogy || sections?.alt);

  function copy() {
    void navigator.clipboard.writeText(toMarkdown(state));
    onClose?.();
  }

  const explainTerm = (term: string) => onExplainTerm?.(term);

  const card = (
    <div
      data-lookup-ui
      style={
        inline
          ? { maxHeight: position.maxHeight, width: CARD_WIDTH }
          : { left: position.left, top: position.top, maxHeight: position.maxHeight, width: CARD_WIDTH }
      }
      className={cn(
        'flex flex-col overflow-hidden rounded-lg border border-hairline bg-canvas shadow-card',
        inline ? 'relative' : scrollRoot ? 'absolute z-[70]' : 'fixed z-[70]'
      )}
    >
      <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <h3 className="truncate font-display text-[27px] leading-[1.15] tracking-[-0.012em] text-ink">
              {term}
            </h3>
            {state.cachedAt && (
              <span className="shrink-0 font-mono text-[12px] text-muted-soft">
                {t('lookup.cached')} ·{' '}
                {new Date(state.cachedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
          </div>
          {expansion && (
            <p className="mt-0.5 truncate text-[14px] leading-tight tracking-[0.005em] text-muted">
              {expansion}
            </p>
          )}
          {!expansion && state.status === 'loading' && (
            <p className="mt-1 font-mono text-[12.5px] text-muted-soft">{t('lookup.thinking')}</p>
          )}
        </div>
        <div className="-mr-1.5 flex shrink-0 items-center pt-0.5">
          {onExpand && !streaming && (
            <IconButton size={24} aria-label={t('lookup.openPanel')} onClick={onExpand}>
              <Maximize2 size={12.5} strokeWidth={1.8} />
            </IconButton>
          )}
          <IconButton size={24} aria-label={t('lookup.copy')} onClick={copy} disabled={streaming}>
            <Copy size={12.5} strokeWidth={1.8} />
          </IconButton>
          {state.cachedAt && (
            <IconButton size={24} aria-label={t('lookup.refresh')} onClick={onFresh ?? onRetry}>
              <RotateCw size={12.5} strokeWidth={1.8} />
            </IconButton>
          )}
          <IconButton size={24} aria-label={t('common.close')} onClick={onClose}>
            <X size={13} strokeWidth={1.9} />
          </IconButton>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto border-t border-hairline-soft px-5 py-3.5">
        {state.status === 'error' ? (
          <div className="py-2">
            <p className="flex items-center gap-1.5 text-[15.5px] text-error">
              <AlertTriangle size={13} strokeWidth={1.8} />
              {state.error?.code === 'no-provider'
                ? t('lookup.errNoProvider')
                : state.error?.code === 'network'
                  ? t('lookup.errNetwork')
                  : state.error?.code === 'empty'
                    ? t('lookup.errEmpty')
                    : t('lookup.errProvider').replace('{message}', state.error?.message ?? '')}
            </p>
            <button
              type="button"
              onClick={onRetry ?? onFresh}
              className="mt-2.5 inline-flex items-center gap-1 rounded-[6px] border border-hairline px-2 py-1 text-[14px] text-body transition-colors duration-150 hover:bg-surface-soft"
            >
              <RotateCw size={11} strokeWidth={2} />
              {t('common.retry')}
            </button>
          </div>
        ) : (
          <>
            {state.status === 'loading' && (
              <div className="space-y-2 py-1" aria-hidden>
                {[92, 100, 74].map((width, index) => (
                  <div
                    key={index}
                    className="h-[11px] animate-pulse rounded-full bg-hairline-soft"
                    style={{ width: width + '%', animationDelay: index * 120 + 'ms' }}
                  />
                ))}
              </div>
            )}

            {sections?.correction && (
              <p className="mb-3 rounded-[6px] bg-surface-soft px-2.5 py-1.5 text-[14px] leading-relaxed text-muted">
                {t('lookup.correction')}
              </p>
            )}

            {sections?.unsure ? (
              <div className="rounded-r-[6px] border-l-2 border-warning/70 bg-surface-soft py-2.5 pl-3 pr-3">
                <p className="flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-[0.16em] text-warning">
                  <AlertTriangle size={11} strokeWidth={2} />
                  {t('lookup.unsure')}
                </p>
                <p className="mt-1.5 text-[15.5px] leading-[1.6] text-body-strong">
                  <InlineText text={sections.unsure} />
                </p>
                {unsureCandidates.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {unsureCandidates.map((candidate) => (
                      <button
                        key={candidate}
                        type="button"
                        onClick={() => explainTerm(candidate.split(/[—–:：,，]/)[0].trim())}
                        className="rounded-full border border-hairline bg-canvas px-2 py-[2px] text-[14px] text-body transition-colors duration-150 hover:border-hairline-strong"
                      >
                        {candidate.split(/[—–:：,，]/)[0].trim()}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              sections?.here && (
                <div>
                  <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-muted-soft">
                    {t('lookup.here')}
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-[17px] leading-[1.65] text-ink">
                    <InlineText text={sections.here} />
                  </p>
                </div>
              )
            )}

            {sections?.noterm && !sections.here && (
              <p className="text-[16px] leading-[1.6] text-ink">
                <InlineText text={sections.noterm} />
              </p>
            )}

            {state.parsed?.whyQuote && (
              <div className="mt-3.5 rounded-r-[6px] border-l-2 border-primary/70 bg-surface-soft py-2.5 pl-3 pr-3">
                <p className="text-[12px] font-medium uppercase tracking-[0.16em] text-muted-soft">
                  {t('lookup.evidence')}
                </p>
                <p className="mt-1 font-reading text-[15.5px] leading-[1.6] text-body-strong">
                  “{state.parsed.whyQuote}”
                </p>
                {state.parsed.whyNote && (
                  <p className="mt-1.5 text-[14px] leading-[1.55] text-muted">{state.parsed.whyNote}</p>
                )}
                {state.ungrounded && (
                  <p className="mt-1.5 flex items-center gap-1 text-[13px] text-warning">
                    <AlertTriangle size={10.5} strokeWidth={2} />
                    {t('lookup.ungrounded')}
                  </p>
                )}
              </div>
            )}

            {sections && sections.points.length > 0 && (
              <ul className="mt-3.5 space-y-1.5">
                {sections.points.map((point, index) => (
                  <li key={index} className="flex items-start gap-2">
                    <span className="mt-[7px] h-[3px] w-[3px] shrink-0 rounded-full bg-primary/70" />
                    <span className="text-[15.5px] leading-[1.6] text-body">
                      <InlineText text={point} />
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {hasMore && (
              <div className="mt-3">
                <button
                  type="button"
                  onClick={() => setMoreOpen((value) => !value)}
                  className="inline-flex items-center gap-1 text-[14px] text-muted transition-colors duration-150 hover:text-ink"
                >
                  <ChevronRight
                    size={12}
                    strokeWidth={2}
                    className={cn('transition-transform duration-150', moreOpen && 'rotate-90')}
                  />
                  {t('lookup.more')}
                </button>
                {moreOpen && (
                  <div className="mt-2 space-y-2 border-t border-hairline-soft pt-2.5">
                    {sections?.mech && (
                      <p className="text-[15px] leading-[1.6] text-body">
                        <InlineText text={sections.mech} />
                      </p>
                    )}
                    {sections?.analogy && (
                      <p className="text-[15px] leading-[1.6] text-muted">
                        <span className="text-muted-soft">{t('lookup.analogy')} · </span>
                        {sections.analogy}
                      </p>
                    )}
                    {sections?.alt && (
                      <p className="text-[15px] leading-[1.6] text-muted">
                        <span className="text-muted-soft">{t('lookup.alt')} · </span>
                        {sections.alt}
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {sections && sections.rel.length > 0 && (
              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[12.5px] uppercase tracking-[0.12em] text-muted-soft">
                  {t('lookup.related')}
                </span>
                {sections.rel.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => explainTerm(item)}
                    className="rounded-full border border-hairline px-2 py-[2px] text-[14px] text-body transition-colors duration-150 hover:border-hairline-strong hover:bg-surface-soft"
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}

            {state.priorAt && !state.cachedAt && (
              <p className="mt-3 font-mono text-[12px] text-muted-soft">{t('lookup.priorHint')}</p>
            )}
          </>
        )}
      </div>

      {onFollowup && !streaming && state.status !== 'error' && (
        <div className="shrink-0 border-t border-hairline-soft px-3 pb-3 pt-2">
          <div className="flex items-center gap-2 rounded-[8px] border border-hairline bg-canvas px-2.5 py-1.5 transition-colors duration-150 focus-within:border-primary/40 focus-within:ring-[3px] focus-within:ring-primary/10">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  const value = draft.trim();
                  if (!value) return;
                  setDraft('');
                  onFollowup(value);
                }
              }}
              placeholder={t('lookup.followupPlaceholder')}
              className="min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-muted-soft focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const value = draft.trim();
                if (!value) return;
                setDraft('');
                onFollowup(value);
              }}
              disabled={!draft.trim()}
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-colors duration-150 hover:bg-primary-active disabled:opacity-30"
              aria-label={t('panel.send')}
            >
              <ArrowUp size={13} strokeWidth={2.2} />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return scrollRoot && !inline ? createPortal(card, scrollRoot) : card;
}

export function TermPill({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mx-[1px] inline-flex translate-y-[-1px] items-center rounded-full bg-primary/10 px-1.5 text-[15px] font-medium text-primary-active transition-colors duration-150 hover:bg-primary/18"
    >
      {children}
    </button>
  );
}
