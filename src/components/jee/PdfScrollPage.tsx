import React, { useEffect, useRef, useState } from 'react';
import type * as pdfjsLib from 'pdfjs-dist';
import {
  computePageLayout,
  renderPageDoubleBuffered,
  type PdfFitMode,
} from '../../utils/pdfHelpers';

interface PdfScrollPageProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  containerHeight: number;
  zoom: number;
  fitMode: PdfFitMode;
  rotation: number;
  defaultAspect: number;
  filterStyle?: string;
  highlighted?: boolean;
  onBecomeVisible: (pageNumber: number, ratio: number) => void;
  registerNode: (pageNumber: number, el: HTMLDivElement | null) => void;
}

export const PdfScrollPage: React.FC<PdfScrollPageProps> = ({
  pdfDoc,
  pageNumber,
  containerWidth,
  containerHeight,
  zoom,
  fitMode,
  rotation,
  defaultAspect,
  filterStyle,
  highlighted,
  onBecomeVisible,
  registerNode,
}) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [inRenderWindow, setInRenderWindow] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>(() => {
    const w = Math.max(220, Math.min(containerWidth || 640, 1080) * zoom);
    return { w: Math.round(w), h: Math.round(w * defaultAspect) };
  });

  useEffect(() => {
    registerNode(pageNumber, wrapRef.current);
    return () => registerNode(pageNumber, null);
  }, [pageNumber, registerNode]);

  // Keep placeholder aspect proportional before page renders
  useEffect(() => {
    const safeW = Math.max(220, Math.min(containerWidth || 640, 1080));
    const cssW = Math.round(safeW * zoom);
    setBoxSize((prev) => {
      const ratio = prev.w > 0 ? prev.h / prev.w : defaultAspect;
      return { w: cssW, h: Math.max(100, Math.round(cssW * ratio)) };
    });
  }, [containerWidth, zoom, defaultAspect]);

  // Render window observer (loads 1-2 pages ahead/behind, frees far-away buffers)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInRenderWindow(entry.isIntersecting);
        }
      },
      { rootMargin: '900px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Active page tracker
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          onBecomeVisible(pageNumber, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
      },
      { threshold: [0, 0.15, 0.35, 0.55, 0.75, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [pageNumber, onBecomeVisible]);

  // Render or release canvas backing buffer
  useEffect(() => {
    if (!inRenderWindow) {
      // Free backing memory on far-offscreen pages (important on Android APK WebView)
      const c = canvasRef.current;
      if (c && (c.width > 0 || c.height > 0)) {
        c.width = 0;
        c.height = 0;
        setRendered(false);
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas || containerWidth <= 0) return;

    let cancelled = false;
    let activeTask: pdfjsLib.RenderTask | null = null;

    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const page = await pdfDoc.getPage(pageNumber);
          if (cancelled || !canvasRef.current) return;

          const layout = computePageLayout(page, {
            containerWidth,
            containerHeight,
            zoom,
            fitMode,
            rotation,
            maxFitWidth: 1080,
            maxDpr: 2,
          });
          setBoxSize({ w: layout.cssWidth, h: layout.cssHeight });

          const ok = await renderPageDoubleBuffered(
            page,
            canvasRef.current,
            layout,
            (task) => {
              activeTask = task;
            }
          );
          if (ok && !cancelled) setRendered(true);
        } catch (err) {
          const name = (err as { name?: string })?.name;
          if (name !== 'RenderingCancelledException' && !cancelled) {
            console.warn(`PDF page ${pageNumber} render warning:`, err);
          }
        }
      })();
    }, 30);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      activeTask?.cancel();
    };
  }, [inRenderWindow, pdfDoc, pageNumber, containerWidth, containerHeight, zoom, fitMode, rotation]);

  return (
    <div
      ref={wrapRef}
      data-pdf-page={pageNumber}
      className={`relative mx-auto rounded-lg shadow-2xl bg-white overflow-hidden shrink-0 transition-shadow ${
        highlighted ? 'ring-2 ring-amber-400 shadow-amber-500/20' : ''
      }`}
      style={{
        width: `${boxSize.w}px`,
        height: `${boxSize.h}px`,
      }}
    >
      <canvas
        ref={canvasRef}
        className={`block max-w-none transition-opacity duration-200 ${
          rendered ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ filter: filterStyle }}
      />
      {!rendered && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-100 text-slate-400 select-none">
          <span className="text-xs font-bold tracking-wider uppercase tabular-nums">
            Page {pageNumber}
          </span>
        </div>
      )}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1.5 right-2 px-1.5 py-0.5 rounded bg-slate-900/55 text-[9.5px] font-semibold text-white/90 tabular-nums backdrop-blur-sm"
      >
        {pageNumber}
      </span>
    </div>
  );
};
