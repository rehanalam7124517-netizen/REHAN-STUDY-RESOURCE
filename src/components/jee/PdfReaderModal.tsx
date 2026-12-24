import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { idbGetPdfBlob } from '../../db/indexedDb';
import { addBookmark, updatePdf, updatePracticeSet } from '../../services/jeeStore';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const MAX_CANVAS_EDGE = 4096;
const MAX_CANVAS_PIXELS = 16_777_216;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.2;

export const PdfReaderModal: React.FC = () => {
  const {
    activePdfId,
    activePdfPage,
    activePracticeSetId,
    closePdfReader,
    snapshot,
    toast,
  } = useApp();

  const pdfDoc = activePdfId ? snapshot.pdfs.find((p) => p.id === activePdfId) : null;
  const practiceSet = activePracticeSetId
    ? snapshot.practiceSets.find((ps) => ps.id === activePracticeSetId)
    : pdfDoc?.lectureId
      ? snapshot.practiceSets.find((ps) => ps.pdfId === pdfDoc.id)
      : null;

  const targetUrl = pdfDoc?.url || practiceSet?.pdfUrl || '';
  const title = pdfDoc?.title || practiceSet?.title || 'PDF Reader';

  const viewerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfInstanceRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(0);

  // Track exact viewer width so pages fit cleanly at 1:1 true aspect ratio across screen sizes & rotations
  useEffect(() => {
    if (!activePdfId) return;
    const el = viewerRef.current;
    if (!el) return;

    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX =
        (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const next = Math.max(240, Math.floor(el.clientWidth - padX));
      setContainerWidth((prev) => (Math.abs(prev - next) >= 2 ? next : prev));
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('orientationchange', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', measure);
    };
  }, [activePdfId]);

  useEffect(() => {
    if (!activePdfId) return;
    let cancelled = false;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    setLoading(true);
    setErrorMsg(null);
    setNumPages(0);
    setZoom(1);

    const load = async () => {
      try {
        const localBlob = await idbGetPdfBlob(activePdfId);
        if (localBlob?.blob) {
          const buf = await localBlob.blob.arrayBuffer();
          activeTask = pdfjsLib.getDocument({ data: buf });
        } else if (targetUrl) {
          activeTask = pdfjsLib.getDocument({ url: targetUrl });
        } else {
          throw new Error('No PDF file found locally or via URL. Upload a PDF or attach a link.');
        }

        const docProxy = await activeTask.promise;
        if (cancelled) {
          await activeTask.destroy();
          return;
        }
        pdfInstanceRef.current = docProxy;
        setNumPages(docProxy.numPages);
        const startPage = Math.min(
          docProxy.numPages,
          Math.max(1, activePdfPage || pdfDoc?.lastReadPage || practiceSet?.lastOpenedPage || 1)
        );
        setPageNum(startPage);

        if (pdfDoc && pdfDoc.totalPages !== docProxy.numPages) {
          void updatePdf({
            ...pdfDoc,
            totalPages: docProxy.numPages,
            lastOpenedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to load PDF.';
          setErrorMsg(
            msg.toLowerCase().includes('fetch') || msg.toLowerCase().includes('cors')
              ? 'This external server blocked in-app PDF rendering (CORS). You can still open it in a new tab or upload the file offline.'
              : msg
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
      pdfInstanceRef.current = null;
      if (activeTask) {
        void activeTask.destroy();
      }
    };
  }, [activePdfId, targetUrl]);

  useEffect(() => {
    const docProxy = pdfInstanceRef.current;
    const canvas = canvasRef.current;
    if (!docProxy || !canvas || loading || pageNum < 1) return;
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      try {
        const page = await docProxy.getPage(pageNum);
        if (cancelled) return;

        // Compute true unscaled PDF viewport (handles embedded rotation + CropBox/MediaBox automatically)
        const baseViewport = page.getViewport({ scale: 1 });
        const fallbackWidth = Math.max(240, window.innerWidth - 32);
        const availWidth = containerWidth > 0 ? containerWidth : fallbackWidth;
        const fitTargetWidth = Math.min(availWidth, 1080);
        const fitScale = fitTargetWidth / baseViewport.width;
        const effectiveScale = Math.max(0.1, fitScale * zoom);

        const viewport = page.getViewport({ scale: effectiveScale });
        const cssWidth = Math.max(1, Math.round(viewport.width));
        const cssHeight = Math.max(1, Math.round(viewport.height));

        // Clamp high-DPR backing buffer safely so Android WebView / mobile GPUs never clip or warp canvas
        const rawDpr = window.devicePixelRatio || 1;
        let outputScale = Math.min(rawDpr, 2.5);
        const edgeScaleCap = Math.min(
          MAX_CANVAS_EDGE / viewport.width,
          MAX_CANVAS_EDGE / viewport.height
        );
        const pixelScaleCap = Math.sqrt(
          MAX_CANVAS_PIXELS / (viewport.width * viewport.height)
        );
        outputScale = Math.max(0.5, Math.min(outputScale, edgeScaleCap, pixelScaleCap));

        const pixelWidth = Math.max(1, Math.round(viewport.width * outputScale));
        const pixelHeight = Math.max(1, Math.round(viewport.height * outputScale));

        canvas.width = pixelWidth;
        canvas.height = pixelHeight;
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;
        canvas.style.aspectRatio = `${baseViewport.width} / ${baseViewport.height}`;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, pixelWidth, pixelHeight);

        const scaleX = pixelWidth / viewport.width;
        const scaleY = pixelHeight / viewport.height;
        const transform =
          scaleX !== 1 || scaleY !== 1 ? [scaleX, 0, 0, scaleY, 0, 0] : undefined;

        renderTask = page.render({ canvasContext: ctx, viewport, transform, canvas });
        await renderTask.promise;
      } catch (err) {
        const name = (err as { name?: string })?.name;
        if (name !== 'RenderingCancelledException' && !cancelled) {
          console.warn('PDF page render error:', err);
        }
      }
    };

    void renderPage();
    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [pageNum, zoom, numPages, containerWidth, loading]);

  if (!activePdfId) return null;

  const goToPage = (next: number) => {
    const clamped = Math.min(numPages || 1, Math.max(1, next));
    setPageNum(clamped);
    if (pdfDoc) {
      void updatePdf({ ...pdfDoc, lastReadPage: clamped, lastOpenedAt: new Date().toISOString() });
    }
    if (practiceSet) {
      void updatePracticeSet({ ...practiceSet, lastOpenedPage: clamped });
    }
  };

  const adjustZoom = (delta: number) => {
    setZoom((z) => {
      const next = Math.round((z + delta) * 100) / 100;
      return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
    });
  };

  const resetZoom = () => setZoom(1);

  const handleBookmarkPage = async () => {
    await addBookmark({
      targetType: 'PDF',
      targetId: activePdfId,
      subjectId: pdfDoc?.subjectId || practiceSet?.subjectId,
      title: `${title} — Page ${pageNum}`,
      pageNumber: pageNum,
    });
    toast(`Bookmarked page ${pageNum}.`, 'success');
  };

  const handlePracticeCompleteToggle = async () => {
    if (!practiceSet) return;
    const completing = practiceSet.status !== 'COMPLETED';
    await updatePracticeSet({
      ...practiceSet,
      status: completing ? 'COMPLETED' : 'IN_PROGRESS',
      completedQuestions: completing ? practiceSet.totalQuestions : practiceSet.completedQuestions,
      lastOpenedPage: pageNum,
    });
    toast(completing ? 'Practice set completed!' : 'Practice set marked In Progress.', 'success');
  };

  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex flex-col">
      {/* Toolbar */}
      <div className="h-14 px-3 sm:px-5 bg-[var(--surface-card)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={closePdfReader}
            className="p-2 rounded-xl hover:bg-[var(--surface-subtle)] text-[var(--text-primary)]"
            aria-label="Close reader"
          >
            <X size={20} />
          </button>
          <span className="text-sm font-bold truncate">{title}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {numPages > 0 && (
            <>
              <button
                type="button"
                onClick={() => goToPage(pageNum - 1)}
                disabled={pageNum <= 1}
                className="p-2 rounded-lg hover:bg-[var(--surface-subtle)] disabled:opacity-40"
                aria-label="Previous page"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="text-xs font-semibold tabular-nums px-1">
                {pageNum} / {numPages}
              </span>
              <button
                type="button"
                onClick={() => goToPage(pageNum + 1)}
                disabled={pageNum >= numPages}
                className="p-2 rounded-lg hover:bg-[var(--surface-subtle)] disabled:opacity-40"
                aria-label="Next page"
              >
                <ChevronRight size={18} />
              </button>
              <button
                type="button"
                onClick={() => adjustZoom(-ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                className="hidden sm:inline-flex p-2 rounded-lg hover:bg-[var(--surface-subtle)] disabled:opacity-40"
                aria-label="Zoom out"
              >
                <ZoomOut size={16} />
              </button>
              <button
                type="button"
                onClick={resetZoom}
                className="hidden sm:inline-flex px-2 h-8 items-center rounded-lg hover:bg-[var(--surface-subtle)] text-xs font-semibold tabular-nums text-[var(--text-secondary)]"
                title="Reset to fit width"
              >
                {zoomPercent}%
              </button>
              <button
                type="button"
                onClick={() => adjustZoom(ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                className="hidden sm:inline-flex p-2 rounded-lg hover:bg-[var(--surface-subtle)] disabled:opacity-40"
                aria-label="Zoom in"
              >
                <ZoomIn size={16} />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void handleBookmarkPage()}
            className="ss-btn-secondary px-2.5 h-9 text-xs inline-flex items-center gap-1"
          >
            <Bookmark size={14} /> <span className="hidden sm:inline">Bookmark</span>
          </button>
          {practiceSet && (
            <button
              type="button"
              onClick={() => void handlePracticeCompleteToggle()}
              className={`px-3 h-9 rounded-xl text-xs font-semibold inline-flex items-center gap-1 ${
                practiceSet.status === 'COMPLETED'
                  ? 'bg-emerald-600 text-white'
                  : 'ss-btn-primary'
              }`}
            >
              <CheckCircle2 size={14} />{' '}
              <span className="hidden sm:inline">
                {practiceSet.status === 'COMPLETED' ? 'Done' : 'Complete Set'}
              </span>
            </button>
          )}
          {targetUrl && (
            <a
              href={targetUrl}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
              title="Open external PDF"
            >
              <ExternalLink size={16} />
            </a>
          )}
        </div>
      </div>

      {/* Canvas Viewer */}
      <div
        ref={viewerRef}
        className="relative flex-1 overflow-auto p-2 sm:p-4 bg-slate-900 overscroll-contain"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 text-slate-300 gap-3">
            <Loader2 size={28} className="animate-spin text-blue-400" />
            <span className="text-sm font-medium">Loading PDF document...</span>
          </div>
        )}
        {!loading && errorMsg && (
          <div className="mx-auto ss-card max-w-md w-full p-6 text-center space-y-4 mt-12">
            <h3 className="text-base font-bold">Cannot preview PDF inline</h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">{errorMsg}</p>
            {targetUrl && (
              <a
                href={targetUrl}
                target="_blank"
                rel="noreferrer"
                className="ss-btn-primary px-4 h-10 text-xs inline-flex items-center gap-2"
              >
                Open PDF in New Tab <ExternalLink size={14} />
              </a>
            )}
          </div>
        )}
        {!loading && !errorMsg && (
          <div className="min-w-full w-fit min-h-full flex items-start justify-center pb-14 sm:pb-4">
            <canvas
              ref={canvasRef}
              className="rounded-lg shadow-2xl bg-white block shrink-0 max-w-none"
            />
          </div>
        )}
      </div>

      {/* Compact mobile zoom bar */}
      {!loading && !errorMsg && numPages > 0 && (
        <div className="sm:hidden pointer-events-none fixed bottom-3 inset-x-0 flex justify-center z-50 safe-bottom">
          <div className="pointer-events-auto inline-flex items-center gap-1 px-2 py-1 rounded-full bg-slate-900/90 border border-white/15 text-white shadow-xl backdrop-blur-md">
            <button
              type="button"
              onClick={() => adjustZoom(-ZOOM_STEP)}
              disabled={zoom <= MIN_ZOOM}
              className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-35"
              aria-label="Zoom out"
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              className="px-2 py-1 text-[11px] font-semibold tabular-nums rounded-full hover:bg-white/15"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(ZOOM_STEP)}
              disabled={zoom >= MAX_ZOOM}
              className="p-1.5 rounded-full hover:bg-white/15 disabled:opacity-35"
              aria-label="Zoom in"
            >
              <ZoomIn size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
