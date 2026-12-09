import { ArrowUpRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export function GlossTip({
  term,
  gloss,
  className,
  onExpand,
}: {
  term: string;
  gloss: string;
  className?: string;
  onExpand?: () => void;
}) {
  return (
    <div
      className={cn(
        'group inline-flex max-w-[340px] items-start gap-3 rounded-[8px] border border-hairline bg-canvas px-3 py-2 shadow-card',
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-[13.5px] font-medium leading-tight text-ink">{term}</p>
        <p className="mt-1 text-[13px] leading-[1.5] text-body">{gloss}</p>
      </div>
      <button
        type="button"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          onExpand?.();
        }}
        aria-label="展开释义"
        className="mt-[1px] flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-hairline text-muted transition-colors duration-150 group-hover:border-primary/40 group-hover:text-primary"
      >
        <ArrowUpRight size={16} strokeWidth={1.9} />
      </button>
    </div>
  );
}
