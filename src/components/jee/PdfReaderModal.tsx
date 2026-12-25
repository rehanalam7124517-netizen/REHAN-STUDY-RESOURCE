import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  ExternalLink,
  LayoutGrid,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  RotateCw,
  ScrollText,
  Search,
  Square,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { idbGetPdfBlob } from '../../db/indexedDb';
import {
  addBookmark,
  deleteBookmark,
  updatePdf,
  updatePracticeSet,
  updateUserSettings,
} from '../../services/jeeStore';
import {
  computePageLayout,
  getGoogleDrivePreviewUrl,
  getPdfFilterStyle,
  MAX_ZOOM,
  MIN_ZOOM,
  normalizePdfFetchUrl,
  renderPageDoubleBuffered,
  ZOOM_STEP,
  type PdfFitMode,
  type PdfReaderMode,
  type PdfTheme,
} from '../../utils/pdfHelpers';
import { PdfThumbnailDrawer } from './PdfThumbnailDrawer';
import { PdfScrollPage } from './PdfScrollPage';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const PREFS_KEY = 'studysync_pdf_prefs_v1';

interface ReaderPrefs {
  mode: PdfReaderMode;
  theme: PdfTheme;
  fitMode: PdfFitMode;
}

function loadPrefs(): ReaderPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return { mode: 'scroll', theme: 'normal', fitMode: 'width' };
    const p = JSON.parse(raw) as Partial<ReaderPrefs>;
    return {
      mode: p.mode === 'single' ? 'single' : 'scroll',
      theme: p.theme === 'sepia' || p.theme === 'night' ? p.theme : 'normal',
      fitMode: p.fitMode === 'page' ? 'page' : 'width',
    };
  } catch {
    return { mode: 'scroll', theme: 'normal', fitMode: 'width' };
  }
}

