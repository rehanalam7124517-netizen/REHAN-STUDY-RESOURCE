import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CloudRain,
  Coffee,
  Headphones,
  Pause,
  Play,
  Quote,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PHASE_META,
  usePomodoro,
  type PomodoroPhase,
} from '../../context/PomodoroContext';
import { ProSelect } from './ProSelect';
import { getTodayStr } from '../../data/jeeDefaults';
import {
  AMBIENT_SOUND_OPTIONS,
  type AmbientSoundId,
} from '../../services/ambientAudio';
import type { StudySessionType } from '../../types/jee';

const QUICK_PROFILES = [
  { id: 'classic', label: '25/5', focus: 25, short: 5, long: 15 },
  { id: 'deep', label: '50/10', focus: 50, short: 10, long: 20 },
  { id: 'exam', label: '45/15', focus: 45, short: 15, long: 30 },
];

const STUDY_QUOTES = [
  { text: 'Small daily improvements over time lead to extraordinary results.', author: 'Daily Focus' },
  { text: 'Master the concept once, revise it sharply, and trust your preparation.', author: 'JEE Rhythm' },
  { text: 'Consistency beats intensity every single week of the year.', author: 'Study Habit' },
  { text: 'Solve every difficult problem patiently—that is where rank jumps happen.', author: 'Problem Solving' },
  { text: 'One focused hour beats four distracted hours.', author: 'Deep Work' },
  { text: 'Clear your queue today so tomorrow feels effortless.', author: 'Backlog Rule' },
  { text: 'Errors in practice tests are free lessons before exam day.', author: 'Mock Mindset' },
];

function renderSoundIcon(id: AmbientSoundId, size = 13) {
  switch (id) {
    case 'rain':
      return <CloudRain size={size} />;
    case 'brown':
      return <Waves size={size} />;
    case 'forest':
      return <Wind size={size} />;
    case 'cafe':
      return <Coffee size={size} />;
    default:
      return <VolumeX size={size} />;
  }
}

