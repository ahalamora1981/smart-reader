import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '../../lib/utils';

interface Props {
  target: React.RefObject<HTMLElement | null>;
}

/** Never shorter than this, whatever the document length. */
const MIN_THUMB = 36;
/** The curve that keeps long documents from collapsing into a sliver. */
const CURVE = 0.7;

/**
 * The reading scrollbar. Native scrollbars size the thumb strictly by
 * viewport/content, so a 200-page guideline and a 10-page memo end up with the
 * same unusable stub. This one keeps a usable floor and compresses the length
 * sub-linearly, so the thumb still tells you roughly where you are — and stays
 * something you can grab. (SPEC §6.1.6)
 */
export function ScrollRail({ target }: Props) {
  const [box, setBox] = useState({ thumb: 0, top: 0, track: 0, travel: 1, scrollable: 0 });
  const [hover, setHover] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ y: number; scrollTop: number } | null>(null);

  const measure = useCallback(() => {
    const element = target.current;
    if (!element) return;

    const track = element.clientHeight;
    const scrollable = element.scrollHeight - element.clientHeight;
    if (track <= 0) return;

    const ratio = element.scrollHeight > 0 ? element.clientHeight / element.scrollHeight : 1;
    const proportional = track * ratio;
    const compressed = Math.min(track * 0.55, track * Math.pow(ratio, CURVE));
    const thumb = Math.max(MIN_THUMB, Math.min(track, Math.max(proportional, compressed)));
    const travel = Math.max(1, track - thumb);
    const top = scrollable > 0 ? (element.scrollTop / scrollable) * travel : 0;

    setBox({ thumb, top, track, travel, scrollable });
  }, [target]);

  useEffect(() => {
    const element = target.current;
    if (!element) return;

    measure();
    element.addEventListener('scroll', measure, { passive: true });

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    // The scrollable height lives on the inner sizer, which changes with zoom.
    if (element.firstElementChild) observer.observe(element.firstElementChild);

    return () => {
      element.removeEventListener('scroll', measure);
      observer.disconnect();
    };
  }, [measure, target]);

  const scrollTo = (top: number) => {
    const element = target.current;
    if (!element) return;
    const next = Math.max(0, Math.min(box.travel, top));
    element.scrollTop = (next / box.travel) * box.scrollable;
  };

  const onThumbDown = (event: React.PointerEvent) => {
    event.preventDefault();
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
    drag.current = { y: event.clientY, scrollTop: box.top };
    setDragging(true);
  };

  const onThumbMove = (event: React.PointerEvent) => {
    if (!drag.current) return;
    scrollTo(drag.current.scrollTop + (event.clientY - drag.current.y));
  };

  const onThumbUp = (event: React.PointerEvent) => {
    if (!drag.current) return;
    (event.target as HTMLElement).releasePointerCapture(event.pointerId);
    drag.current = null;
    setDragging(false);
  };

  // Clicking the track jumps so the thumb centres on the pointer.
  const onTrackDown = (event: React.PointerEvent) => {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    scrollTo(event.clientY - rect.top - box.thumb / 2);
  };

  const visible = box.thumb > 0 && box.track > 0;

  return (
    <div
      aria-hidden={!visible}
      className="absolute inset-y-0 right-0 z-20 hidden w-[18px] select-none sm:block"
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <div className="h-full w-full" onPointerDown={onTrackDown}>
        {visible && (
          <div
            role="scrollbar"
            aria-controls="reader-scroll"
            aria-orientation="vertical"
            aria-valuenow={Math.round((box.top / box.travel) * 100)}
            tabIndex={-1}
            onPointerDown={onThumbDown}
            onPointerMove={onThumbMove}
            onPointerUp={onThumbUp}
            onPointerCancel={onThumbUp}
            style={{ height: box.thumb, transform: 'translateY(' + box.top + 'px)' }}
            className={cn(
              'absolute right-[4px] w-[17px] cursor-grab rounded-full border-[4px] border-transparent',
              'bg-clip-padding transition-colors duration-150',
              dragging ? 'cursor-grabbing bg-muted-soft' : hover ? 'bg-muted-soft' : 'bg-hairline-strong'
            )}
          />
        )}
      </div>
    </div>
  );
}
