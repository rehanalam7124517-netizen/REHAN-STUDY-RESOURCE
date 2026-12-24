import React, { useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          compact
            ? 'ss-btn-primary inline-flex items-center gap-1.5 px-3 h-8 text-xs'
            : 'ss-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 h-11 text-sm'
        }
      >
        <Download size={16} />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS || !compact) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            compact
              ? 'ss-btn-secondary inline-flex items-center gap-1.5 px-3 h-8 text-xs'
              : 'ss-btn-secondary w-full inline-flex items-center justify-center gap-2 px-4 h-11 text-sm'
          }
        >
          <Smartphone size={16} />
          <span>{isIOS ? 'Add to iPhone' : 'Install App Guide'}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-[70] bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="ss-card max-w-sm w-full p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3">
                  <img
                    src="./apple-touch-icon.png"
                    alt="StudySync Duo"
                    className="w-11 h-11 rounded-xl border border-[var(--border-hairline)]"
                  />
                  <div>
                    <h3 className="font-display text-base font-bold tracking-tight">Install StudySync Duo</h3>
                    <p className="text-xs text-[var(--text-muted)]">Full-screen app experience</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close"
                  className="ss-icon-btn w-8 h-8 flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>

              {isIOS ? (
                <ol className="text-xs text-[var(--text-secondary)] space-y-3 leading-relaxed bg-[var(--surface-subtle)] rounded-xl p-4">
                  <li className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-white font-bold text-[11px] flex items-center justify-center shrink-0">1</span>
                    <span>Tap <strong className="inline-flex items-center gap-1"><Share size={12} /> Share</strong> in Safari.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-white font-bold text-[11px] flex items-center justify-center shrink-0">2</span>
                    <span>Select <strong>Add to Home Screen</strong>.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-white font-bold text-[11px] flex items-center justify-center shrink-0">3</span>
                    <span>Tap <strong>Add</strong> to launch like a native app.</span>
                  </li>
                </ol>
              ) : (
                <ol className="text-xs text-[var(--text-secondary)] space-y-3 leading-relaxed bg-[var(--surface-subtle)] rounded-xl p-4">
                  <li className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-white font-bold text-[11px] flex items-center justify-center shrink-0">1</span>
                    <span>Open this site in <strong>Chrome</strong> on Android or Desktop.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-white font-bold text-[11px] flex items-center justify-center shrink-0">2</span>
                    <span>Tap menu <strong>(⋮)</strong> → <strong>Install app</strong>.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-md bg-[var(--accent-primary)] text-white font-bold text-[11px] flex items-center justify-center shrink-0">3</span>
                    <span>For a standalone APK, visit Settings → Android APK.</span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="ss-btn-primary w-full h-10 text-sm"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflinePill: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-[86px] left-1/2 -translate-x-1/2 lg:bottom-6 lg:left-[268px] lg:translate-x-0 z-40 bg-[var(--surface-card)] px-3.5 py-2 rounded-xl border border-[var(--tone-warning)]/35 shadow-[var(--shadow-elevated)] inline-flex items-center gap-2 text-xs font-semibold text-[var(--tone-warning)] whitespace-nowrap">
      <WifiOff size={14} />
      <span>Offline — Saved locally</span>
    </div>
  );
};
