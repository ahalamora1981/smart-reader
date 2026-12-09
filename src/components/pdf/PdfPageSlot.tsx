import { useCallback, useEffect, useRef, useState } from 'react';
import { PdfPageCanvas } from './PdfPageCanvas';
import { useReader } from '../../lib/store/reader';
import type { PageSize } from '../../lib/pdf/pdfSession';

interface Props {
  docId: string;
  pageNo: number;
  scale: number;
  width: number;
  height: number;
}

/**
 * Reserves the page box and only mounts the canvas when it gets close to the
 * viewport, so a 300-page document keeps ~3 canvases alive. (SPEC §6.10.2)
 */
export function PdfPageSlot({ docId, pageNo, scale, width, height }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const setSize = useReader((s) => s.setSize);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setActive(entry.isIntersecting);
      },
      { rootMargin: '700px 0px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const handleSize = useCallback(
    (size: PageSize) => {
      setSize(pageNo, size);
    },
    [pageNo, setSize]
  );

  return (
    <div
      ref={ref}
      style={{ width, height }}
      className="relative overflow-hidden rounded-[6px] shadow-page"
    >
      {active ? (
        <PdfPageCanvas docId={docId} pageNo={pageNo} scale={scale} onSize={handleSize} />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-page">
          <span className="font-mono text-[10.5px] text-muted-soft/70">{pageNo}</span>
        </div>
      )}
    </div>
  );
}
