import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type Size = 22 | 24 | 28 | 32 | 36 | 40 | 44;

const sizeMap: Record<Size, string> = {
  22: 'h-[22px] w-[22px] rounded-full',
  24: 'h-6 w-6 rounded-full',
  28: 'h-7 w-7 rounded-full',
  32: 'h-8 w-8 rounded-full',
  36: 'h-9 w-9 rounded-full',
  40: 'h-10 w-10 rounded-full',
  44: 'h-11 w-11 rounded-full',
};

export const IconButton = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { size?: Size; bordered?: boolean }
>(function IconButton({ className, size = 32, bordered = false, type = 'button', ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center text-muted transition-colors duration-150',
        'hover:bg-surface-soft hover:text-ink',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20',
        'disabled:pointer-events-none disabled:opacity-40',
        bordered && 'border border-hairline bg-canvas',
        sizeMap[size],
        className
      )}
      {...rest}
    />
  );
});
