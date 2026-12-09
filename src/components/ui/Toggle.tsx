import { cn } from '../../lib/utils';

const sizes = {
  sm: { track: 'h-[17px] w-[30px]', knob: 'h-[13px] w-[13px]', on: 'translate-x-[15px]', off: 'translate-x-[2px]' },
  md: { track: 'h-[22px] w-[38px]', knob: 'h-[17px] w-[17px]', on: 'translate-x-[18px]', off: 'translate-x-[2.5px]' },
};

export function Toggle({
  checked,
  onChange,
  label,
  size = 'md',
  title,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label?: string;
  size?: keyof typeof sizes;
  title?: string;
}) {
  const s = sizes[size];

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={title}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex shrink-0 items-center rounded-full transition-colors duration-150',
        'focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/20',
        s.track,
        checked ? 'bg-primary' : 'bg-surface-cream'
      )}
    >
      <span
        className={cn(
          'absolute rounded-full bg-canvas shadow-sm transition-transform duration-150',
          s.knob,
          checked ? s.on : s.off
        )}
      />
    </button>
  );
}
