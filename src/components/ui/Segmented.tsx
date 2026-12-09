import { cn } from '../../lib/utils';

interface SegmentedProps<T extends string> {
  value: T;
  items: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
  className?: string;
  size?: 'sm' | 'md';
}

export function Segmented<T extends string>({ value, items, onChange, className, size = 'md' }: SegmentedProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center gap-0.5 rounded-[7px] bg-surface-card p-0.5',
        size === 'sm' ? 'h-7' : 'h-8',
        className
      )}
    >
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            role="tab"
            aria-selected={active}
            type="button"
            onClick={() => onChange(item.value)}
            className={cn(
              'inline-flex h-full items-center whitespace-nowrap rounded-[5px] px-3 text-[14.5px] font-medium transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20',
              active ? 'bg-canvas text-ink' : 'text-muted hover:text-body'
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
