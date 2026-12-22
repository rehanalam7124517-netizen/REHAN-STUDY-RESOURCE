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
            ? 'inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-semibold transition active:scale-[0.97]'
            : 'ss-btn-primary w-full inline-flex items-center justify-center gap-2 px-4 h-12 text-sm font-semibold'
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
              ? 'inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--text-primary)] text-xs font-semibold transition active:scale-[0.97]'
              : 'ss-btn-secondary w-full inline-flex items-center justify-center gap-2 px-4 h-12 text-sm font-semibold'
          }
        >
          <Smartphone size={16} />
          <span>{isIOS ? 'Add to iPhone' : 'Install App Guide'}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-[70] bg-black/40 backdrop-blur-md flex items-center justify-center p-4"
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
                    className="w-11 h-11 rounded-[12px] shadow-sm border border-[var(--border-hairline)]"
                  />
                  <div>
                    <h3 className="text-base font-bold tracking-tight">Install StudySync Duo</h3>
                    <p className="text-xs text-[var(--text-muted)]">Full-screen app experience</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Close"
                  className="p-1.5 rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
                >
                  <X size={16} />
                </button>
              </div>

              {isIOS ? (
                <ol className="text-xs text-[var(--text-secondary)] space-y-2.5 leading-relaxed bg-[var(--surface-subtle)] rounded-2xl p-4">
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#0071E3] text-white font-bold text-[11px] flex items-center justify-center shrink-0">1</span>
                    <span>Tap the <strong className="inline-flex items-center gap-1"><Share size={12} /> Share</strong> button in Safari.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#0071E3] text-white font-bold text-[11px] flex items-center justify-center shrink-0">2</span>
                    <span>Scroll down and tap <strong>Add to Home Screen</strong>.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#0071E3] text-white font-bold text-[11px] flex items-center justify-center shrink-0">3</span>
                    <span>Tap <strong>Add</strong> — launches like a native iOS app.</span>
                  </li>
                </ol>
              ) : (
                <ol className="text-xs text-[var(--text-secondary)] space-y-2.5 leading-relaxed bg-[var(--surface-subtle)] rounded-2xl p-4">
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#0071E3] text-white font-bold text-[11px] flex items-center justify-center shrink-0">1</span>
                    <span>Open this site in <strong>Chrome</strong> on Android or Desktop.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#0071E3] text-white font-bold text-[11px] flex items-center justify-center shrink-0">2</span>
                    <span>Tap the menu <strong>(⋮)</strong> → <strong>Install app</strong> or <strong>Add to Home screen</strong>.</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#0071E3] text-white font-bold text-[11px] flex items-center justify-center shrink-0">3</span>
                    <span>For a standalone signed <strong>.apk</strong>, see Settings → Android App &amp; APK.</span>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="ss-btn-primary w-full h-11 text-sm"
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
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 ss-glass px-3.5 py-1.5 rounded-full border border-amber-500/30 shadow-lg inline-flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400">
      <WifiOff size={13} />
      <span>Offline Mode — Saved locally</span>
    </div>
  );
};
