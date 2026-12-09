import { dismissToast, useToasts } from '../../lib/toast';
import { cn } from '../../lib/utils';

export function Toaster() {
  const items = useToasts();
  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none fixed bottom-6 left-1/2 z-[90] flex w-full max-w-[560px] -translate-x-1/2 flex-col items-center gap-2 px-4">
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(
            'pointer-events-auto flex max-w-full items-center gap-3 rounded-md border bg-canvas py-2 pr-2 pl-4 text-[13px] shadow-sheet',
            item.tone === 'error' ? 'border-error/30 text-error' : 'border-hairline text-body'
          )}
        >
          <span className="min-w-0">{item.text}</span>
          {item.action && (
            <button
              type="button"
              onClick={() => {
                item.action?.onClick();
                dismissToast(item.id);
              }}
              className="shrink-0 rounded-[5px] px-2 py-1 text-[12.5px] font-medium text-primary transition-colors duration-150 hover:bg-primary/10"
            >
              {item.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
