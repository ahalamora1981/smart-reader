import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type Variant = 'primary' | 'secondary' | 'ghost' | 'onDark';
type Size = 'xs' | 'sm' | 'md';

const variants: Record<Variant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-active',
  secondary: 'bg-canvas text-ink border border-hairline hover:bg-surface-soft',
  ghost: 'bg-transparent text-body hover:bg-surface-soft/80 hover:text-ink',
  onDark: 'bg-dark-elevated text-on-dark hover:bg-[#2f2d29]',
};

const sizes: Record<Size, string> = {
  xs: 'h-8 px-3 text-[13px] rounded-[6px] gap-1',
  sm: 'h-9 px-3.5 text-[14.5px] rounded-[7px] gap-1.5',
  md: 'h-10 px-5 text-sm rounded-md gap-2',
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }
>(function Button({ className, variant = 'primary', size = 'md', type = 'button', ...rest }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium tracking-[-0.005em] transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20',
        'disabled:pointer-events-none disabled:opacity-45',
        variants[variant],
        sizes[size],
        className
      )}
      {...rest}
    />
  );
});
