import type * as pdfjsLib from 'pdfjs-dist';

export const MAX_CANVAS_EDGE = 4096;
export const MAX_CANVAS_PIXELS = 16_777_216;
export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 3.5;
export const ZOOM_STEP = 0.25;

export type PdfReaderMode = 'single' | 'scroll';
export type PdfFitMode = 'width' | 'page';
export type PdfTheme = 'normal' | 'sepia' | 'night';

/**
 * Extracts Google Drive file ID from common share/view/download links.
 */
export function extractGoogleDriveFileId(url: string): string | null {
  if (!url) return null;
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i,
    /drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/i,
  ];
  for (const re of patterns) {
    const m = url.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

/**
 * Returns an embeddable preview URL for Google Drive links so they open inline
 * even when direct CORS fetch is blocked.
 */
export function getGoogleDrivePreviewUrl(url: string): string | null {
  const id = extractGoogleDriveFileId(url);
  return id ? `https://drive.google.com/file/d/${id}/preview` : null;
}

/**
 * Converts known sharing links (e.g. Dropbox) into direct-fetchable URLs where possible.
 */
export function normalizePdfFetchUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/dropbox\.com/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      parsed.searchParams.set('dl', '1');
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }
  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/uc?export=download&id=${driveId}`;
  }
  return trimmed;
}

export interface ComputedPageSize {
  cssWidth: number;
  cssHeight: number;
  pixelWidth: number;
  pixelHeight: number;
  effectiveScale: number;
  viewport: pdfjsLib.PageViewport;
  transform?: [number, number, number, number, number, number];
}

/**
 * Computes exact, distortion-free CSS and backing-buffer pixel dimensions
 * for a PDF page while respecting mobile WebView / GPU canvas limits.
 */
export function computePageLayout(
  page: pdfjsLib.PDFPageProxy,
  opts: {
    containerWidth: number;
    containerHeight: number;
    zoom: number;
    fitMode: PdfFitMode;
    rotation: number;
    maxFitWidth?: number;
    maxDpr?: number;
  }
): ComputedPageSize {
  const pageRotation = ((page.rotate || 0) + opts.rotation) % 360;
  const baseViewport = page.getViewport({ scale: 1, rotation: pageRotation });

  const safeW = Math.max(220, opts.containerWidth);
  const safeH = Math.max(220, opts.containerHeight);
  const targetW = opts.maxFitWidth ? Math.min(safeW, opts.maxFitWidth) : safeW;

  let fitScale = targetW / baseViewport.width;
  if (opts.fitMode === 'page') {
    const scaleH = safeH / baseViewport.height;
    fitScale = Math.min(fitScale, scaleH);
  }

  const effectiveScale = Math.max(0.1, fitScale * opts.zoom);
  const viewport = page.getViewport({ scale: effectiveScale, rotation: pageRotation });

  // Derive exact aspect ratio from baseViewport so rounded CSS width/height stay locked
  const aspect = baseViewport.height / baseViewport.width;
  const cssWidth = Math.max(1, Math.round(viewport.width));
  const cssHeight = Math.max(1, Math.round(cssWidth * aspect));

  const rawDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const capDpr = opts.maxDpr ?? 2.25;
  let outputScale = Math.min(rawDpr, capDpr);

  const edgeCap = Math.min(MAX_CANVAS_EDGE / cssWidth, MAX_CANVAS_EDGE / cssHeight);
  const pixelCap = Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, cssWidth * cssHeight));
  outputScale = Math.max(0.5, Math.min(outputScale, edgeCap, pixelCap));

  const pixelWidth = Math.max(1, Math.round(cssWidth * outputScale));
  const pixelHeight = Math.max(1, Math.round(cssHeight * outputScale));

  const scaleX = pixelWidth / viewport.width;
  const scaleY = pixelHeight / viewport.height;
  const transform: [number, number, number, number, number, number] | undefined =
    Math.abs(scaleX - 1) > 0.001 || Math.abs(scaleY - 1) > 0.001
      ? [scaleX, 0, 0, scaleY, 0, 0]
      : undefined;

  return {
    cssWidth,
    cssHeight,
    pixelWidth,
    pixelHeight,
    effectiveScale,
    viewport,
    transform,
  };
}

/**
 * Renders a PDF page onto an offscreen canvas first, then atomically copies it
 * to the target display canvas to eliminate white flashes and image distortion.
 */
export async function renderPageDoubleBuffered(
  page: pdfjsLib.PDFPageProxy,
  targetCanvas: HTMLCanvasElement,
  layout: ComputedPageSize,
  onTask?: (task: pdfjsLib.RenderTask | null) => void
): Promise<boolean> {
  const offscreen = document.createElement('canvas');
  offscreen.width = layout.pixelWidth;
  offscreen.height = layout.pixelHeight;

  const offCtx = offscreen.getContext('2d', { alpha: false });
  if (!offCtx) return false;
  offCtx.fillStyle = '#FFFFFF';
  offCtx.fillRect(0, 0, offscreen.width, offscreen.height);

  // pdfjs-dist v6 recommends passing `canvas` explicitly (without conflicting canvasContext)
  const task = page.render({
    canvas: offscreen,
    viewport: layout.viewport,
    transform: layout.transform,
  });
  onTask?.(task);

  try {
    await task.promise;
  } catch (err) {
    const name = (err as { name?: string })?.name;
    if (name === 'RenderingCancelledException') {
      return false;
    }
    throw err;
  } finally {
    onTask?.(null);
  }

  // Atomic swap to visible canvas — zero flash, guaranteed crisp aspect ratio
  targetCanvas.width = layout.pixelWidth;
  targetCanvas.height = layout.pixelHeight;
  targetCanvas.style.width = `${layout.cssWidth}px`;
  targetCanvas.style.height = `${layout.cssHeight}px`;

  const dstCtx = targetCanvas.getContext('2d', { alpha: false });
  if (!dstCtx) return false;
  dstCtx.setTransform(1, 0, 0, 1, 0, 0);
  dstCtx.drawImage(offscreen, 0, 0);

  // Prompt GC of temporary backing buffer on mobile WebViews
  offscreen.width = 0;
  offscreen.height = 0;
  return true;
}

export function getPdfFilterStyle(theme: PdfTheme): string | undefined {
  if (theme === 'sepia') {
    return 'sepia(0.32) contrast(0.96) brightness(0.97)';
  }
  if (theme === 'night') {
    return 'invert(0.9) hue-rotate(180deg) brightness(0.96) contrast(0.95)';
  }
  return undefined;
}
