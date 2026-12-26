import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { Clock, Flame, Rocket, Sparkles, Target } from 'lucide-react';
import { getTodayStr } from '../../data/jeeDefaults';
import type { WorkspaceSnapshot } from '../../types/jee';

interface ExamCountdownCardProps {
  snapshot: WorkspaceSnapshot;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

const TARGET_CELEBRATED_KEY = 'studysync_daily_target_celebrated';

export const ExamCountdownCard: React.FC<ExamCountdownCardProps> = ({ snapshot, toast }) => {
  const [now, setNow] = useState(() => Date.now());
  const today = getTodayStr();
  const targetYear = snapshot.userSettings?.targetExamYear || 2028;
  const dailyTargetHours = snapshot.userSettings?.dailyStudyTargetHours || 6;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const examDate = useMemo(() => new Date(targetYear, 0, 24, 9, 0, 0).getTime(), [targetYear]);
  const diffMs = Math.max(0, examDate - now);
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diffMs / (1000 * 60)) % 60);

  const todayMinutes = useMemo(() => {
    const sessionMins = snapshot.studySessions
      .filter((s) => s.date === today)
      .reduce((acc, s) => acc + (s.durationMinutes || 0), 0);
    const lectureMins = snapshot.lectures
      .filter((l) => l.status === 'COMPLETED' && l.actualStudyDate === today)
      .reduce((acc, l) => acc + (l.durationMinutes || 0), 0);
    return sessionMins + lectureMins;
  }, [snapshot.studySessions, snapshot.lectures, today]);

  const todayHours = Math.round((todayMinutes / 60) * 10) / 10;
  const targetPct = Math.min(100, Math.round((todayHours / Math.max(1, dailyTargetHours)) * 100));
  const targetHit = todayHours >= dailyTargetHours;

  const celebrateTarget = () => {
    try {
      const doneKey = `${TARGET_CELEBRATED_KEY}_${today}`;
      if (!localStorage.getItem(doneKey)) {
        localStorage.setItem(doneKey, '1');
      }
      void confetti({
        particleCount: 65,
        spread: 72,
        origin: { y: 0.65 },
        colors: ['#2563EB', '#0D9488', '#F59E0B', '#7C3AED', '#E11D48'],
      });
    } catch {
      // ignore
    }
    toast(targetHit ? `Daily goal smashed (${todayHours}h)!` : `Keep going! ${Math.max(0, dailyTargetHours - todayHours).toFixed(1)}h left today.`, targetHit ? 'success' : 'info');
  };

  const r = 24;
  const circ = 2 * Math.PI * r;
  const offset = circ - (targetPct / 100) * circ;

  return (
    <section
      className="ss-card relative overflow-hidden p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
      style={{
        background:
          'linear-gradient(135deg, color-mix(in srgb, #2563EB 9%, var(--surface-card)) 0%, var(--surface-card) 48%, color-mix(in srgb, #F59E0B 9%, var(--surface-card)) 100%)',
        borderColor: 'rgba(37, 99, 235, 0.24)',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-[2px] rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#F59E0B] opacity-75"
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 240 80"
        className="pointer-events-none select-none absolute right-0 top-0 h-full w-auto opacity-[0.17]"
      >
        <path d="M10,66 Q80,14 150,48 T236,24" fill="none" stroke="#2563EB" strokeWidth="1.5" strokeDasharray="4 4" />
        <circle cx="195" cy="36" r="22" fill="none" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 4" />
        <path
          fill="#7C3AED"
          className="ss-twinkle"
          d="M148 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"
        />
        <path
          fill="#F59E0B"
          className="ss-spark-drift"
          d="M112 46l1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.5z"
        />
        <circle cx="92" cy="22" r="2.5" fill="#0D9488" />
        <circle cx="176" cy="64" r="2.5" fill="#E11D48" />
      </svg>

      {/* Countdown side */}
      <div className="relative z-10 md:col-span-7 flex items-center gap-3 min-w-0">
        <div
          className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md ring-4 ring-blue-500/12"
          style={{ background: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 50%, #7C3AED 100%)' }}
        >
          <Rocket size={18} />
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-text)] inline-flex items-center gap-1">
              <Sparkles size={10} className="ss-pulse-soft text-amber-500" /> JEE {targetYear} Main Countdown
            </span>
          </div>
          <div className="flex items-baseline gap-2.5 flex-wrap font-math">
            <span className="inline-flex items-baseline gap-0.5 px-2 py-0.5 rounded-lg bg-blue-500/[0.07] dark:bg-blue-400/[0.10]">
              <strong className="font-display text-[20px] sm:text-[22px] font-extrabold text-[var(--text-primary)] leading-none">
                {days}
              </strong>
              <span className="text-[10px] font-bold text-[var(--text-muted)]">days</span>
            </span>
            <span className="inline-flex items-baseline gap-0.5 px-2 py-0.5 rounded-lg bg-indigo-500/[0.07] dark:bg-indigo-400/[0.10]">
              <strong className="font-display text-[17px] sm:text-[19px] font-bold text-[#2563EB] dark:text-[#60A5FA] leading-none">
                {String(hours).padStart(2, '0')}
              </strong>
              <span className="text-[10px] font-bold text-[var(--text-muted)]">hrs</span>
            </span>
            <span className="inline-flex items-baseline gap-0.5 px-2 py-0.5 rounded-lg bg-violet-500/[0.07] dark:bg-violet-400/[0.10]">
              <strong className="font-display text-[17px] sm:text-[19px] font-bold text-[#7C3AED] dark:text-[#A78BFA] leading-none">
                {String(mins).padStart(2, '0')}
              </strong>
              <span className="text-[10px] font-bold text-[var(--text-muted)]">min</span>
            </span>
          </div>
        </div>
      </div>

      {/* Daily Target Pacing Ring */}
      <button
        type="button"
        onClick={celebrateTarget}
        className="relative z-10 md:col-span-5 flex items-center justify-between gap-3 rounded-2xl p-2.5 px-3 bg-[var(--surface-card)]/88 border border-[var(--border-hairline)] hover:border-[var(--accent-ring)] transition-all active:scale-[0.99] text-left shadow-xs"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
            {targetHit && (
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full blur-md ss-timer-halo"
                style={{ backgroundColor: '#10B981', opacity: 0.25 }}
              />
            )}
            <svg width="56" height="56" viewBox="0 0 56 56" className="relative -rotate-90">
              <defs>
                <linearGradient id="pace-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={targetHit ? '#0D9488' : '#2563EB'} />
                  <stop offset="100%" stopColor={targetHit ? '#10B981' : '#7C3AED'} />
                </linearGradient>
              </defs>
              <circle
                cx="28"
                cy="28"
                r={r}
                fill="none"
                stroke="var(--surface-subtle)"
                strokeWidth="5"
              />
              <circle
                cx="28"
                cy="28"
                r={r}
                fill="none"
                stroke="url(#pace-ring-grad)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={offset}
                className="transition-all duration-500"
              />
            </svg>
            <span className="font-math text-[11px] font-bold text-[var(--text-primary)] absolute">
              {targetPct}%
            </span>
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] inline-flex items-center gap-1">
              <Target size={10} className={targetHit ? 'text-emerald-500' : 'text-blue-500'} />
              Today’s Pace
            </div>
            <div className="font-display text-[15px] font-bold text-[var(--text-primary)] tabular-nums leading-tight">
              {todayHours}h <span className="text-[11.5px] font-medium text-[var(--text-muted)]">/ {dailyTargetHours}h goal</span>
            </div>
            <div className="text-[10px] font-semibold inline-flex items-center gap-1" style={{ color: targetHit ? '#059669' : '#D97706' }}>
              {targetHit ? <Flame size={10} /> : <Clock size={10} />}
              {targetHit ? 'Goal smashed! Tap to celebrate' : `${Math.max(0, dailyTargetHours - todayHours).toFixed(1)}h left today`}
            </div>
          </div>
        </div>
      </button>
    </section>
  );
};
