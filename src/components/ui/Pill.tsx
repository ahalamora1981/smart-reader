import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export function Pill({
  children,
  variant = 'default',
  className,
  onClick,
  title,
}: {
  children: ReactNode;
  variant?: 'default' | 'coral' | 'outline';
  className?: string;
  onClick?: () => void;
  title?: string;
}) {
  const base =
    'inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11.5px] leading-[1.4] font-medium transition-colors duration-150';
  const variants = {
    default: 'bg-surface-card text-ink',
    coral: 'bg-primary text-on-primary',
    outline: 'border border-hairline text-body hover:border-hairline-strong hover:bg-surface-soft',
  };
  if (onClick) {
    return (
      <button type="button" title={title} onClick={onClick} className={cn(base, variants[variant], className)}>
        {children}
      </button>
    );
  }
  return (
    <span title={title} className={cn(base, variants[variant], className)}>
      {children}
    </span>
  );
}
