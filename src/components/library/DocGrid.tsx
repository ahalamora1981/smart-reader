import type { ReactNode } from 'react';

export function DocGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}

export function DocCardSkeleton({ name, label }: { name: string; label: string }) {
  return (
    <div className="w-full rounded-lg bg-surface-card p-4">
      <div className="h-[168px] animate-pulse rounded-[8px] bg-surface-cream" />
      <div className="mt-3.5 h-3 w-2/3 animate-pulse rounded-full bg-canvas" />
      <p className="mt-2 truncate text-[14px] text-muted">{name}</p>
      <p className="mt-1 font-mono text-[12.5px] text-muted-soft">{label}</p>
    </div>
  );
}
