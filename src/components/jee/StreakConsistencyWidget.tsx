import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Crown,
  Flame,
  PartyPopper,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
  Video,
  Zap,
} from 'lucide-react';
import { addDays, formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import { computeStreakOverview } from '../../services/backlogEngine';
import { freshResetStreak, updateUserSettings } from '../../services/jeeStore';
import type { WorkspaceSnapshot } from '../../types/jee';

interface MilestoneDef {
  days: number;
  label: string;
  title: string;
  color: string;
  gradient: string;
  icon: 'spark' | 'flame' | 'zap' | 'award' | 'trophy' | 'crown';
}

const MILESTONES: MilestoneDef[] = [
  {
    days: 1,
    label: '1d',
    title: 'First Spark',
    color: '#0D9488',
    gradient: 'linear-gradient(135deg, #0D9488 0%, #0284C7 100%)',
    icon: 'spark',
  },
  {
    days: 3,
    label: '3d',
    title: 'Ignition',
    color: '#2563EB',
    gradient: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
    icon: 'flame',
  },
  {
    days: 7,
    label: '7d',
    title: 'Week Hero',
    color: '#7C3AED',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #C026D3 100%)',
    icon: 'zap',
  },
  {
    days: 14,
    label: '14d',
    title: 'Momentum',
    color: '#D97706',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)',
    icon: 'award',
  },
  {
    days: 30,
    label: '30d',
    title: 'JEE Legend',
    color: '#E11D48',
    gradient: 'linear-gradient(135deg, #E11D48 0%, #9333EA 100%)',
    icon: 'trophy',
  },
  {
    days: 100,
    label: '100d',
    title: 'AIR Titan',
    color: '#B45309',
    gradient: 'linear-gradient(135deg, #FBBF24 0%, #E11D48 55%, #7C3AED 100%)',
    icon: 'crown',
  },
];

function fireMilestoneConfetti(strong = true) {
  try {
    const colors = ['#2563EB', '#7C3AED', '#0D9488', '#F59E0B', '#EC4899', '#10B981'];
    void confetti({
      particleCount: strong ? 75 : 42,
      spread: strong ? 78 : 56,
      startVelocity: strong ? 34 : 26,
      origin: { y: 0.68 },
      colors,
    });
    if (strong) {
      window.setTimeout(() => {
        void confetti({
          particleCount: 40,
          angle: 60,
          spread: 58,
          origin: { x: 0.08, y: 0.66 },
          colors,
        });
        void confetti({
          particleCount: 40,
          angle: 120,
          spread: 58,
          origin: { x: 0.92, y: 0.66 },
          colors,
        });
      }, 170);
    }
  } catch {
    // ignore canvas-confetti environment failures
  }
}

function renderMilestoneIcon(kind: MilestoneDef['icon'], size = 14) {
  switch (kind) {
    case 'spark':
      return <Sparkles size={size} />;
    case 'flame':
      return <Flame size={size} />;
    case 'zap':
      return <Zap size={size} />;
    case 'award':
      return <Award size={size} />;
    case 'trophy':
      return <Trophy size={size} />;
    case 'crown':
      return <Crown size={size} />;
  }
}

