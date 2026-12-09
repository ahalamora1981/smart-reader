import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, ChevronsDownUp, ChevronsUpDown, X } from 'lucide-react';
import type { OutlineEntry } from '../../lib/pdf/pdfSession';
import { IconButton } from '../ui/IconButton';
import { useT } from '../../lib/i18n';
import { cn } from '../../lib/utils';

export function TocDrawer({
  open,
  outline,
  currentPage,
  numPages,
  onClose,
  onJump,
}: {
  open: boolean;
  outline: OutlineEntry[];
  currentPage: number;
  numPages: number;
  onClose: () => void;
  onJump: (page: number) => void;
}) {
  const t = useT();
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());

  // Which rows are visible once collapsed subtrees are hidden.
  const rows = useMemo(() => {
    const visible: Array<{ entry: OutlineEntry; index: number; hasChildren: boolean }> = [];
    let skipBelow: number | null = null;

    outline.forEach((entry, index) => {
      if (skipBelow !== null && entry.depth > skipBelow) return;
      skipBelow = null;

      const hasChildren = (outline[index + 1]?.depth ?? 0) > entry.depth;
      visible.push({ entry, index, hasChildren });
      if (hasChildren && collapsed.has(index)) skipBelow = entry.depth;
    });

    return visible;
  }, [outline, collapsed]);

  // Nodes that actually hide something — the ones expand/collapse-all acts on.
  const collapsible = useMemo(
    () => outline.flatMap((entry, index) => ((outline[index + 1]?.depth ?? 0) > entry.depth ? [index] : [])),
    [outline]
  );
  const expandedCount = collapsible.filter((index) => !collapsed.has(index)).length;
  const allCollapsed = collapsible.length > 0 && expandedCount === 0;

  // Opening the drawer always reveals where you are.
  useEffect(() => {
    if (!open) return;
    let active = -1;
    outline.forEach((entry, index) => {
      if (entry.pageNo && entry.pageNo <= currentPage) active = index;
    });
    if (active < 0) return;
    setCollapsed((current) => {
      if (current.size === 0) return current;
      const next = new Set(current);
      let depth = outline[active].depth;
      for (let i = active - 1; i >= 0 && depth > 0; i -= 1) {
        if (outline[i].depth < depth) {
          next.delete(i);
          depth = outline[i].depth;
        }
      }
      return next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  let activeIndex = -1;
  outline.forEach((entry, index) => {
    if (entry.pageNo && entry.pageNo <= currentPage) activeIndex = index;
  });

  return (
    <>
      {/* Sits below the top bar and never closes on outside clicks — only the
          contents button toggles it. (SPEC §6.7) */}
      <aside className="fixed left-0 top-14 z-[56] flex h-[calc(100%-3.5rem)] w-[380px] max-w-[90vw] flex-col border-r border-hairline bg-canvas shadow-sheet sm:top-[76px] sm:h-[calc(100%-76px)]">
        {/* Tall enough that the floating toggle lines up with this title row. */}
        <header className="flex h-[72px] shrink-0 items-center justify-between border-b border-hairline pl-[68px] pr-4">
          <span className="text-[17px] font-medium text-ink">{t('reader.toc')}</span>
          <div className="flex items-center gap-0.5">
            {collapsible.length > 0 && (
              <IconButton
                size={36}
                onClick={() => setCollapsed(allCollapsed ? new Set() : new Set(collapsible))}
                aria-label={allCollapsed ? t('reader.tocExpandAll') : t('reader.tocCollapseAll')}
                title={allCollapsed ? t('reader.tocExpandAll') : t('reader.tocCollapseAll')}
              >
                {allCollapsed ? (
                  <ChevronsUpDown size={17} strokeWidth={1.8} />
                ) : (
                  <ChevronsDownUp size={17} strokeWidth={1.8} />
                )}
              </IconButton>
            )}
            <IconButton size={36} onClick={onClose} aria-label={t('common.close')}>
              <X size={18} strokeWidth={1.8} />
            </IconButton>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
          {outline.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-[16px] text-ink">{t('reader.tocEmpty')}</p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{t('reader.tocEmptyHint')}</p>
            </div>
          ) : (
            rows.map(({ entry, index, hasChildren }) => {
              const disabled = !entry.pageNo;
              const isCollapsed = collapsed.has(index);
              return (
                <div key={entry.title + index} className="relative">
                  {index === activeIndex && (
                    <span className="absolute left-0 top-1/2 h-[18px] w-[2.5px] -translate-y-1/2 rounded-full bg-primary/80" />
                  )}
                  <div className="flex items-start" style={{ paddingLeft: 10 + entry.depth * 14 }}>
                    {hasChildren ? (
                      <button
                        type="button"
                        aria-label={isCollapsed ? t('reader.tocExpand') : t('reader.tocCollapse')}
                        aria-expanded={!isCollapsed}
                        onClick={() => {
                          setCollapsed((current) => {
                            const next = new Set(current);
                            if (next.has(index)) next.delete(index);
                            else next.add(index);
                            return next;
                          });
                        }}
                        className="mt-[6px] flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] text-muted-soft transition-colors duration-150 hover:bg-surface-soft hover:text-ink"
                      >
                        <ChevronRight
                          size={15}
                          strokeWidth={2}
                          className={cn('transition-transform duration-150', !isCollapsed && 'rotate-90')}
                        />
                      </button>
                    ) : (
                      <span className="w-5 shrink-0" />
                    )}

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        if (entry.pageNo) {
                          onJump(entry.pageNo);
                          onClose();
                        }
                      }}
                      className={cn(
                        'min-w-0 flex-1 rounded-[6px] py-[6px] pr-3 text-left text-[15.5px] leading-[1.45] transition-colors duration-150',
                        disabled ? 'text-muted-soft' : 'text-body hover:bg-surface-soft hover:text-ink',
                        // Top level carries the weight; deeper levels stay regular.
                        entry.depth === 0 && (disabled ? 'font-medium' : 'font-medium text-ink'),
                        index === activeIndex && 'text-ink'
                      )}
                    >
                      <span className="line-clamp-2">{entry.title}</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <footer className="border-t border-hairline px-4 py-3">
          <p className="font-mono text-[13px] text-muted-soft">
            {currentPage} / {numPages}
          </p>
        </footer>
      </aside>
    </>
  );
}
