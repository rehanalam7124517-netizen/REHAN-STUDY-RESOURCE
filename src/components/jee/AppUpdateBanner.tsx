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
    <div className="ss-card mb-4 p-4 space-y-3 border-[#0071E3]/25 bg-[#0071E3]/[0.05] dark:bg-[#0A84FF]/[0.10]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-full bg-[#0071E3]/15 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
            <Sparkles size={15} />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-semibold truncate">
              Update Available · v{update.versionName}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] truncate">
              {sizeLabel ? `${sizeLabel} · ` : ''}
              {update.signedRelease ? 'In-place update ready' : 'Tap Update Now to download latest APK'}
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
          className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-black/[0.06] dark:hover:bg-white/[0.10] shrink-0"
        >
          <X size={14} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            dismissUpdateVersion(update.versionCode);
            setUpdate(null);
          }}
          className="ss-btn-secondary w-full h-9 text-xs"
        >
          Later
        </button>
        <a
          href={update.downloadUrl}
          download="StudySync-Duo.apk"
          rel="noreferrer"
          className="ss-btn-primary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Download size={14} /> Update Now
        </a>
      </div>
    </div>
  );
};