interface StreakConsistencyWidgetProps {
  snapshot: WorkspaceSnapshot;
  toast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const StreakConsistencyWidget: React.FC<StreakConsistencyWidgetProps> = ({
  snapshot,
  toast,
}) => {
  const today = getTodayStr();
  const celebrated = useMemo(
    () => snapshot.userSettings?.celebratedMilestones || [],
    [snapshot.userSettings?.celebratedMilestones]
  );
  const dailyTargetHours = snapshot.userSettings?.dailyStudyTargetHours || 6;

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const overview = useMemo(
    () =>
      computeStreakOverview(
        {
          studySessions: snapshot.studySessions,
          lectures: snapshot.lectures,
          practiceSets: snapshot.practiceSets,
          notes: snapshot.notes,
          dailyTasks: snapshot.dailyTasks,
          dailyTargetHours,
          streakStartDate: snapshot.userSettings?.streakStartDate,
        },
        today
      ),
    [
      snapshot.studySessions,
      snapshot.lectures,
      snapshot.practiceSets,
      snapshot.notes,
      snapshot.dailyTasks,
      dailyTargetHours,
      snapshot.userSettings?.streakStartDate,
      today,
    ]
  );

  const {
    currentStreak,
    longestStreak,
    activeLast84,
    consistency30,
    qualifiedToday,
    todayStats,
    dailyTargetMinutes,
    byDate,
  } = overview;

  // Build 12-week heatmap grid (84 days, oldest column left -> today right)
  const heatmapWeeks = useMemo(() => {
    const days: {
      date: string;
      minutes: number;
      qualified: boolean;
      reasons: string[];
      level: 0 | 1 | 2 | 3 | 4;
      isToday: boolean;
    }[] = [];
    for (let i = 83; i >= 0; i--) {
      const date = addDays(today, -i);
      const rec = byDate.get(date);
      const mins = rec?.effectiveMinutes || 0;
      const qualified = Boolean(rec?.qualified);
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (qualified) {
        if (rec?.targetHoursMet || mins >= 180) level = 4;
        else if (mins >= 90 || (rec?.reasons.length || 0) >= 3) level = 3;
        else if (mins >= 30 || (rec?.reasons.length || 0) >= 2) level = 2;
        else level = 1;
      }
      days.push({
        date,
        minutes: mins,
        qualified,
        reasons: rec?.reasons || [],
        level,
        isToday: date === today,
      });
    }
    const cols: typeof days[] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [byDate, today]);

  // Auto-celebrate newly unlocked milestones (guarded so it only writes once per newly unlocked tier)
  const celebratedRef = useRef<string>('');
  useEffect(() => {
    const newlyUnlocked = MILESTONES.filter(
      (m) => currentStreak >= m.days && !celebrated.includes(m.days)
    );
    if (newlyUnlocked.length === 0) return;
    const latest = newlyUnlocked[newlyUnlocked.length - 1];
    const nextCelebrated = Array.from(
      new Set([...celebrated, ...newlyUnlocked.map((m) => m.days)])
    ).slice(0, 50);
    const sig = nextCelebrated.join(',');
    if (celebratedRef.current === sig) return;
    celebratedRef.current = sig;
    void updateUserSettings({ celebratedMilestones: nextCelebrated });
    fireMilestoneConfetti(true);
    toast(`Milestone unlocked: ${latest.days}d ${latest.title}!`, 'success');
  }, [currentStreak, celebrated, toast]);

  const handleFreshReset = async () => {
    celebratedRef.current = '';
    setConfirmReset(false);
    setSelectedDate(null);
    await freshResetStreak();
    toast('Streak freshly reset to 0d. Complete today’s study goal to start!', 'info');
  };

  const todayHours = Math.round((todayStats.effectiveMinutes / 60) * 10) / 10;
  const hoursPct = Math.min(100, Math.round((todayStats.effectiveMinutes / Math.max(30, dailyTargetMinutes)) * 100));

  const triggers = [
    {
      id: 'hours',
      label: 'Study Target',
      value: `${todayHours}h / ${dailyTargetHours}h`,
      done: todayStats.targetHoursMet,
      pct: hoursPct,
      icon: Clock,
      color: '#2563EB',
      bg: 'var(--hue-blue-bg)',
    },
    {
      id: 'lecture',
      label: 'Lecture Done',
      value: `${todayStats.completedLectures} / 1+`,
      done: todayStats.completedLectures > 0,
      pct: todayStats.completedLectures > 0 ? 100 : 0,
      icon: Video,
      color: '#7C3AED',
      bg: 'var(--hue-violet-bg)',
    },
    {
      id: 'dpp',
      label: 'DPP / Practice',
      value: `${todayStats.completedDpps} / 1+`,
      done: todayStats.completedDpps > 0,
      pct: todayStats.completedDpps > 0 ? 100 : 0,
      icon: ClipboardList,
      color: '#D97706',
      bg: 'var(--hue-amber-bg)',
    },
    {
      id: 'note',
      label: 'Note Saved',
      value: `${todayStats.notesCount} / 1+`,
      done: todayStats.notesCount > 0,
      pct: todayStats.notesCount > 0 ? 100 : 0,
      icon: BookOpen,
      color: '#0D9488',
      bg: 'var(--hue-teal-bg)',
    },
  ];

  const nextMilestone =
    MILESTONES.find((m) => currentStreak < m.days) || MILESTONES[MILESTONES.length - 1];
  const prevMilestoneDays =
    [...MILESTONES].reverse().find((m) => m.days <= currentStreak)?.days || 0;
  const milestoneSpan = Math.max(1, nextMilestone.days - prevMilestoneDays);
  const milestonePct =
    currentStreak >= nextMilestone.days
      ? 100
      : Math.min(100, Math.round(((currentStreak - prevMilestoneDays) / milestoneSpan) * 100));

  const inspectedDay = selectedDate ? byDate.get(selectedDate) : null;

  const getCellStyle = (level: 0 | 1 | 2 | 3 | 4, isToday: boolean) => {
    const base: React.CSSProperties = {};
    if (level === 0) base.backgroundColor = 'var(--surface-subtle)';
    else if (level === 1) base.backgroundColor = 'rgba(13, 148, 136, 0.40)';
    else if (level === 2) base.backgroundColor = 'rgba(37, 99, 235, 0.62)';
    else if (level === 3) base.backgroundColor = '#6D28D9';
    else base.background = 'linear-gradient(135deg, #F59E0B 0%, #E11D48 100%)';
    if (isToday) {
      base.boxShadow = '0 0 0 2px #4F46E5, 0 0 8px rgba(79,70,229,0.35)';
    }
    return base;
  };

  return (
    <section
      className="ss-card relative overflow-hidden p-4 sm:p-5 space-y-4"
      style={{
        background:
          'linear-gradient(135deg, color-mix(in srgb, #F59E0B 8%, var(--surface-card)) 0%, var(--surface-card) 42%, color-mix(in srgb, #7C3AED 9%, var(--surface-card)) 78%, color-mix(in srgb, #0D9488 8%, var(--surface-card)) 100%)',
        borderColor: 'rgba(124, 58, 237, 0.26)',
      }}
    >
      {/* Top luminous gradient hairline strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-5 top-0 h-[2.5px] rounded-full opacity-85"
        style={{
          background: 'linear-gradient(90deg, transparent, #F59E0B, #E11D48, #7C3AED, #0D9488, transparent)',
        }}
      />

      {/* Decorative Academic SVG Aura */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 140"
        preserveAspectRatio="xMaxYMid slice"
        className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.17] dark:opacity-[0.21]"
      >
        <g fill="none" strokeWidth="1.2">
          <circle cx="372" cy="52" r="46" stroke="#7C3AED" strokeDasharray="4 6" />
          <circle cx="372" cy="52" r="28" stroke="#F59E0B" />
          <ellipse cx="372" cy="52" rx="64" ry="18" stroke="#0D9488" transform="rotate(-16 372 52)" />
          <path d="M18,120 Q88,68 158,108 T298,84 T420,104" stroke="#2563EB" strokeDasharray="3 5" />
          <path
            fill="#F59E0B"
            stroke="none"
            className="ss-twinkle"
            d="M322 22l2.2 5.4 5.4 2.2-5.4 2.2-2.2 5.4-2.2-5.4-5.4-2.2 5.4-2.2z"
          />
          <path
            fill="#E11D48"
            stroke="none"
            className="ss-spark-drift"
            d="M240 18l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z"
          />
          <path
            fill="#0D9488"
            stroke="none"
            className="ss-twinkle"
            d="M72 32l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z"
          />
          <circle cx="402" cy="96" r="3" fill="#0D9488" stroke="none" />
          <circle cx="112" cy="24" r="2.5" fill="#7C3AED" stroke="none" />
        </g>
      </svg>

      {/* Header + Auto-Earned Status & Fresh Reset */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md ring-4 ring-orange-500/15 ss-pulse-soft"
            style={{
              background: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 50%, #E11D48 100%)',
              boxShadow: '0 8px 20px rgba(234, 88, 12, 0.34)',
            }}
          >
            <Flame size={20} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-[16px] sm:text-[17px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
              Daily Study Streak &amp; Consistency
            </h3>
            <p className="text-[11.5px] text-[var(--text-muted)] leading-snug">
              {qualifiedToday
                ? `Today’s streak earned via ${todayStats.reasons.join(' · ')}!`
                : currentStreak > 0
                  ? `${currentStreak}d active · finish 1 lecture, DPP, note or ${dailyTargetHours}h target today`
                  : `Auto-earned when you finish 1 lecture, DPP, note or ${dailyTargetHours}h target`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
          {qualifiedToday ? (
            <button
              type="button"
              onClick={() => {
                fireMilestoneConfetti(true);
                toast(`Awesome! Today’s streak earned (${todayStats.reasons.join(', ')})`, 'success');
              }}
              className="w-full sm:w-auto h-9 sm:h-8.5 px-3.5 rounded-full text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-600/22 transition active:scale-95 whitespace-nowrap"
            >
              <PartyPopper size={13.5} />
              Earned Today
            </button>
          ) : (
            <span className="w-full sm:w-auto h-9 sm:h-8.5 px-3 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 bg-[var(--surface-card)]/90 text-[var(--text-secondary)] border border-[var(--border-hairline)] whitespace-nowrap">
              <Sparkles size={12.5} className="text-amber-500" />
              Auto-Earned
            </span>
          )}

          {confirmReset ? (
            <div className="w-full sm:w-auto inline-flex items-center justify-center gap-1 rounded-full bg-rose-500/10 border border-rose-500/30 p-0.5 pl-2.5">
              <span className="text-[10.5px] font-bold text-rose-600 dark:text-rose-300">Reset?</span>
              <button
                type="button"
                onClick={() => void handleFreshReset()}
                className="h-7 px-2.5 rounded-full text-[10.5px] font-bold bg-rose-600 text-white hover:bg-rose-700 transition"
              >
                Yes
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-7 px-2 rounded-full text-[10.5px] font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] transition"
              >
                No
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              aria-label="Fresh reset streak"
              title="Start streak fresh from today"
              className="w-full sm:w-auto h-9 sm:h-8.5 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1 bg-[var(--surface-card)]/80 text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-300 border border-[var(--border-hairline)] hover:border-rose-400/40 transition whitespace-nowrap"
            >
              <RotateCcw size={12} />
              Fresh Reset
            </button>
          )}
        </div>
      </div>

      {/* 4 Crisp KPI Stat Chips */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {[
          {
            label: 'Current Streak',
            value: `${currentStreak}d`,
            icon: Flame,
            color: '#EA580C',
            bg: 'var(--hue-amber-bg)',
          },
          {
            label: 'Best Streak',
            value: `${longestStreak}d`,
            icon: Trophy,
            color: '#7C3AED',
            bg: 'var(--hue-violet-bg)',
          },
          {
            label: 'Active (12w)',
            value: `${activeLast84}/84`,
            icon: CalendarCheck,
            color: '#2563EB',
            bg: 'var(--hue-blue-bg)',
          },
          {
            label: '30d Consistency',
            value: `${consistency30}%`,
            icon: Target,
            color: '#059669',
            bg: 'var(--hue-teal-bg)',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="relative overflow-hidden rounded-2xl p-2.5 sm:p-3 border flex items-center gap-2.5"
              style={{
                background: `linear-gradient(145deg, ${kpi.bg} 0%, var(--surface-card) 88%)`,
                borderColor: `color-mix(in srgb, ${kpi.color} 24%, transparent)`,
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-3 -top-3 w-10 h-10 rounded-full opacity-15"
                style={{ backgroundColor: kpi.color }}
              />
              <span
                className="relative z-10 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
                style={{ backgroundColor: kpi.color }}
              >
                <Icon size={15} />
              </span>
              <div className="relative z-10 min-w-0">
                <div className="font-display text-[15px] sm:text-[17px] font-bold leading-none tabular-nums text-[var(--text-primary)]">
                  {kpi.value}
                </div>
                <div className="text-[10px] font-semibold text-[var(--text-muted)] mt-1 truncate">
                  {kpi.label}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Today's Automatic Streak Triggers Strip (Complete ANY one to earn today's streak) */}
      <div className="relative z-10 rounded-2xl p-3 bg-[var(--surface-card)]/78 border border-[var(--border-hairline)] space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-[11px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
            <Zap size={12.5} className="text-amber-500" />
            Complete any 1 goal today to earn your streak
          </span>
          <span className="text-[10.5px] font-semibold tabular-nums text-[var(--text-muted)]">
            {triggers.filter((t) => t.done).length}/4 goals hit
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {triggers.map((t) => {
            const Icon = t.icon;
            return (
              <div
                key={t.id}
                className="rounded-xl p-2.5 border space-y-1.5 transition-all"
                style={{
                  background: t.done
                    ? `linear-gradient(145deg, ${t.bg} 0%, var(--surface-card) 86%)`
                    : 'var(--surface-subtle)',
                  borderColor: t.done
                    ? `color-mix(in srgb, ${t.color} 42%, transparent)`
                    : 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="inline-flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: t.done ? t.color : `color-mix(in srgb, ${t.color} 15%, transparent)`,
                        color: t.done ? '#FFFFFF' : t.color,
                      }}
                    >
                      <Icon size={12} />
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                      {t.label}
                    </span>
                  </span>
                  {t.done && (
                    <CheckCircle2 size={13.5} className="shrink-0" style={{ color: t.color }} />
                  )}
                </div>
                <div className="flex items-center justify-between text-[10px] tabular-nums font-semibold">
                  <span style={{ color: t.done ? t.color : 'var(--text-muted)' }}>
                    {t.done ? 'Earned!' : t.value}
                  </span>
                  <span className="font-math text-[var(--text-muted)]">{t.pct}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.max(t.pct > 0 ? 8 : 0, t.pct)}%`,
                      backgroundColor: t.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 12-Week Consistency Heatmap + Milestones side-by-side on desktop */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Heatmap */}
        <div className="lg:col-span-7 rounded-2xl p-3 sm:p-3.5 bg-[var(--surface-card)]/78 border border-[var(--border-hairline)] flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11.5px] font-bold text-[var(--text-primary)]">
              12-Week Consistency Heatmap
            </span>
            <div className="flex items-center gap-1 text-[9.5px] font-medium text-[var(--text-muted)]">
              <span>Less</span>
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--surface-subtle)] border border-[var(--border-hairline)]" />
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: 'rgba(13,148,136,0.40)' }} />
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: 'rgba(37,99,235,0.62)' }} />
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: '#6D28D9' }} />
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: 'linear-gradient(135deg,#F59E0B,#E11D48)' }} />
              <span>More</span>
            </div>
          </div>

          <div className="overflow-x-auto pb-0.5">
            <div className="grid grid-cols-12 gap-1.5 min-w-[260px]">
              {heatmapWeeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                  {week.map((day) => (
                    <button
                      key={day.date}
                      type="button"
                      onClick={() => setSelectedDate(day.date)}
                      title={`${formatShortDate(day.date)}: ${
                        day.qualified
                          ? `${day.reasons.join(' · ')} (${day.minutes}m)`
                          : 'No qualifying study yet'
                      }`}
                      aria-label={`${day.date} study intensity ${day.level}`}
                      className="w-full aspect-square rounded-[4px] border border-black/[0.04] dark:border-white/[0.06] transition-transform hover:scale-125 focus:scale-125"
                      style={getCellStyle(day.level, day.isToday)}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[var(--text-muted)]">
            <span className="tabular-nums truncate">
              {selectedDate ? (
                <>
                  <strong className="text-[var(--text-primary)]">{formatShortDate(selectedDate)}</strong>
                  {' · '}
                  {inspectedDay?.qualified
                    ? `${inspectedDay.reasons.join(' · ')}${
                        inspectedDay.effectiveMinutes > 0
                          ? ` (${(inspectedDay.effectiveMinutes / 60).toFixed(1)}h)`
                          : ''
                      }`
                    : 'Not earned yet'}
                </>
              ) : (
                'Tap any square to inspect lecture, DPP, note & study hours'
              )}
            </span>
            <span className="font-math text-[10px] shrink-0">84 days</span>
          </div>
        </div>

        {/* Interactive Milestone Badges + Progress Bar */}
        <div className="lg:col-span-5 rounded-2xl p-3 sm:p-3.5 bg-[var(--surface-card)]/78 border border-[var(--border-hairline)] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-bold text-[var(--text-primary)] inline-flex items-center gap-1.5">
              <Award size={13} className="text-violet-500" />
              Milestone Badges
            </span>
            <span className="text-[10.5px] font-semibold text-[var(--accent-text)] tabular-nums">
              {MILESTONES.filter((m) => currentStreak >= m.days).length}/{MILESTONES.length} unlocked
            </span>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2">
            {MILESTONES.map((m) => {
              const unlocked = currentStreak >= m.days;
              return (
                <button
                  key={m.days}
                  type="button"
                  onClick={() => {
                    if (unlocked) {
                      fireMilestoneConfetti(true);
                      toast(`${m.label} ${m.title} celebrated!`, 'success');
                    } else {
                      toast(`${m.days - currentStreak} more days to unlock ${m.title}!`, 'info');
                    }
                  }}
                  className={`rounded-xl p-2 flex flex-col items-center gap-1 border transition-all active:scale-95 ${
                    unlocked
                      ? 'bg-[var(--surface-card)] shadow-sm'
                      : 'bg-[var(--surface-subtle)]/60 border-[var(--border-hairline)] opacity-65 hover:opacity-90'
                  }`}
                  style={
                    unlocked
                      ? {
                          borderColor: `color-mix(in srgb, ${m.color} 45%, transparent)`,
                          boxShadow: `0 6px 16px ${m.color}26`,
                        }
                      : undefined
                  }
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${
                      unlocked ? 'shadow-md ring-2 ring-white/60 dark:ring-white/20' : 'bg-slate-400/35 text-[var(--text-muted)]'
                    }`}
                    style={unlocked ? { background: m.gradient } : undefined}
                  >
                    {renderMilestoneIcon(m.icon, 14)}
                  </span>
                  <span className="font-math text-[10.5px] font-bold leading-none text-[var(--text-primary)]">
                    {m.label}
                  </span>
                  <span className="text-[9px] font-medium text-[var(--text-muted)] truncate max-w-full">
                    {m.title}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="font-semibold text-[var(--text-secondary)]">
                Next: {nextMilestone.title} ({nextMilestone.label})
              </span>
              <span className="font-math font-bold text-[var(--accent-text)]">{milestonePct}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden p-0.5">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${milestonePct}%`,
                  background: 'linear-gradient(90deg, #0D9488 0%, #2563EB 38%, #7C3AED 70%, #F59E0B 100%)',
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
