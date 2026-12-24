import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpCircle, CheckCircle2, Download, Loader2, X } from 'lucide-react';
import {
  checkForAppUpdate,
  dismissUpdateVersion,
  formatFileSizeMb,
  isNativeCapacitorApp,
  isUpdateDismissed,
  type RemoteApkRelease,
} from '../../services/appUpdater';

type BgDownloadState = 'idle' | 'downloading' | 'ready' | 'manual';

export const AppUpdateBanner: React.FC = () => {
  const [update, setUpdate] = useState<RemoteApkRelease | null>(null);
  const [dlState, setDlState] = useState<BgDownloadState>('idle');
  const [dlPct, setDlPct] = useState(0);
  const [readyBlobUrl, setReadyBlobUrl] = useState<string | null>(null);
  const startedVersionRef = useRef<number>(0);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isNativeCapacitorApp()) return;
    let cancelled = false;

    const prefetchInBackground = async (release: RemoteApkRelease) => {
      if (startedVersionRef.current === release.versionCode) return;
      startedVersionRef.current = release.versionCode;
      setDlState('downloading');
      setDlPct(0);

      try {
        const res = await fetch(release.downloadUrl, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const total = Number(res.headers.get('content-length') || release.sizeBytes || 0);
        const reader = res.body?.getReader();

        let blob: Blob;
        if (reader) {
          const chunks: Uint8Array[] = [];
          let received = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (cancelled) return;
            if (value) {
              chunks.push(value);
              received += value.byteLength;
              if (total > 0) {
                setDlPct(Math.min(99, Math.round((received / total) * 100)));
              }
            }
          }
          blob = new Blob(chunks as BlobPart[], {
            type: 'application/vnd.android.package-archive',
          });
        } else {
          blob = await res.blob();
        }

        if (cancelled) return;
        if (blob.size < 100_000) {
          throw new Error('Incomplete package');
        }
        if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
        const url = URL.createObjectURL(blob);
        blobUrlRef.current = url;
        setReadyBlobUrl(url);
        setDlPct(100);
        setDlState('ready');
      } catch {
        // Fallback when GitHub redirects/CORS prevent silent fetch inside WebView
        if (!cancelled) {
          setDlState('manual');
        }
      }
    };

    const runCheck = async () => {
      const result = await checkForAppUpdate();
      if (cancelled) return;
      if (result.hasUpdate && result.latest && !isUpdateDismissed(result.latest.versionCode)) {
        setUpdate(result.latest);
        void prefetchInBackground(result.latest);
      }
    };

    void runCheck();
    const timer = window.setInterval(() => void runCheck(), 15 * 60 * 1000);
    const onOnline = () => void runCheck();
    const onVisible = () => {
      if (document.visibilityState === 'visible') void runCheck();
    };
    window.addEventListener('online', onOnline);
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener('online', onOnline);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  if (!update) return null;

  const sizeLabel = formatFileSizeMb(update.sizeBytes);
  const installHref = readyBlobUrl || update.downloadUrl;

  return (
    <div className="ss-card mb-4 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[var(--accent-primary)]/25">
      <div className="flex items-center justify-between gap-3 min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
            {dlState === 'downloading' ? (
              <Loader2 size={19} className="animate-spin" />
            ) : dlState === 'ready' ? (
              <CheckCircle2 size={19} />
            ) : (
              <ArrowUpCircle size={19} />
            )}
          </span>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold truncate">
              {dlState === 'downloading'
                ? `Updating in background · v${update.versionName}`
                : dlState === 'ready'
                  ? `Update ready · v${update.versionName}`
                  : `Update Available · v${update.versionName}`}
            </div>
            <div className="text-xs text-[var(--text-muted)] truncate">
              {dlState === 'downloading'
                ? `Downloading silently${dlPct > 0 ? ` · ${dlPct}%` : '...'}`
                : dlState === 'ready'
                  ? 'Downloaded in background — tap Install to apply'
                  : `${sizeLabel ? `${sizeLabel} · ` : ''}${update.signedRelease ? 'In-place update ready' : 'Download latest APK'}`}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            dismissUpdateVersion(update.versionCode);
            setUpdate(null);
          }}
          aria-label="Dismiss update"
          className="sm:hidden ss-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
        >
          <X size={16} />
        </button>
      </div>

      {dlState === 'downloading' && (
        <div className="w-full sm:w-32 h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden shrink-0">
          <div
            className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
            style={{ width: `${Math.max(8, dlPct)}%` }}
          />
        </div>
      )}

      <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
        <button
          type="button"
          onClick={() => {
            dismissUpdateVersion(update.versionCode);
            setUpdate(null);
          }}
          className="ss-btn-secondary w-full sm:w-auto px-4 h-10 sm:h-9 text-xs"
        >
          Later
        </button>
        <a
          href={installHref}
          download="StudySync-Duo.apk"
          rel="noreferrer"
          className={`ss-btn-primary w-full sm:w-auto px-4 h-10 sm:h-9 text-xs inline-flex items-center justify-center gap-1.5 ${
            dlState === 'downloading' ? 'pointer-events-none opacity-75' : ''
          }`}
        >
          <Download size={14} />
          {dlState === 'ready' ? 'Install Now' : dlState === 'downloading' ? `${dlPct || 0}%` : 'Update Now'}
        </a>
        <button
          type="button"
          onClick={() => {
            dismissUpdateVersion(update.versionCode);
            setUpdate(null);
          }}
          aria-label="Dismiss update"
          className="hidden sm:flex ss-icon-btn w-8 h-8 items-center justify-center shrink-0"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
};
