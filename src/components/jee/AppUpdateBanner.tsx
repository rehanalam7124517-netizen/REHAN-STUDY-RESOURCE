import React, { useEffect, useState } from 'react';
import { Download, Sparkles, X } from 'lucide-react';
import {
  checkForAppUpdate,
  dismissUpdateVersion,
  formatFileSizeMb,
  isNativeCapacitorApp,
  isUpdateDismissed,
  type RemoteApkRelease,
} from '../../services/appUpdater';

export const AppUpdateBanner: React.FC = () => {
  const [update, setUpdate] = useState<RemoteApkRelease | null>(null);

  useEffect(() => {
    if (!isNativeCapacitorApp()) return;
    let cancelled = false;

    const runCheck = async () => {
      const result = await checkForAppUpdate();
      if (cancelled) return;
      if (result.hasUpdate && result.latest && !isUpdateDismissed(result.latest.versionCode)) {
        setUpdate(result.latest);
      }
    };

    void runCheck();
    const onOnline = () => void runCheck();
    window.addEventListener('online', onOnline);
    return () => {
      cancelled = true;
      window.removeEventListener('online', onOnline);
    };
  }, []);

  if (!update) return null;

  const sizeLabel = formatFileSizeMb(update.sizeBytes);

  return (
    <div className="ss-card mb-5 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[var(--accent-primary)]/25 bg-[var(--accent-soft)]">
      <div className="flex items-center gap-3 min-w-0">
        <span className="w-9 h-9 rounded-xl bg-[var(--accent-primary)]/15 text-[var(--accent-text)] flex items-center justify-center shrink-0">
          <Sparkles size={16} />
        </span>
        <div className="min-w-0">
          <div className="font-display text-sm font-semibold truncate">
            Update Available · v{update.versionName}
          </div>
          <div className="text-xs text-[var(--text-muted)] truncate">
            {sizeLabel ? `${sizeLabel} · ` : ''}
            {update.signedRelease ? 'In-place update ready' : 'Download latest APK'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            dismissUpdateVersion(update.versionCode);
            setUpdate(null);
          }}
          className="ss-btn-secondary px-3.5 h-9 text-xs"
        >
          Later
        </button>
        <a
          href={update.downloadUrl}
          download="StudySync-Duo.apk"
          rel="noreferrer"
          className="ss-btn-primary px-4 h-9 text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Download size={14} /> Update Now
        </a>
        <button
          type="button"
          onClick={() => {
            dismissUpdateVersion(update.versionCode);
            setUpdate(null);
          }}
          aria-label="Dismiss update"
          className="ss-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
};
