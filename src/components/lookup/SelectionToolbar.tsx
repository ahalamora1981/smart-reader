import { createPortal } from 'react-dom';
import { Copy, Sparkles } from 'lucide-react';
import { IconButton } from '../ui/IconButton';
import { useT } from '../../lib/i18n';
import { clamp, cn, toContentPoint } from '../../lib/utils';

export function SelectionToolbar({
  anchor,
  onExplain,
  onCopy,
  inline = false,
  scrollRoot = null,
}: {
  anchor?: { x: number; y: number; w: number; h: number };
  onExplain: () => void;
  onCopy: () => void;
  inline?: boolean;
  scrollRoot?: HTMLElement | null;
}) {
  const t = useT();
  const width = 132;
  const spot = anchor ?? { x: 0, y: 0, w: 0, h: 0 };
  const above = spot.y > 56;
  const left = clamp(spot.x + spot.w / 2 - width / 2, 12, Math.max(12, window.innerWidth - width - 12));
  const top = above ? spot.y - 44 : spot.y + spot.h + 10;
  const point = toContentPoint(scrollRoot, left, top);

  const bar = (
    <div
      data-lookup-ui
      style={inline ? undefined : { left: point.x, top: point.y }}
      onMouseDown={(event) => event.preventDefault()}
      className={cn(
        'inline-flex h-9 items-center gap-0.5 rounded-md border border-hairline bg-canvas p-1 shadow-toolbar',
        inline ? 'relative' : scrollRoot ? 'absolute z-[70]' : 'fixed z-[70]'
      )}
    >
      <button
        type="button"
        onClick={onExplain}
        className="inline-flex h-7 items-center gap-1.5 rounded-[5px] bg-primary px-2.5 text-[12px] font-medium text-on-primary transition-colors duration-150 hover:bg-primary-active"
      >
        <Sparkles size={12} strokeWidth={2} />
        {t('lookup.explain')}
      </button>
      <div className="mx-0.5 h-3.5 w-px bg-hairline" />
      <IconButton size={24} className="text-muted-soft hover:text-body" onClick={onCopy} aria-label={t('lookup.copy')}>
        <Copy size={12} strokeWidth={1.9} />
      </IconButton>
    </div>
  );

  return scrollRoot && !inline ? createPortal(bar, scrollRoot) : bar;
}
