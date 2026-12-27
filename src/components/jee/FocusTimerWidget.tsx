import React, { useEffect, useState } from 'react';
import { Pause, Play, RefreshCw, RotateCcw, Quote } from 'lucide-react';
import confetti from 'canvas-confetti';

const STUDY_QUOTES = [
  { text: 'Small daily improvements over time lead to extraordinary results.', author: 'Daily Focus' },
  { text: 'Master the concept once, revise it sharply, and trust your preparation.', author: 'JEE Rhythm' },
  { text: 'Consistency beats intensity every single week of the year.', author: 'Study Habit' },
  { text: 'Solve every difficult problem patiently—that is where rank jumps happen.', author: 'Problem Solving' },
  { text: 'One focused hour beats four distracted hours.', author: 'Deep Work' },
  { text: 'Clear your queue today so tomorrow feels effortless.', author: 'Backlog Rule' },
  { text: 'Errors in practice tests are free lessons before exam day.', author: 'Mock Mindset' },
];

const PRESETS = [
  { label: '25m', minutes: 25, color: '#2563EB' },
  { label: '50m', minutes: 50, color: '#7C3AED' },
  { label: '5m', minutes: 5, color: '#0D9488' },
];

export const FocusTimerWidget: React.FC = () => {
  const [presetIdx, setPresetIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(PRESETS[0].minutes * 60);
  const [running, setRunning] = useState(false);
  const [quoteIdx, setQuoteIdx] = useState(() => new Date().getDate() % STUDY_QUOTES.length);

  const preset = PRESETS[presetIdx];
  const totalSeconds = preset.minutes * 60;
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / totalSeconds));

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          try {
            void confetti({
              particleCount: 55,
              spread: 65,
              origin: { y: 0.7 },
              colors: ['#2563EB', '#4F46E5', '#0D9488', '#F59E0B', '#EC4899'],
            });
          } catch {
            // ignore if confetti cannot render
          }
          return totalSeconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, totalSeconds]);

  const selectPreset = (idx: number) => {
    setRunning(false);
    setPresetIdx(idx);
    setSecondsLeft(PRESETS[idx].minutes * 60);
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const size = 94;
  const stroke = 6.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  const quote = STUDY_QUOTES[quoteIdx];

  return (
    <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
      {/* Working Focus Timer */}
      <div
        className="ss-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 lg:col-span-2 relative overflow-hidden"
        style={{
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--accent-primary) 9%, var(--surface-card)) 0%, color-mix(in srgb, var(--hue-violet) 8%, var(--surface-card)) 52%, color-mix(in srgb, var(--hue-teal) 9%, var(--surface-card)) 100%)',
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 180 120"
          className="pointer-events-none select-none absolute right-0 top-0 h-full w-auto opacity-[0.18]"
        >
          <circle cx="150" cy="60" r="48" fill="none" stroke="#2563EB" strokeWidth="1.2" strokeDasharray="5 5" />
          <circle cx="150" cy="60" r="32" fill="none" stroke="#7C3AED" strokeWidth="1.1" />
          <path fill="#0D9488" d="M84 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
          <path fill="#F59E0B" d="M126 18l1.6 3.8 3.8 1.6-3.8 1.6-1.6 3.8-1.6-3.8-3.8-1.6 3.8-1.6z" />
          <circle cx="110" cy="96" r="3" fill="#F59E0B" />
          <circle cx="64" cy="92" r="2.2" fill="#E11D48" />
        </svg>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-0 h-[2px] rounded-full opacity-75"
          style={{
            background: `linear-gradient(90deg, transparent, ${preset.color}, #7C3AED, transparent)`,
          }}
        />
        <div className="relative z-10 flex items-center gap-4 min-w-0">
          <div className="relative shrink-0" style={{ width: size, height: size }}>
            <div
              aria-hidden="true"
              className={`absolute -inset-2 rounded-full blur-lg transition-opacity duration-300 ${
                running ? 'ss-timer-halo opacity-35' : 'opacity-15'
              }`}
              style={{ backgroundColor: preset.color }}
            />
            <svg width={size} height={size} className="relative -rotate-90">
              <defs>
                <linearGradient id={`timer-grad-${presetIdx}`} x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={preset.color} />
                  <stop
                    offset="100%"
                    stopColor={presetIdx === 0 ? '#4F46E5' : presetIdx === 1 ? '#D946EF' : '#0284C7'}
                  />
                </linearGradient>
              </defs>
              {/* Subtle stopwatch dial tick marks */}
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * 30 * Math.PI) / 180;
                const rIn = radius - 7;
                const rOut = radius - 4.5;
                const cx = size / 2;
                const cy = size / 2;
                return (
                  <line
                    key={i}
                    x1={cx + Math.cos(angle) * rIn}
                    y1={cy + Math.sin(angle) * rIn}
                    x2={cx + Math.cos(angle) * rOut}
                    y2={cy + Math.sin(angle) * rOut}
                    stroke="var(--text-muted)"
                    strokeOpacity={i % 3 === 0 ? 0.55 : 0.26}
                    strokeWidth={i % 3 === 0 ? 1.5 : 1}
                    strokeLinecap="round"
                  />
                );
              })}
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
                stroke={`url(#timer-grad-${presetIdx})`}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={offset}
                style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.25s ease' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[17px] font-bold tabular-nums leading-none text-[var(--text-primary)]">
                {mins}:{secs}
              </span>
              <span className="text-[10px] font-medium text-[var(--text-muted)] mt-0.5">
                {presetIdx === 2 ? 'Break' : 'Focus'}
              </span>
            </div>
          </div>

          <div className="min-w-0 space-y-2">
            <div>
              <h3 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                Deep Focus Timer
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] truncate">
                Stay locked in with short, distraction-free sprints.
              </p>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              {PRESETS.map((p, idx) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => selectPreset(idx)}
                  className={`h-7 px-3 rounded-full text-[11.5px] font-semibold transition-all duration-150 active:scale-95 ${
                    presetIdx === idx
                      ? 'text-white shadow-sm'
                      : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)]'
                  }`}
                  style={
                    presetIdx === idx
                      ? {
                          background: `linear-gradient(135deg, ${p.color} 0%, color-mix(in srgb, ${p.color} 72%, #1E1B4B) 100%)`,
                          boxShadow: `0 4px 12px color-mix(in srgb, ${p.color} 38%, transparent)`,
                        }
                      : undefined
                  }
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            aria-label={running ? 'Pause focus timer' : 'Start focus timer'}
            className="ss-btn-primary flex-1 sm:flex-none h-11 sm:h-10 px-5 text-xs inline-flex items-center justify-center gap-1.5"
          >
            {running ? <Pause size={14} /> : <Play size={14} />}
            <span>{running ? 'Pause' : 'Start Focus'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(totalSeconds);
            }}
            aria-label="Reset focus timer"
            className="ss-btn-secondary w-11 sm:w-10 h-11 sm:h-10 flex items-center justify-center shrink-0"
          >
            <RotateCcw size={14} />
          </button>
        </div>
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
        <svg
          aria-hidden="true"
          viewBox="0 0 120 100"
          className="pointer-events-none select-none absolute -right-2 -bottom-2 w-24 h-20 opacity-[0.22]"
        >
          <path
            fill="#D97706"
            className="ss-spark-drift"
            d="M88 18l2.5 6.5 6.5 2.5-6.5 2.5-2.5 6.5-2.5-6.5-6.5-2.5 6.5-2.5z"
          />
          <circle cx="96" cy="72" r="24" fill="none" stroke="#E11D48" strokeWidth="1.2" strokeDasharray="4 4" />
          <circle cx="48" cy="84" r="3" fill="#D97706" />
        </svg>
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
