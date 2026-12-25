import React, { useEffect, useRef, useState } from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import { X } from 'lucide-react';

interface PdfThumbnailDrawerProps {
  open: boolean;
  pdfDoc: pdfjsLib.PDFDocumentProxy | null;
  numPages: number;
  currentPage: number;
  rotation: number;
  filterStyle?: string;
  bookmarkedPages: Set<number>;
  onSelectPage: (page: number) => void;
  onClose: () => void;
}

const ThumbnailTile: React.FC<{
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  active: boolean;
  bookmarked: boolean;
  rotation: number;
  filterStyle?: string;
  onClick: () => void;
}> = ({ pdfDoc, pageNumber, active, bookmarked, rotation, filterStyle, onClick }) => {
  const wrapRef = useRef<HTMLButtonElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '180px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    let task: pdfjsLib.RenderTask | null = null;

    const run = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const rot = ((page.rotate || 0) + rotation) % 360;
        const base = page.getViewport({ scale: 1, rotation: rot });
        const thumbWidth = 108;
        const scale = thumbWidth / base.width;
        const viewport = page.getViewport({ scale, rotation: rot });

        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.round(viewport.width * dpr));
        canvas.height = Math.max(1, Math.round(viewport.height * dpr));
        canvas.style.width = `${Math.round(viewport.width)}px`;
        canvas.style.height = `${Math.round(viewport.height)}px`;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const transform: [number, number, number, number, number, number] | undefined =
          dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined;

        task = page.render({ canvas, viewport, transform });
        await task.promise;
        if (!cancelled) setRendered(true);
      } catch {
        // ignore cancelled or thumbnail errors
      }
    };

    void run();
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [visible, pdfDoc, pageNumber, rotation]);

  return (
    <button
      ref={wrapRef}
      type="button"
      onClick={onClick}
      className={`group flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-all ${
        active
          ? 'bg-blue-500/20 border-blue-400 ring-1 ring-blue-400/50'
          : 'bg-white/5 border-white/10 hover:bg-white/10'
      }`}
    >
      <div className="relative rounded-md overflow-hidden bg-slate-800/80 shadow-md flex items-center justify-center min-h-[76px] w-full">
        <canvas
          ref={canvasRef}
          className={`block max-w-full h-auto transition-opacity duration-200 ${
            rendered ? 'opacity-100' : 'opacity-0'
          }`}
          style={{ filter: filterStyle }}
        />
        {!rendered && (
          <span className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold text-slate-400 tabular-nums">
            {pageNumber}
          </span>
        )}
        {bookmarked && (
          <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 shadow" />
        )}
      </div>
      <span
        className={`text-[10.5px] font-semibold tabular-nums ${
          active ? 'text-blue-300' : 'text-slate-300'
        }`}
      >
        Page {pageNumber}
      </span>
    </button>
  );
};

export const PdfThumbnailDrawer: React.FC<PdfThumbnailDrawerProps> = ({
  open,
  pdfDoc,
  numPages,
  currentPage,
  rotation,
  filterStyle,
  bookmarkedPages,
  onSelectPage,
  onClose,
}) => {
  if (!open || !pdfDoc || numPages <= 0) return null;

  return (
    <div
      className="absolute inset-0 z-40 flex bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        className="w-[260px] sm:w-[290px] max-w-[82vw] h-full bg-slate-950/95 border-r border-white/12 flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="h-12 px-3.5 border-b border-white/10 flex items-center justify-between shrink-0">
          <span className="text-xs font-bold tracking-wide text-slate-100 uppercase">
            Pages ({numPages})
          </span>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:bg-white/10"
            aria-label="Close thumbnails"
          >
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 grid grid-cols-2 gap-2 content-start overscroll-contain">
          {Array.from({ length: numPages }, (_, i) => i + 1).map((pg) => (
            <ThumbnailTile
              key={`${pg}-${rotation}`}
              pdfDoc={pdfDoc}
              pageNumber={pg}
              active={pg === currentPage}
              bookmarked={bookmarkedPages.has(pg)}
              rotation={rotation}
              filterStyle={filterStyle}
              onClick={() => {
                onSelectPage(pg);
                onClose();
              }}
            />
          ))}
        </div>
      </aside>
    </div>
  );
};