export const FocusTimerWidget: React.FC = () => {
  const { snapshot } = useApp();
  const {
    prefs,
    setPrefs,
    phase,
    secondsLeft,
    progress,
    running,
    elapsedFocusSeconds,
    completedInRound,
    muted,
    setMuted,
    logging,
    subjectId,
    setSubjectId,
    sessionType,
    setSessionType,
    toggleRun,
    resetTimer,
    switchPhase,
    applyProfile,
    manualLog,
    updateInterval,
    selectSound,
  } = usePomodoro();

  const today = getTodayStr();
  const [showSettings, setShowSettings] = useState(false);
  const [showAudio, setShowAudio] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate() % STUDY_QUOTES.length);

  const meta = PHASE_META[phase];

  const todayStats = useMemo(() => {
    const todaySessions = snapshot.studySessions.filter((s) => s.date === today);
    const totalMins = todaySessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
    return { count: todaySessions.length, totalMins };
  }, [snapshot.studySessions, today]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const size = 104;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  const canManualLog = phase === 'FOCUS' && elapsedFocusSeconds >= 60 && !logging;
  const quote = STUDY_QUOTES[quoteIdx];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
      {/* Interactive Pomodoro Study Timer Card */}
      <div
        className="ss-card p-4 sm:p-5 lg:col-span-2 relative overflow-hidden space-y-3.5"
        style={{
          background: `linear-gradient(135deg, color-mix(in srgb, ${meta.color} 9%, var(--surface-card)) 0%, color-mix(in srgb, var(--hue-violet) 6%, var(--surface-card)) 56%, color-mix(in srgb, var(--hue-teal) 7%, var(--surface-card)) 100%)`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-0 h-[2px] rounded-full opacity-80"
          style={{
            background: `linear-gradient(90deg, transparent, ${meta.color}, ${meta.endColor}, transparent)`,
          }}
        />

        {/* Top Row: Phase Switcher + Quick Settings/Audio Icons */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-full bg-[var(--surface-card)]/90 border border-[var(--border-hairline)] p-0.5">
            {(['FOCUS', 'SHORT_BREAK', 'LONG_BREAK'] as PomodoroPhase[]).map((p) => {
              const active = phase === p;
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => switchPhase(p)}
                  className={`h-7 px-2.5 sm:px-3 rounded-full text-[11px] font-semibold transition whitespace-nowrap ${
                    active
                      ? 'text-white shadow-xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                  style={active ? { backgroundColor: PHASE_META[p].color } : undefined}
                >
                  {PHASE_META[p].short}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowAudio((v) => !v);
                setShowSettings(false);
              }}
              aria-label="Ambient sounds"
              title="Ambient sounds"
              className={`h-8 px-2.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1.5 transition ${
                showAudio || prefs.soundId !== 'off'
                  ? 'border-violet-500/40 bg-violet-500/12 text-violet-700 dark:text-violet-300'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Headphones size={13} />
              <span className="hidden sm:inline">
                {prefs.soundId === 'off'
                  ? 'Sounds'
                  : AMBIENT_SOUND_OPTIONS.find((o) => o.id === prefs.soundId)?.label}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSettings((v) => !v);
                setShowAudio(false);
              }}
              aria-label="Customize Pomodoro timer"
              title="Customize intervals"
              className={`w-8 h-8 rounded-full border inline-flex items-center justify-center transition ${
                showSettings
                  ? 'border-blue-500/40 bg-blue-500/12 text-blue-700 dark:text-blue-300'
                  : 'border-[var(--border-hairline)] bg-[var(--surface-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <SlidersHorizontal size={13.5} />
            </button>
          </div>
        </div>

        {/* Main Timer Body */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative shrink-0" style={{ width: size, height: size }}>
              <div
                aria-hidden="true"
                className={`absolute -inset-2 rounded-full blur-lg transition-opacity duration-300 ${
                  running ? 'ss-timer-halo opacity-35' : 'opacity-15'
                }`}
                style={{ backgroundColor: meta.color }}
              />
              <svg width={size} height={size} className="relative -rotate-90">
                <defs>
                  <linearGradient id={`pomo-grad-${phase}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={meta.color} />
                    <stop offset="100%" stopColor={meta.endColor} />
                  </linearGradient>
                </defs>
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke="var(--surface-hover)"
                  strokeWidth={stroke}
                />
                <circle
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={`url(#pomo-grad-${phase})`}
                  strokeWidth={stroke}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={offset}
                  style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.25s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-[20px] font-bold tabular-nums leading-none text-[var(--text-primary)]">
                  {mins}:{secs}
                </span>
                <span className="text-[10px] font-medium text-[var(--text-muted)] mt-1">
                  {meta.short}
                </span>
              </div>
            </div>

            <div className="min-w-0 space-y-2 flex-1">
              <div>
                <h3 className="font-display text-[15px] font-bold text-[var(--text-primary)] flex items-center gap-2">
                  <span>Pomodoro Focus Timer</span>
                </h3>
                <div className="flex flex-wrap items-center gap-2 mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>
                    Today: {todayStats.count} log{todayStats.count === 1 ? '' : 's'} ({todayStats.totalMins}m)
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1" title="Round progress before long break">
                    {Array.from({ length: prefs.cyclesBeforeLong }).map((_, idx) => (
                      <span
                        key={idx}
                        className="w-2 h-2 rounded-full transition-colors"
                        style={{
                          backgroundColor:
                            idx < completedInRound ? meta.color : 'rgba(148,163,184,0.32)',
                        }}
                      />
                    ))}
                  </span>
                </div>
              </div>

              {/* Quick interval profiles */}
              <div className="flex items-center gap-1.5 flex-wrap">
                {QUICK_PROFILES.map((prof) => {
                  const active =
                    prefs.focusMinutes === prof.focus &&
                    prefs.shortBreakMinutes === prof.short;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => applyProfile(prof.focus, prof.short, prof.long)}
                      className={`h-6.5 px-2.5 rounded-full text-[11px] font-semibold tabular-nums transition ${
                        active
                          ? 'bg-[var(--text-primary)] text-[var(--surface-card)]'
                          : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      {prof.label}
                    </button>
                  );
                })}
                {prefs.autoLogFirestore && (
                  <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 size={11.5} /> Auto-log
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={toggleRun}
              aria-label={running ? 'Pause timer' : 'Start timer'}
              className="ss-btn-primary flex-1 sm:flex-none h-10 px-4.5 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              {running ? <Pause size={14} /> : <Play size={14} />}
              <span>{running ? 'Pause' : `Start ${meta.short}`}</span>
            </button>
            {canManualLog && (
              <button
                type="button"
                onClick={() => void manualLog()}
                title="Save elapsed focus time now"
                aria-label="Log elapsed time"
                className="ss-btn-secondary h-10 px-3 text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1"
              >
                <CheckCircle2 size={13.5} className="text-emerald-600 dark:text-emerald-400" />
                <span>Log</span>
              </button>
            )}
            <button
              type="button"
              onClick={resetTimer}
              aria-label="Reset timer"
              className="ss-btn-secondary w-10 h-10 flex items-center justify-center shrink-0"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </div>

        {/* Subject & Session Type Picker */}
        <div className="relative z-10 grid grid-cols-2 gap-2 pt-1 border-t border-[var(--border-hairline)]">
          <ProSelect
            value={subjectId}
            onChange={setSubjectId}
            ariaLabel="Study subject"
            options={snapshot.subjects.map((s) => ({
              value: s.id,
              label: s.shortName,
              color: s.color,
            }))}
          />
          <ProSelect
            value={sessionType}
            onChange={(v) => setSessionType(v as StudySessionType)}
            ariaLabel="Session type"
            options={[
              { value: 'SELF_STUDY', label: 'Self Study' },
              { value: 'PRACTICE', label: 'Practice / DPP' },
              { value: 'LECTURE', label: 'Lecture' },
              { value: 'REVISION', label: 'Revision' },
              { value: 'MOCK_TEST', label: 'Mock Test' },
            ]}
          />
        </div>

        {/* Ambient Sound Drawer */}
        {showAudio && (
          <div className="relative z-10 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <Headphones size={13} className="text-violet-600 dark:text-violet-400" />
                Ambient Soundscape (offline synth)
              </span>
              <button
                type="button"
                onClick={() => setShowAudio(false)}
                aria-label="Close sounds panel"
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X size={13} />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {AMBIENT_SOUND_OPTIONS.map((opt) => {
                const active = prefs.soundId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => selectSound(opt.id)}
                    className={`h-8 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 border transition ${
                      active
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {renderSoundIcon(opt.id)}
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute ambient sound' : 'Mute ambient sound'}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]"
              >
                {muted || prefs.volume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={muted ? 0 : Math.round(prefs.volume * 100)}
                onChange={(e) => {
                  setMuted(false);
                  setPrefs((p) => ({ ...p, volume: Number(e.target.value) / 100 }));
                }}
                aria-label="Ambient sound volume"
                className="flex-1 accent-violet-600 h-1.5"
              />
              <span className="text-[11px] font-semibold tabular-nums text-[var(--text-muted)] w-8 text-right">
                {muted ? 0 : Math.round(prefs.volume * 100)}%
              </span>
            </div>
          </div>
        )}

        {/* Custom Intervals Settings Panel */}
        {showSettings && (
          <div className="relative z-10 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] p-3 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <SlidersHorizontal size={13} className="text-blue-600 dark:text-blue-400" />
                Custom Pomodoro Intervals
              </span>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                aria-label="Close timer settings"
                className="p-1 rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X size={13} />
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <label className="space-y-1 text-[11px] text-[var(--text-muted)]">
                <span>Focus (min)</span>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={prefs.focusMinutes}
                  onChange={(e) => updateInterval('focusMinutes', Number(e.target.value))}
                  className="ss-input w-full h-8 px-2 text-xs tabular-nums"
                />
              </label>
              <label className="space-y-1 text-[11px] text-[var(--text-muted)]">
                <span>Short break</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={prefs.shortBreakMinutes}
                  onChange={(e) => updateInterval('shortBreakMinutes', Number(e.target.value))}
                  className="ss-input w-full h-8 px-2 text-xs tabular-nums"
                />
              </label>
              <label className="space-y-1 text-[11px] text-[var(--text-muted)]">
                <span>Long break</span>
                <input
                  type="number"
                  min={5}
                  max={45}
                  value={prefs.longBreakMinutes}
                  onChange={(e) => updateInterval('longBreakMinutes', Number(e.target.value))}
                  className="ss-input w-full h-8 px-2 text-xs tabular-nums"
                />
              </label>
              <label className="space-y-1 text-[11px] text-[var(--text-muted)]">
                <span>Cycles / round</span>
                <input
                  type="number"
                  min={2}
                  max={6}
                  value={prefs.cyclesBeforeLong}
                  onChange={(e) => updateInterval('cyclesBeforeLong', Number(e.target.value))}
                  className="ss-input w-full h-8 px-2 text-xs tabular-nums"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.autoLogFirestore}
                  onChange={(e) => setPrefs((p) => ({ ...p, autoLogFirestore: e.target.checked }))}
                  className="accent-blue-600 rounded"
                />
                <span>Auto-log focus sessions to Firestore</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prefs.autoStartBreak}
                  onChange={(e) => setPrefs((p) => ({ ...p, autoStartBreak: e.target.checked }))}
                  className="accent-teal-600 rounded"
                />
                <span>Auto-start breaks</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Daily Inspiration Quote Card */}
      <div
        className="ss-card p-4 sm:p-5 flex flex-col justify-between gap-3 relative overflow-hidden"
        style={{
          background:
            'linear-gradient(145deg, color-mix(in srgb, var(--hue-amber) 14%, var(--surface-card)) 0%, color-mix(in srgb, var(--hue-rose) 11%, var(--surface-card)) 100%)',
          borderColor: 'var(--hue-amber-border)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-0 h-[2.5px] rounded-full bg-gradient-to-r from-[#F59E0B] via-[#E11D48] to-[#7C3AED] opacity-80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute -top-2 right-12 font-display text-[68px] leading-none text-[#D97706] opacity-[0.10]"
        >
          &ldquo;
        </span>
        <div className="relative z-10 flex items-start justify-between gap-2">
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 ring-2 ring-[#F59E0B]/20"
            style={{ backgroundColor: 'rgba(217, 119, 6, 0.18)', color: 'var(--hue-amber)' }}
          >
            <Quote size={13} />
          </span>
          <button
            type="button"
            onClick={() => setQuoteIdx((i) => (i + 1) % STUDY_QUOTES.length)}
            aria-label="Next quote"
            className="ss-icon-btn w-7 h-7 flex items-center justify-center shrink-0"
          >
            <RefreshCw size={13} />
          </button>
        </div>
        <p className="relative z-10 text-[13px] font-medium leading-snug text-[var(--text-primary)]">
          &ldquo;{quote.text}&rdquo;
        </p>
        <div className="relative z-10 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--hue-amber)]">
          <span className="w-3 h-[1.5px] rounded-full bg-current opacity-70" />
          <span>{quote.author}</span>
        </div>
      </div>
    </section>
  );
};
