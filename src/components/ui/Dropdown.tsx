import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface DropdownItem {
  key: string;
  label: string;
  hint?: string;
  active?: boolean;
  disabled?: boolean;
  onSelect?: () => void;
}

interface DropdownProps {
  trigger: (state: { open: boolean }) => ReactNode;
  items: DropdownItem[];
  footer?: ReactNode;
  align?: 'start' | 'end';
  width?: number;
  className?: string;
}

export function Dropdown({ trigger, items, footer, align = 'end', width = 236, className }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="block rounded-[6px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20"
      >
        {trigger({ open })}
      </button>

      {open && (
        <div
          role="menu"
          style={{ width }}
          className={cn(
            'absolute z-50 mt-2 overflow-hidden rounded-lg border border-hairline bg-canvas p-1 shadow-sheet',
            align === 'end' ? 'right-0' : 'left-0',
            className
          )}
        >
          <div className="max-h-[320px] overflow-y-auto">
            {items.map((item) => (
              <button
                key={item.key}
                role="menuitem"
                type="button"
                disabled={item.disabled}
                onClick={() => {
                  item.onSelect?.();
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-start gap-2 rounded-[6px] px-2 py-1.5 text-left transition-colors duration-150',
                  item.disabled ? 'opacity-40' : 'hover:bg-surface-soft'
                )}
              >
                <span className="mt-[3px] flex w-3 shrink-0 justify-center">
                  {item.active && <Check size={12} strokeWidth={2.5} className="text-primary" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block truncate text-[15.5px] leading-tight', item.active ? 'text-ink' : 'text-body')}>
                    {item.label}
                  </span>
                  {item.hint && (
                    <span className="mt-1 block truncate text-[13.5px] leading-tight text-muted-soft">{item.hint}</span>
                  )}
                </span>
              </button>
            ))}
          </div>
          {footer && <div className="mt-1 border-t border-hairline-soft px-2 pt-2 pb-1">{footer}</div>}
        </div>
      )}
    </div>
  );
}