function savePrefs(prefs: ReaderPrefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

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
    : pdfDoc
      ? snapshot.practiceSets.find((ps) => ps.pdfId === pdfDoc.id)
      : null;

  const targetUrl = pdfDoc?.url || practiceSet?.pdfUrl || '';
  const title = pdfDoc?.title || practiceSet?.title || 'PDF Reader';
  const drivePreviewUrl = useMemo(() => getGoogleDrivePreviewUrl(targetUrl), [targetUrl]);

  // Keep latest records in refs so persistence never causes doc reload loops
  const pdfDocRef = useRef(pdfDoc);
  const practiceSetRef = useRef(practiceSet);
  pdfDocRef.current = pdfDoc;
  practiceSetRef.current = practiceSet;

  const viewerRef = useRef<HTMLDivElement | null>(null);
  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfInstanceRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const localBlobRef = useRef<Blob | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const pageNodesRef = useRef<Map<number, HTMLDivElement>>(new Map());
  const visibleRatiosRef = useRef<Map<number, number>>(new Map());
  const didInitialScrollRef = useRef(false);

  // Gesture refs
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const swipeStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapRef = useRef<number>(0);

  const [prefs, setPrefs] = useState<ReaderPrefs>(() => {
    const cloud = snapshot.userSettings?.pdfPrefs;
    if (cloud) return cloud;
    return loadPrefs();
  });

  // Keep prefs synced if cloud pull updates userSettings
  useEffect(() => {
    const cloud = snapshot.userSettings?.pdfPrefs;
    if (!cloud) return;
    setPrefs((prev) =>
      prev.mode === cloud.mode && prev.theme === cloud.theme && prev.fitMode === cloud.fitMode
        ? prev
        : cloud
    );
  }, [snapshot.userSettings?.pdfPrefs]);

  const [loading, setLoading] = useState(true);
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [useDriveEmbed, setUseDriveEmbed] = useState(false);

  // Password prompt
  const [passwordNeeded, setPasswordNeeded] = useState(false);
  const [passwordWrong, setPasswordWrong] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const passwordCallbackRef = useRef<((pw: string) => void) | null>(null);

  // Document & Viewport state
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [defaultAspect, setDefaultAspect] = useState(1.414); // A4 fallback
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [containerSize, setContainerSize] = useState({ w: 0, h: 0 });
  const [renderingPage, setRenderingPage] = useState(false);

  // UI Overlays
  const [chromeHidden, setChromeHidden] = useState(false);
  const [thumbsOpen, setThumbsOpen] = useState(false);
  const [pageJumpOpen, setPageJumpOpen] = useState(false);
  const [pageJumpValue, setPageJumpValue] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchMatches, setSearchMatches] = useState<number[]>([]);
  const [matchCursor, setMatchCursor] = useState(0);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchCancelRef = useRef(false);

  const updatePref = useCallback(<K extends keyof ReaderPrefs>(key: K, val: ReaderPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: val };
      savePrefs(next);
      void updateUserSettings({ pdfPrefs: next });
      return next;
    });
  }, []);

  const cycleTheme = () => {
    const order: PdfTheme[] = ['normal', 'sepia', 'night'];
    const idx = order.indexOf(prefs.theme);
    const next = order[(idx + 1) % order.length];
    updatePref('theme', next);
    toast(
      next === 'night' ? 'Night mode on' : next === 'sepia' ? 'Sepia comfort on' : 'Original colors',
      'info'
    );
  };

  // Bookmarked pages for this PDF
  const pdfBookmarks = useMemo(
    () =>
      snapshot.bookmarks.filter(
        (b) => b.targetType === 'PDF' && b.targetId === activePdfId && typeof b.pageNumber === 'number'
      ),
    [snapshot.bookmarks, activePdfId]
  );
  const bookmarkedPages = useMemo(
    () => new Set(pdfBookmarks.map((b) => b.pageNumber as number)),
    [pdfBookmarks]
  );
  const currentPageBookmark = useMemo(
    () => pdfBookmarks.find((b) => b.pageNumber === pageNum) || null,
    [pdfBookmarks, pageNum]
  );

  // Debounced persistence of last read page
  const persistLastPage = useCallback((pg: number, immediate = false) => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const write = () => {
      const doc = pdfDocRef.current;
      const ps = practiceSetRef.current;
      if (doc && doc.lastReadPage !== pg) {
        void updatePdf({ ...doc, lastReadPage: pg, lastOpenedAt: new Date().toISOString() });
      }
      if (ps && ps.lastOpenedPage !== pg) {
        void updatePracticeSet({ ...ps, lastOpenedPage: pg });
      }
    };
    if (immediate) write();
    else saveTimerRef.current = window.setTimeout(write, 380);
  }, []);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  // Measure viewer container size accurately (tracks resize + orientation changes)
  useEffect(() => {
    if (!activePdfId) return;
    const el = viewerRef.current;
    if (!el) return;

    const measure = () => {
      const style = window.getComputedStyle(el);
      const padX = (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
      const padY = (parseFloat(style.paddingTop) || 0) + (parseFloat(style.paddingBottom) || 0);
      const w = Math.max(220, Math.floor(el.clientWidth - padX));
      const h = Math.max(220, Math.floor(el.clientHeight - padY));
      setContainerSize((prev) =>
        Math.abs(prev.w - w) >= 2 || Math.abs(prev.h - h) >= 2 ? { w, h } : prev
      );
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('orientationchange', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('orientationchange', measure);
    };
  }, [activePdfId, chromeHidden, searchOpen]);

  // Load PDF document (offline IndexedDB first, then normalized URL, with Drive embed fallback)
  useEffect(() => {
    if (!activePdfId) return;
    let cancelled = false;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    localBlobRef.current = null;
    didInitialScrollRef.current = false;
    visibleRatiosRef.current.clear();
    pageNodesRef.current.clear();

    setLoading(true);
    setLoadProgress(null);
    setErrorMsg(null);
    setUseDriveEmbed(false);
    setPasswordNeeded(false);
    setPasswordWrong(false);
    setPasswordInput('');
    setNumPages(0);
    setZoom(1);
    setRotation(0);
    setSearchMatches([]);
    setSearchQuery('');
    setSearchOpen(false);
    setThumbsOpen(false);
    setChromeHidden(false);

    const load = async () => {
      try {
        // Check multiple candidate keys so practice-set-linked PDFs always resolve offline
        const doc = pdfDocRef.current;
        const ps = practiceSetRef.current;
        const candidateIds = Array.from(
          new Set([activePdfId, doc?.id, ps?.pdfId].filter(Boolean) as string[])
        );
        let localRecord = undefined;
        for (const cid of candidateIds) {
          localRecord = await idbGetPdfBlob(cid);
          if (localRecord?.blob) break;
        }

        if (localRecord?.blob) {
          localBlobRef.current = localRecord.blob;
          const buf = await localRecord.blob.arrayBuffer();
          activeTask = pdfjsLib.getDocument({
            data: new Uint8Array(buf),
            useSystemFonts: true,
          });
        } else if (targetUrl) {
          const normalized = normalizePdfFetchUrl(targetUrl);
          activeTask = pdfjsLib.getDocument({
            url: normalized,
            useSystemFonts: true,
            withCredentials: false,
          });
        } else {
          throw new Error('No PDF file found locally or via URL. Upload a PDF or attach a valid link.');
        }

        activeTask.onProgress = ({ loaded, total }: { loaded: number; total: number }) => {
          if (cancelled || !total) return;
          setLoadProgress(Math.min(100, Math.round((loaded / total) * 100)));
        };

        activeTask.onPassword = (updatePassword: (password: string) => void, reason: number) => {
          if (cancelled) return;
          passwordCallbackRef.current = updatePassword;
          setPasswordWrong(reason === pdfjsLib.PasswordResponses.INCORRECT_PASSWORD);
          setPasswordNeeded(true);
          setLoading(false);
        };

        const docProxy = await activeTask.promise;
        if (cancelled) {
          await activeTask.destroy();
          return;
        }
        setPasswordNeeded(false);
        pdfInstanceRef.current = docProxy;
        setNumPages(docProxy.numPages);

        // Read page 1 aspect ratio for accurate continuous-scroll placeholders
        try {
          const p1 = await docProxy.getPage(1);
          const vp = p1.getViewport({ scale: 1 });
          if (vp.width > 0 && vp.height > 0) {
            setDefaultAspect(vp.height / vp.width);
          }
        } catch {
          // keep A4 fallback
        }

        const startPage = Math.min(
          docProxy.numPages,
          Math.max(
            1,
            activePdfPage || doc?.lastReadPage || ps?.lastOpenedPage || 1
          )
        );
        setPageNum(startPage);

        if (doc && doc.totalPages !== docProxy.numPages) {
          void updatePdf({
            ...doc,
            totalPages: docProxy.numPages,
            lastOpenedAt: new Date().toISOString(),
          });
        }
      } catch (err) {
        if (cancelled) return;
        const rawMsg = err instanceof Error ? err.message : 'Unable to load PDF.';
        const lower = rawMsg.toLowerCase();
        if (
          drivePreviewUrl &&
          (lower.includes('fetch') || lower.includes('cors') || lower.includes('invalid pdf') || lower.includes('missing pdf'))
        ) {
          setUseDriveEmbed(true);
          setErrorMsg(null);
        } else {
          setErrorMsg(
            lower.includes('fetch') || lower.includes('cors') || lower.includes('network')
              ? 'This external server blocked in-app PDF rendering (CORS). Open it in a new tab or upload the file for offline reading.'
              : rawMsg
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
      passwordCallbackRef.current = null;
      if (activeTask) {
        void activeTask.destroy();
      }
    };
    // Intentionally keyed on document identity + URL so snapshot refreshes don't reload the PDF
  }, [activePdfId, targetUrl, drivePreviewUrl]);

  // Render single page mode using double-buffered atomic swap (zero flash, zero distortion)
  useEffect(() => {
    if (prefs.mode !== 'single') return;
    const docProxy = pdfInstanceRef.current;
    const canvas = singleCanvasRef.current;
    if (!docProxy || !canvas || loading || errorMsg || useDriveEmbed || pageNum < 1) return;

    let cancelled = false;
    let activeTask: pdfjsLib.RenderTask | null = null;
    setRenderingPage(true);

    const run = async () => {
      try {
        const page = await docProxy.getPage(pageNum);
        if (cancelled || !singleCanvasRef.current) return;

        const fallbackW = Math.max(220, window.innerWidth - 24);
        const fallbackH = Math.max(220, window.innerHeight - 130);
        const layout = computePageLayout(page, {
          containerWidth: containerSize.w > 0 ? containerSize.w : fallbackW,
          containerHeight: containerSize.h > 0 ? containerSize.h : fallbackH,
          zoom,
          fitMode: prefs.fitMode,
          rotation,
          maxFitWidth: 1120,
          maxDpr: 2.25,
        });

        await renderPageDoubleBuffered(
          page,
          singleCanvasRef.current,
          layout,
          (task) => {
            activeTask = task;
          }
        );

        // Pre-warm next page in background for snappy page turns
        if (!cancelled && pageNum < docProxy.numPages) {
          void docProxy.getPage(pageNum + 1).catch(() => {});
        }
      } catch (err) {
        const name = (err as { name?: string })?.name;
        if (name !== 'RenderingCancelledException' && !cancelled) {
          console.warn('Single page render warning:', err);
        }
      } finally {
        if (!cancelled) setRenderingPage(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
      activeTask?.cancel();
    };
  }, [
    prefs.mode,
    prefs.fitMode,
    pageNum,
    zoom,
    rotation,
    numPages,
    containerSize.w,
    containerSize.h,
    loading,
    errorMsg,
    useDriveEmbed,
  ]);

  // Initial scroll to saved page when opening in continuous scroll mode
  useEffect(() => {
    if (prefs.mode !== 'scroll' || loading || numPages <= 0 || didInitialScrollRef.current) return;
    didInitialScrollRef.current = true;
    if (pageNum <= 1) return;
    const t = window.setTimeout(() => {
      const node = pageNodesRef.current.get(pageNum);
      node?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }, 80);
    return () => window.clearTimeout(t);
  }, [prefs.mode, loading, numPages, pageNum]);

  const registerNode = useCallback((pg: number, el: HTMLDivElement | null) => {
    if (el) pageNodesRef.current.set(pg, el);
    else pageNodesRef.current.delete(pg);
  }, []);

  const handlePageVisibility = useCallback(
    (pg: number, ratio: number) => {
      if (prefs.mode !== 'scroll') return;
      if (ratio <= 0) visibleRatiosRef.current.delete(pg);
      else visibleRatiosRef.current.set(pg, ratio);

      let bestPage = -1;
      let bestRatio = 0;
      visibleRatiosRef.current.forEach((r, p) => {
        if (r > bestRatio || (r === bestRatio && p < bestPage)) {
          bestRatio = r;
          bestPage = p;
        }
      });
      if (bestPage > 0) {
        setPageNum((prev) => {
          if (prev !== bestPage) {
            persistLastPage(bestPage);
            return bestPage;
          }
          return prev;
        });
      }
    },
    [prefs.mode, persistLastPage]
  );

  const goToPage = useCallback(
    (next: number, smooth = true) => {
      const clamped = Math.min(numPages || 1, Math.max(1, next));
      setPageNum(clamped);
      persistLastPage(clamped);
      if (prefs.mode === 'scroll') {
        const node = pageNodesRef.current.get(clamped);
        if (node) {
          node.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
        }
      } else if (viewerRef.current) {
        viewerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [numPages, prefs.mode, persistLastPage]
  );

  const adjustZoom = useCallback((delta: number) => {
    setZoom((z) => {
      const next = Math.round((z + delta) * 100) / 100;
      return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next));
    });
  }, []);

  const resetZoom = useCallback(() => setZoom(1), []);

  const handleRotate = useCallback(() => {
    setRotation((r) => (r + 90) % 360);
  }, []);

  const toggleMode = useCallback(() => {
    const next: PdfReaderMode = prefs.mode === 'scroll' ? 'single' : 'scroll';
    updatePref('mode', next);
    didInitialScrollRef.current = false;
    toast(next === 'scroll' ? 'Continuous scroll mode' : 'Single page mode', 'info');
  }, [prefs.mode, updatePref, toast]);

  // Keyboard shortcuts for desktop web
  useEffect(() => {
    if (!activePdfId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') {
          setSearchOpen(false);
          setPageJumpOpen(false);
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setSearchOpen(true);
        window.setTimeout(() => searchInputRef.current?.focus(), 40);
        return;
      }
      if (e.key === 'Escape') {
        if (thumbsOpen) setThumbsOpen(false);
        else if (searchOpen) setSearchOpen(false);
        else if (pageJumpOpen) setPageJumpOpen(false);
        else {
          persistLastPage(pageNum, true);
          closePdfReader();
        }
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        goToPage(pageNum + 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        goToPage(pageNum - 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        adjustZoom(ZOOM_STEP);
      } else if (e.key === '-') {
        e.preventDefault();
        adjustZoom(-ZOOM_STEP);
      } else if (e.key === '0') {
        e.preventDefault();
        resetZoom();
      } else if (e.key.toLowerCase() === 'r') {
        handleRotate();
      } else if (e.key.toLowerCase() === 'f') {
        setChromeHidden((h) => !h);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePdfId,
    thumbsOpen,
    searchOpen,
    pageJumpOpen,
    pageNum,
    goToPage,
    adjustZoom,
    resetZoom,
    handleRotate,
    persistLastPage,
    closePdfReader,
  ]);

  // Ctrl+Wheel zoom
  useEffect(() => {
    const el = viewerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      adjustZoom(e.deltaY < 0 ? 0.15 : -0.15);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [adjustZoom]);

  // Touch gestures: 2-finger pinch zoom, double-tap zoom, single-page swipe
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartRef.current = { dist: Math.hypot(dx, dy), zoom };
      swipeStartRef.current = null;
      return;
    }
    if (e.touches.length === 1) {
      swipeStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        time: Date.now(),
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchStartRef.current.dist > 10) {
        const ratio = dist / pinchStartRef.current.dist;
        const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, pinchStartRef.current.zoom * ratio));
        setZoom(Math.round(next * 100) / 100);
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (pinchStartRef.current && e.touches.length < 2) {
      pinchStartRef.current = null;
      return;
    }
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || e.changedTouches.length !== 1) return;

    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;
    const dt = Date.now() - start.time;

    // Horizontal swipe page turn (only in single-page mode when not zoomed in)
    if (
      prefs.mode === 'single' &&
      zoom <= 1.08 &&
      dt < 420 &&
      Math.abs(dx) > 65 &&
      Math.abs(dx) > Math.abs(dy) * 1.6
    ) {
      if (dx < 0 && pageNum < numPages) goToPage(pageNum + 1);
      else if (dx > 0 && pageNum > 1) goToPage(pageNum - 1);
    }
  };

  const handleCanvasTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      // Double-tap toggles quick zoom
      setZoom((z) => (z > 1.2 ? 1 : 1.8));
      lastTapRef.current = 0;
    } else {
      lastTapRef.current = now;
    }
  };

  // In-PDF text search across all pages
  const runSearch = async (query: string) => {
    const q = query.trim().toLowerCase();
    const docProxy = pdfInstanceRef.current;
    searchCancelRef.current = true;
    await Promise.resolve();
    searchCancelRef.current = false;

    if (!q || !docProxy) {
      setSearchMatches([]);
      setMatchCursor(0);
      setSearching(false);
      return;
    }

    setSearching(true);
    const matches: number[] = [];
    try {
      for (let i = 1; i <= docProxy.numPages; i++) {
        if (searchCancelRef.current) return;
        const page = await docProxy.getPage(i);
        const content = await page.getTextContent();
        const text = content.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .toLowerCase();
        if (text.includes(q)) {
          matches.push(i);
          if (matches.length === 1) {
            setSearchMatches([...matches]);
            setMatchCursor(0);
            goToPage(i);
          }
        }
      }
      if (!searchCancelRef.current) {
        setSearchMatches(matches);
        if (matches.length === 0) {
          toast(`No matches for "${query.trim()}"`, 'info');
        } else {
          toast(`Found on ${matches.length} page${matches.length > 1 ? 's' : ''}`, 'success');
        }
      }
    } catch {
      toast('Could not search text in this PDF (it may be scanned images).', 'info');
    } finally {
      if (!searchCancelRef.current) setSearching(false);
    }
  };

  const stepMatch = (dir: 1 | -1) => {
    if (searchMatches.length === 0) return;
    const nextIdx = (matchCursor + dir + searchMatches.length) % searchMatches.length;
    setMatchCursor(nextIdx);
    goToPage(searchMatches[nextIdx]);
  };

  const handleBookmarkToggle = async () => {
    if (!activePdfId) return;
    if (currentPageBookmark) {
      await deleteBookmark(currentPageBookmark.id);
      toast(`Removed bookmark on page ${pageNum}.`, 'info');
    } else {
      await addBookmark({
        targetType: 'PDF',
        targetId: activePdfId,
        subjectId: pdfDoc?.subjectId || practiceSet?.subjectId,
        title: `${title} — Page ${pageNum}`,
        pageNumber: pageNum,
      });
      toast(`Bookmarked page ${pageNum}.`, 'success');
    }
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
    toast(completing ? 'Practice set completed!' : 'Marked In Progress.', 'success');
  };

  const handleDownload = () => {
    if (localBlobRef.current) {
      const objUrl = URL.createObjectURL(localBlobRef.current);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = pdfDoc?.fileName || `${title.replace(/[^a-z0-9-_ ]/gi, '') || 'document'}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(objUrl), 2500);
      toast('Downloading PDF...', 'success');
      return;
    }
    if (targetUrl) {
      const a = document.createElement('a');
      a.href = targetUrl;
      a.target = '_blank';
      a.rel = 'noreferrer';
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  };

  const handleClose = () => {
    persistLastPage(pageNum, true);
    closePdfReader();
  };

  const handleSubmitPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordCallbackRef.current) return;
    setLoading(true);
    setPasswordNeeded(false);
    passwordCallbackRef.current(passwordInput);
  };

  const handlePageJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(pageJumpValue, 10);
    if (!Number.isNaN(num)) goToPage(num);
    setPageJumpOpen(false);
    setPageJumpValue('');
  };

  if (!activePdfId) return null;

  const zoomPercent = Math.round(zoom * 100);
  const progressPct = numPages > 0 ? Math.round((pageNum / numPages) * 100) : 0;
  const filterStyle = getPdfFilterStyle(prefs.theme);
  const isNightBg = prefs.theme === 'night';
  const isSepiaBg = prefs.theme === 'sepia';
  const viewerBgClass = isNightBg
    ? 'bg-[#0B0E14]'
    : isSepiaBg
      ? 'bg-[#2C261F]'
      : 'bg-slate-900';
  const hasDoc = !loading && !errorMsg && !passwordNeeded && !useDriveEmbed && numPages > 0;

  return (
    <div className="fixed inset-0 z-[70] bg-slate-950 flex flex-col select-none">
      {/* Ultra-thin Top Reading Progress Line */}
      {numPages > 0 && (
        <div className="h-[2.5px] w-full bg-slate-800 shrink-0 relative z-30">
          <div
            className="h-full bg-gradient-to-r from-blue-500 via-violet-500 to-teal-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Top Toolbar */}
      {!chromeHidden && (
        <header className="shrink-0 bg-slate-950/95 border-b border-white/10 text-slate-100 safe-top relative z-30">
          <div className="h-12 sm:h-13 px-2 sm:px-3.5 flex items-center justify-between gap-1.5">
            {/* Left: Close + Title */}
            <div className="flex items-center gap-1.5 min-w-0">
              <button
                type="button"
                onClick={handleClose}
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 text-slate-200 shrink-0"
                aria-label="Close reader"
              >
                <X size={19} />
              </button>
              <span className="font-display text-[13px] sm:text-sm font-semibold truncate max-w-[140px] sm:max-w-[260px]">
                {title}
              </span>
            </div>

            {/* Right: Smart Reader Controls */}
            <div className="flex items-center gap-1 shrink-0">
              {hasDoc && (
                <>
                  <button
                    type="button"
                    onClick={() => setThumbsOpen(true)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 text-slate-200"
                    title="Page thumbnails"
                    aria-label="Page thumbnails"
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchOpen((o) => {
                        const next = !o;
                        if (next) window.setTimeout(() => searchInputRef.current?.focus(), 40);
                        return next;
                      });
                    }}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      searchOpen
                        ? 'bg-blue-500/25 text-blue-300'
                        : 'hover:bg-white/10 text-slate-200'
                    }`}
                    title="Search text (Ctrl+F)"
                    aria-label="Search text"
                  >
                    <Search size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={cycleTheme}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                      prefs.theme !== 'normal'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'hover:bg-white/10 text-slate-200'
                    }`}
                    title={`Theme: ${prefs.theme} (tap to switch)`}
                    aria-label="Switch reading theme"
                  >
                    {prefs.theme === 'night' ? <Moon size={16} /> : <Sun size={16} />}
                  </button>
                  <button
                    type="button"
                    onClick={handleRotate}
                    className="hidden sm:inline-flex w-8 h-8 rounded-lg items-center justify-center hover:bg-white/10 text-slate-200"
                    title="Rotate 90° (R)"
                    aria-label="Rotate page"
                  >
                    <RotateCw size={15} />
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={() => void handleBookmarkToggle()}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                  currentPageBookmark
                    ? 'bg-amber-500/20 text-amber-400'
                    : 'hover:bg-white/10 text-slate-200'
                }`}
                title={currentPageBookmark ? 'Remove page bookmark' : 'Bookmark this page'}
                aria-label="Bookmark page"
              >
                <Bookmark size={16} fill={currentPageBookmark ? 'currentColor' : 'none'} />
              </button>

              {practiceSet && (
                <button
                  type="button"
                  onClick={() => void handlePracticeCompleteToggle()}
                  className={`h-8 px-2 sm:px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 ${
                    practiceSet.status === 'COMPLETED'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-blue-600 hover:bg-blue-500 text-white'
                  }`}
                >
                  <CheckCircle2 size={14} />
                  <span className="hidden md:inline">
                    {practiceSet.status === 'COMPLETED' ? 'Done' : 'Complete'}
                  </span>
                </button>
              )}

              {(localBlobRef.current || targetUrl) && (
                <button
                  type="button"
                  onClick={handleDownload}
                  className="hidden sm:inline-flex w-8 h-8 rounded-lg items-center justify-center hover:bg-white/10 text-slate-200"
                  title="Download PDF"
                  aria-label="Download PDF"
                >
                  <Download size={15} />
                </button>
              )}

              {targetUrl && (
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-8 h-8 rounded-lg inline-flex items-center justify-center hover:bg-white/10 text-slate-200"
                  title="Open in new tab"
                  aria-label="Open external link"
                >
                  <ExternalLink size={15} />
                </a>
              )}

              {hasDoc && (
                <button
                  type="button"
                  onClick={() => setChromeHidden(true)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 text-slate-200"
                  title="Fullscreen focus mode (F)"
                  aria-label="Hide toolbars"
                >
                  <Maximize2 size={15} />
                </button>
              )}
            </div>
          </div>

          {/* Inline Search Bar */}
          {searchOpen && hasDoc && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runSearch(searchQuery);
              }}
              className="px-2.5 sm:px-4 pb-2 pt-0.5 flex items-center gap-1.5 border-t border-white/10 bg-slate-900/90"
            >
              <div className="relative flex-1 min-w-0">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search inside PDF..."
                  className="w-full h-8 pl-8 pr-3 rounded-lg bg-slate-800 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="h-8 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white shrink-0 disabled:opacity-50"
              >
                {searching ? <Loader2 size={13} className="animate-spin" /> : 'Find'}
              </button>
              {searchMatches.length > 0 && (
                <div className="inline-flex items-center gap-0.5 shrink-0 text-[11px] font-semibold text-slate-200 tabular-nums">
                  <span className="px-1">
                    {matchCursor + 1}/{searchMatches.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => stepMatch(-1)}
                    className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center"
                    aria-label="Previous match"
                  >
                    <ChevronUp size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepMatch(1)}
                    className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center"
                    aria-label="Next match"
                  >
                    <ChevronDown size={14} />
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  searchCancelRef.current = true;
                  setSearchOpen(false);
                  setSearchMatches([]);
                }}
                className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-slate-300 shrink-0"
                aria-label="Close search"
              >
                <X size={14} />
              </button>
            </form>
          )}
        </header>
      )}

      {/* Restore Fullscreen Button */}
      {chromeHidden && (
        <button
          type="button"
          onClick={() => setChromeHidden(false)}
          className="fixed top-3 right-3 z-50 h-9 px-3 rounded-full bg-slate-900/85 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xl backdrop-blur-md safe-top"
          aria-label="Exit fullscreen"
        >
          <Minimize2 size={14} /> Controls
        </button>
      )}

      {/* Main Viewer Viewport */}
      <div
        ref={viewerRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative flex-1 overflow-auto p-2 sm:p-4 overscroll-contain transition-colors ${viewerBgClass}`}
        style={{ WebkitOverflowScrolling: 'touch', touchAction: 'pan-x pan-y' }}
      >
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 text-slate-300 gap-3">
            <Loader2 size={30} className="animate-spin text-blue-400" />
            <span className="text-sm font-medium">
              {loadProgress !== null ? `Loading PDF... ${loadProgress}%` : 'Opening PDF document...'}
            </span>
            {loadProgress !== null && (
              <div className="w-48 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-blue-500 transition-all duration-150"
                  style={{ width: `${loadProgress}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Password Prompt */}
        {!loading && passwordNeeded && (
          <form
            onSubmit={handleSubmitPassword}
            className="mx-auto mt-16 max-w-sm w-full rounded-2xl bg-slate-900 border border-white/15 p-6 text-center space-y-4 shadow-2xl"
          >
            <div className="w-12 h-12 mx-auto rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center">
              <Lock size={22} />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-white">Password Protected PDF</h3>
              <p className="text-xs text-slate-400">
                {passwordWrong ? 'Incorrect password. Please try again.' : 'Enter the password to open this document.'}
              </p>
            </div>
            <input
              type="password"
              required
              autoFocus
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="PDF password"
              className="w-full h-10 px-3.5 rounded-xl bg-slate-800 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
              >
                Unlock
              </button>
            </div>
          </form>
        )}

        {/* Google Drive Smart Embedded Viewer */}
        {!loading && useDriveEmbed && drivePreviewUrl && (
          <div className="w-full h-full flex flex-col gap-2">
            <iframe
              src={drivePreviewUrl}
              title={title}
              className="w-full flex-1 rounded-xl border border-white/10 bg-white min-h-[72vh]"
              allow="autoplay"
            />
          </div>
        )}

        {/* Error Fallback */}
        {!loading && !passwordNeeded && !useDriveEmbed && errorMsg && (
          <div className="mx-auto mt-14 max-w-md w-full rounded-2xl bg-slate-900 border border-white/12 p-6 text-center space-y-4 shadow-2xl">
            <h3 className="font-display text-base font-bold text-white">Cannot preview PDF inline</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{errorMsg}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {drivePreviewUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setUseDriveEmbed(true);
                  }}
                  className="h-10 px-4 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  Try Drive Viewer
                </button>
              )}
              {targetUrl && (
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  Open in New Tab <ExternalLink size={14} />
                </a>
              )}
            </div>
          </div>
        )}

        {/* Single Page Mode (double-buffered, zero flicker, true aspect ratio) */}
        {hasDoc && prefs.mode === 'single' && (
          <div
            onClick={handleCanvasTap}
            className="min-w-full w-fit min-h-full flex items-start justify-center pb-16"
          >
            <div className="relative">
              <canvas
                ref={singleCanvasRef}
                className="rounded-lg shadow-2xl bg-white block shrink-0 max-w-none transition-[filter] duration-200"
                style={{ filter: filterStyle }}
              />
              {renderingPage && (
                <div className="pointer-events-none absolute top-2 right-2 w-6 h-6 rounded-full bg-slate-900/70 flex items-center justify-center">
                  <Loader2 size={13} className="animate-spin text-white" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* Continuous Scroll Mode (lazy IntersectionObserver, memory-safe on APK) */}
        {hasDoc && prefs.mode === 'scroll' && pdfInstanceRef.current && (
          <div
            onClick={handleCanvasTap}
            className="min-w-full w-fit flex flex-col items-center gap-3 pb-20"
          >
            {Array.from({ length: numPages }, (_, i) => i + 1).map((pg) => (
              <PdfScrollPage
                key={`${pg}-${rotation}`}
                pdfDoc={pdfInstanceRef.current!}
                pageNumber={pg}
                containerWidth={containerSize.w > 0 ? containerSize.w : Math.max(240, window.innerWidth - 24)}
                containerHeight={containerSize.h > 0 ? containerSize.h : Math.max(320, window.innerHeight - 130)}
                zoom={zoom}
                fitMode={prefs.fitMode}
                rotation={rotation}
                defaultAspect={defaultAspect}
                filterStyle={filterStyle}
                highlighted={searchMatches.includes(pg)}
                onBecomeVisible={handlePageVisibility}
                registerNode={registerNode}
              />
            ))}
          </div>
        )}

        {/* Thumbnail Drawer */}
        <PdfThumbnailDrawer
          open={thumbsOpen}
          pdfDoc={pdfInstanceRef.current}
          numPages={numPages}
          currentPage={pageNum}
          rotation={rotation}
          filterStyle={filterStyle}
          bookmarkedPages={bookmarkedPages}
          onSelectPage={(pg) => goToPage(pg, false)}
          onClose={() => setThumbsOpen(false)}
        />
      </div>

      {/* Unified Floating Bottom Control Dock */}
      {hasDoc && !chromeHidden && (
        <div className="pointer-events-none fixed bottom-2.5 inset-x-0 flex justify-center z-40 px-2 safe-bottom">
          <div className="pointer-events-auto inline-flex items-center gap-0.5 sm:gap-1 px-1.5 sm:px-2 py-1 rounded-full bg-slate-950/92 border border-white/15 text-white shadow-2xl backdrop-blur-md max-w-full">
            <button
              type="button"
              onClick={() => goToPage(pageNum - 1)}
              disabled={pageNum <= 1}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-30 shrink-0"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>

            {pageJumpOpen ? (
              <form onSubmit={handlePageJumpSubmit} className="inline-flex items-center gap-1 px-1">
                <input
                  type="number"
                  min={1}
                  max={numPages}
                  autoFocus
                  value={pageJumpValue}
                  onChange={(e) => setPageJumpValue(e.target.value)}
                  onBlur={() => setPageJumpOpen(false)}
                  placeholder={String(pageNum)}
                  className="w-12 h-7 px-1.5 rounded-md bg-slate-800 border border-blue-400 text-center text-[11.5px] font-bold text-white tabular-nums focus:outline-none"
                />
                <span className="text-[11px] text-slate-400 tabular-nums">/ {numPages}</span>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setPageJumpValue(String(pageNum));
                  setPageJumpOpen(true);
                }}
                className="px-2 h-7 rounded-full hover:bg-white/12 text-[11.5px] font-bold tabular-nums whitespace-nowrap shrink-0"
                title="Tap to jump to any page"
              >
                {pageNum} <span className="text-slate-400 font-medium">/ {numPages}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => goToPage(pageNum + 1)}
              disabled={pageNum >= numPages}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-30 shrink-0"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>

            <span className="w-[1px] h-5 bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => adjustZoom(-ZOOM_STEP)}
              disabled={zoom <= MIN_ZOOM}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-30 shrink-0"
              aria-label="Zoom out"
            >
              <ZoomOut size={15} />
            </button>
            <button
              type="button"
              onClick={resetZoom}
              className="px-1.5 h-7 rounded-full hover:bg-white/12 text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0"
              title="Reset zoom to 100%"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(ZOOM_STEP)}
              disabled={zoom >= MAX_ZOOM}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 disabled:opacity-30 shrink-0"
              aria-label="Zoom in"
            >
              <ZoomIn size={15} />
            </button>

            <span className="w-[1px] h-5 bg-white/15 mx-0.5 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={toggleMode}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 text-blue-300 shrink-0"
              title={prefs.mode === 'scroll' ? 'Switch to Single Page mode' : 'Switch to Continuous Scroll mode'}
              aria-label="Toggle scroll or page mode"
            >
              {prefs.mode === 'scroll' ? <ScrollText size={15} /> : <Square size={14} />}
            </button>

            <button
              type="button"
              onClick={handleRotate}
              className="sm:hidden w-8 h-8 rounded-full flex items-center justify-center hover:bg-white/15 text-slate-200 shrink-0"
              aria-label="Rotate page"
            >
              <RotateCw size={14} />
            </button>

            <button
              type="button"
              onClick={() => updatePref('fitMode', prefs.fitMode === 'width' ? 'page' : 'width')}
              className="hidden sm:inline-flex px-2 h-7 rounded-full hover:bg-white/12 text-[10.5px] font-semibold text-slate-200 whitespace-nowrap shrink-0"
              title="Toggle Fit Width / Fit Page"
            >
              {prefs.fitMode === 'width' ? 'Fit W' : 'Fit P'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
