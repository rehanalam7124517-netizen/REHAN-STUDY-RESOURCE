import React from 'react';
import { Maximize2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PHASE_META, usePomodoro } from '../../context/PomodoroContext';

interface FloatingPomodoroBarProps {
  liftForDock?: boolean;
  hidden?: boolean;
}

export const FloatingPomodoroBar: React.FC<FloatingPomodoroBarProps> = ({
  liftForDock = false,
  hidden = false,
}) => {
  const { activeSection, navigate } = useApp();
  const {
    phase,
    secondsLeft,
    progress,
    running,
    hasElapsed,
    prefs,
    muted,
    setMuted,
    toggleRun,
    resetTimer,
  } = usePomodoro();

  // Only show when away from Dashboard AND a session is active (running or paused mid-block)
  if (hidden || activeSection === 'dashboard' || (!running && !hasElapsed)) {
    return null;
  }

  const meta = PHASE_META[phase];
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div
      className={`fixed left-3 lg:left-[240px] z-[55] transition-all ${
        liftForDock ? 'bottom-[74px] lg:bottom-5' : 'bottom-4 lg:bottom-5'
      }`}
    >
      <div
        className="relative overflow-hidden rounded-full bg-[var(--surface-card)]/95 backdrop-blur-md border border-[var(--border-strong)] shadow-xl pl-3 pr-1.5 h-11 flex items-center gap-2"
        role="region"
        aria-label="Active Pomodoro timer"
      >
        {/* Bottom progress accent */}
        <div
          aria-hidden="true"
          className="absolute left-0 bottom-0 h-[2.5px] transition-all duration-300"
          style={{
            width: `${Math.round(progress * 100)}%`,
            background: `linear-gradient(90deg, ${meta.color}, ${meta.endColor})`,
          }}
        />

        <span
          className={`w-2 h-2 rounded-full shrink-0 ${running ? 'animate-pulse' : ''}`}
          style={{ backgroundColor: meta.color }}
        />

        <button
          type="button"
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-1.5 text-left pr-1"
          title="Open Pomodoro timer on Dashboard"
        >
          <span className="font-mono text-[13.5px] font-bold tabular-nums text-[var(--text-primary)] leading-none">
            {mins}:{secs}
          </span>
          <span className="hidden sm:inline text-[10.5px] font-semibold text-[var(--text-muted)] leading-none">
            {meta.short}
          </span>
        </button>

        {prefs.soundId !== 'off' && phase === 'FOCUS' && (
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute ambient sound' : 'Mute ambient sound'}
            className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition"
          >
            {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          </button>
        )}

        <button
          type="button"
          onClick={toggleRun}
          aria-label={running ? 'Pause timer' : 'Resume timer'}
          className="w-8 h-8 rounded-full text-white flex items-center justify-center shadow-sm active:scale-95 transition"
          style={{ backgroundColor: meta.color }}
        >
          {running ? <Pause size={13.5} /> : <Play size={13.5} className="translate-x-[0.5px]" />}
        </button>

        <button
          type="button"
          onClick={resetTimer}
          aria-label="Reset timer"
          title="Reset timer"
          className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition"
        >
          <RotateCcw size={12.5} />
        </button>

        <button
          type="button"
          onClick={() => navigate('dashboard')}
          aria-label="Expand timer"
          title="Open timer"
          className="hidden sm:flex w-7 h-7 rounded-full items-center justify-center text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition"
        >
          <Maximize2 size={12} />
        </button>
      </div>
    </div>
  );
};
