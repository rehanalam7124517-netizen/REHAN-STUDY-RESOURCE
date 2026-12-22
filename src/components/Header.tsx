import React from 'react';
import { Timer, WifiOff, Download } from 'lucide-react';

interface HeaderProps {
  onOpenTimer: () => void;
  isOnline: boolean;
  isTimerRunning?: boolean;
  isInstallable?: boolean;
  isInstalled?: boolean;
  onInstallApp?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenTimer,
  isOnline,
  isTimerRunning,
  isInstallable,
  isInstalled,
  onInstallApp,
}) => {
  const todayFormatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date());

  return (
    <header className="sticky top-0 z-30 apple-glass border-b border-black/[0.08] safe-top">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/icon.svg"
            alt="StudySync"
            className="w-8 h-8 rounded-[9px] shadow-xs shrink-0"
          />
          <div className="min-w-0">
            <h1 className="text-[17px] font-bold text-[#1C1C1E] tracking-[-0.025em] leading-none truncate">
              StudySync Duo
            </h1>
            <p className="text-[11px] font-medium text-[#8E8E93] mt-0.5 truncate">
              {todayFormatted} · Daily Tracker
            </p>
          </div>
        </div>

        {/* Zone 2: Primary Action */}
        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FF9500] px-2"
              title="Offline Mode"
            >
              <WifiOff className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Offline</span>
            </span>
          )}

          {isInstallable && !isInstalled && onInstallApp && (
            <button
              onClick={onInstallApp}
              className="inline-flex items-center gap-1.5 px-3 min-h-[36px] rounded-full bg-white text-[#007AFF] border border-black/[0.08] text-[13px] font-semibold shadow-2xs hover:bg-[#F9F9FB] active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
              aria-label="Install App"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}

          <button
            onClick={onOpenTimer}
            className={`inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full text-[13px] font-semibold transition-all active:scale-[0.97] whitespace-nowrap shrink-0 shadow-xs ${
              isTimerRunning
                ? 'bg-[#34C759] text-white hover:bg-[#2DB84E]'
                : 'bg-[#007AFF] text-white hover:bg-[#0066D6]'
            }`}
            aria-label="Open Focus Timer"
          >
            <Timer className={`w-3.5 h-3.5 ${isTimerRunning ? 'animate-spin' : ''}`} />
            <span>{isTimerRunning ? 'Timer Active' : 'Focus Timer'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
