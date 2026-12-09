import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { IconButton } from './IconButton';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}

export function Modal({ open, onClose, title, subtitle, children, footer, width = 560 }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-6">
      <div className="absolute inset-0 bg-ink/15 backdrop-blur-[2px]" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ width }}
        className={cn(
          'relative flex max-h-[84vh] flex-col overflow-hidden rounded-xl border border-hairline bg-canvas shadow-sheet'
        )}
      >
        <header className="flex items-start justify-between gap-6 px-6 pt-6 pb-4">
          <div>
            <h2 className="font-display text-[27px] leading-tight tracking-[-0.01em] text-ink">{title}</h2>
            {subtitle && <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{subtitle}</p>}
          </div>
          <IconButton size={28} onClick={onClose} aria-label="close">
            <X size={15} strokeWidth={1.8} />
          </IconButton>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-2">{children}</div>

        {footer && <footer className="border-t border-hairline px-6 py-3.5">{footer}</footer>}
      </div>
    </div>
  );
}
