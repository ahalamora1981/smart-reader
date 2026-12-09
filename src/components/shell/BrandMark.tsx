import { cn } from '../../lib/utils';

export function BrandMark({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('text-ink', className)}
    >
      <g stroke="currentColor" strokeLinecap="round">
        <line x1="12" y1="2.8" x2="12" y2="21.2" strokeWidth="1.7" />
        <line x1="2.8" y1="12" x2="21.2" y2="12" strokeWidth="1.7" />
        <line x1="5.7" y1="5.7" x2="18.3" y2="18.3" strokeWidth="1.05" opacity="0.45" />
        <line x1="18.3" y1="5.7" x2="5.7" y2="18.3" strokeWidth="1.05" opacity="0.45" />
      </g>
    </svg>
  );
}
