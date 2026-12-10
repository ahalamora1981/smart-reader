import { useEffect, useMemo, useRef, useState } from 'react';
import type { DocProgress, ZoomPreset } from '../../types/models';
import { useReader } from '../../lib/store/reader';
import { PdfPageSlot } from './PdfPageSlot';
import { ScrollRail } from './ScrollRail';

const GAP = 24;
const EDGE_TOP = 32;
const EDGE_BOTTOM = 32;

interface Props {
  docId: string;
  initial: DocProgress;
  onProgress: (progress: DocProgress) => void;
  onScaleChange: (scale: number) => void;
}

export function PdfViewer({ docId, initial, onProgress, onScaleChange }: Props) {
  const sizes = useReader((s) => s.sizes);
  const zoom = useReader((s) => s.zoom);
  const currentPage = useReader((s) => s.currentPage);
  const setCurrentPage = useReader((s) => s.setCurrentPage);
  const setRequestScroll = useReader((s) => s.setRequestScroll);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [metrics, setMetrics] = useState({ w: 0, h: 0 });
  const [chipVisible, setChipVisible] = useState(false);
  const [windowRatio, setWindowRatio] = useState(0);

  const restored = useRef(false);
  const frame = useRef(0);
  const chipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const anchor = useRef({ pageIndex: 0, frac: 0 });
  const prevScale = useRef(0);
  const scrollToPageRef = useRef<(page: number) => void>(() => {});

  const base = sizes[0] ?? { w: 595, h: 842 };

  const scale = useMemo(() => {
    if (!metrics.w) return 0.9;
    const sidePad = metrics.w <= 640 ? 16 : 96;
    // Fill the reading column; the cap only stops ultrawide screens from
    // stretching a page into unreadable line lengths.
    if (zoom === 'fit-width') return Math.min(1400, Math.max(metrics.w - sidePad, 280)) / base.w;
    if (zoom === 'fit-page') {
      return Math.min((metrics.w - sidePad) / base.w, (metrics.h - 48) / base.h);
    }
    return zoom / 100;
  }, [zoom, metrics, base]);

  const layout = useMemo(() => {
    const offsets: number[] = [];
    let top = EDGE_TOP;
    for (const size of sizes) {
      offsets.push(top);
      top += size.h * scale + GAP;
    }
    return { offsets, total: Math.max(top - GAP + EDGE_BOTTOM, EDGE_TOP) };
  }, [sizes, scale]);

  useEffect(() => {
    onScaleChange(scale);
  }, [scale, onScaleChange]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      setMetrics({ w: element.clientWidth, h: element.clientHeight });
    });
    observer.observe(element);
    setMetrics({ w: element.clientWidth, h: element.clientHeight });
    return () => observer.disconnect();
  }, []);

  function scheduleSave(ratio: number) {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const element = scrollRef.current;
      if (!element) return;
      onProgress({
        page: useReader.getState().currentPage,
        ratio,
        scrollTop: element.scrollTop,
        zoom: useReader.getState().zoom as ZoomPreset,
      });
    }, 600);
  }

  function handleScroll() {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const element = scrollRef.current;
      if (!element) return;
      const y = element.scrollTop;
      const probe = y + Math.min(element.clientHeight * 0.35, 320);

      let index = 0;
      for (let i = 0; i < layout.offsets.length; i += 1) {
        if (probe >= layout.offsets[i]) index = i;
      }
      setCurrentPage(index + 1);

      const pageHeight = (sizes[index]?.h ?? 1) * scale;
      anchor.current = {
        pageIndex: index,
        frac: pageHeight > 0 ? Math.min(1, Math.max(0, (y - layout.offsets[index]) / pageHeight)) : 0,
      };

      const ratio = element.scrollHeight > element.clientHeight
        ? y / (element.scrollHeight - element.clientHeight)
        : 0;
      setWindowRatio(ratio);
      setChipVisible(true);
      if (chipTimer.current) clearTimeout(chipTimer.current);
      chipTimer.current = setTimeout(() => setChipVisible(false), 1400);

      scheduleSave(ratio);
    });
  }

  // Restore reading position once metrics and layout are known.
  useEffect(() => {
    if (restored.current) return;
    const element = scrollRef.current;
    if (!element || !metrics.w || sizes.length === 0) return;
    const sameZoom = initial.zoom === zoom;
    const target = sameZoom
      ? initial.scrollTop
      : initial.ratio * Math.max(0, element.scrollHeight - element.clientHeight);
    element.scrollTop = Math.max(0, target);
    restored.current = true;
    handleScroll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [metrics.w, sizes.length]);

  // Keep the reading position stable across zoom changes.
  useEffect(() => {
    // Ignore the first measured scale: restore owns the initial scroll position.
    if (!metrics.w) return;
    const element = scrollRef.current;
    const previous = prevScale.current;
    prevScale.current = scale;
    if (!element || previous === 0 || previous === scale || !restored.current) return;
    const { pageIndex, frac } = anchor.current;
    const offset = layout.offsets[pageIndex] ?? 0;
    const pageHeight = (sizes[pageIndex]?.h ?? 1) * scale;
    element.scrollTop = Math.max(0, offset + frac * pageHeight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scale, metrics.w]);

  scrollToPageRef.current = (page: number) => {
    const element = scrollRef.current;
    const offset = layout.offsets[page - 1];
    if (!element || offset === undefined) return;
    element.scrollTop = Math.max(0, offset - 8);
    handleScroll();
  };

  useEffect(() => {
    setRequestScroll((page: number) => scrollToPageRef.current(page));
    return () => setRequestScroll(null);
  }, [setRequestScroll]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
      if (chipTimer.current) clearTimeout(chipTimer.current);
      const element = scrollRef.current;
      if (element && restored.current) {
        onProgress({
          page: useReader.getState().currentPage,
          ratio: element.scrollHeight > element.clientHeight
            ? element.scrollTop / (element.scrollHeight - element.clientHeight)
            : 0,
          scrollTop: element.scrollTop,
          zoom: useReader.getState().zoom as ZoomPreset,
        });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="relative h-full">
      <div
        id="reader-scroll"
        ref={scrollRef}
        onScroll={handleScroll}
        className="reader-scroll h-full overflow-auto"
      >
        <div className="relative mx-auto w-full" style={{ height: layout.total }}>
          {sizes.map((size, index) => {
            const width = size.w * scale;
            const height = size.h * scale;
            return (
              <div
                key={index}
                data-page={index + 1}
                className="absolute"
                style={{ top: layout.offsets[index], left: 'calc(50% - ' + width / 2 + 'px)', width, height }}
              >
                <PdfPageSlot docId={docId} pageNo={index + 1} scale={scale} width={width} height={height} />
              </div>
            );
          })}
        </div>
      </div>

      <ScrollRail target={scrollRef} />

      <div
        className={
          'pointer-events-none absolute right-6 top-1/2 z-20 -translate-y-1/2 rounded-full border border-hairline bg-canvas/95 px-2.5 py-1 font-mono text-[11px] text-body shadow-card transition-opacity duration-200 ' +
          (chipVisible ? 'opacity-100' : 'opacity-0')
        }
      >
        {currentPage}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-[2px] bg-transparent">
        <div className="h-full bg-primary/75" style={{ width: windowRatio * 100 + '%' }} />
      </div>
    </div>
  );
}
