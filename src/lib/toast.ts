import { useEffect, useState } from 'react';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastItem {
  id: string;
  text: string;
  tone: 'default' | 'error';
  action?: ToastAction;
}

export interface ToastOptions {
  tone?: ToastItem['tone'];
  action?: ToastAction;
  duration?: number;
}

let items: ToastItem[] = [];
const listeners = new Set<(next: ToastItem[]) => void>();

function emit() {
  for (const listener of listeners) listener(items);
}

export function dismissToast(id: string) {
  items = items.filter((item) => item.id !== id);
  emit();
}

export function toast(text: string, options: ToastOptions = {}) {
  const id = Math.random().toString(36).slice(2);
  const next: ToastItem[] = [
    ...items,
    { id, text, tone: options.tone ?? 'default', action: options.action },
  ];
  items = next.length > 3 ? next.slice(next.length - 3) : next;
  emit();
  setTimeout(() => dismissToast(id), options.duration ?? 4200);
  return id;
}

export function useToasts() {
  const [snapshot, setSnapshot] = useState<ToastItem[]>(items);
  useEffect(() => {
    const listener = (next: ToastItem[]) => setSnapshot(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return snapshot;
}
