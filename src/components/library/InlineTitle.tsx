import { useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

interface InlineTitleProps {
  value: string;
  onCommit: (next: string) => void;
  className?: string;
  title?: string;
  /** Bump this number to start editing from the outside (e.g. card double-click). */
  editSignal?: number;
}

export function InlineTitle({ value, onCommit, className, title, editSignal = 0 }: InlineTitleProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);
  const committedRef = useRef(false);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  useEffect(() => {
    if (editSignal > 0) setEditing(true);
  }, [editSignal]);

  useEffect(() => {
    if (!editing) return;
    committedRef.current = false;
    const input = inputRef.current;
    input?.focus();
    input?.select();
  }, [editing]);

  function commit() {
    if (committedRef.current) return;
    committedRef.current = true;
    setEditing(false);
    if (draft.trim() !== value) onCommit(draft);
  }

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onClick={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onBlur={commit}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Enter') {
            event.preventDefault();
            commit();
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            committedRef.current = true;
            setDraft(value);
            setEditing(false);
          }
        }}
        className={cn(
          'w-full border-b border-primary/60 bg-transparent pb-0.5 tracking-[-0.01em] text-ink focus:outline-none',
          className
        )}
      />
    );
  }

  return (
    <span
      title={title ?? value}
      onDoubleClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        setEditing(true);
      }}
      className={cn('block cursor-text', className)}
    >
      {value}
    </span>
  );
}
