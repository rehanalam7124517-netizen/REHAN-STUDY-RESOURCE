import React, { useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Award,
  CalendarCheck,
  CheckCircle2,
  Crown,
  Flame,
  PartyPopper,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { addDays, formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import type { WorkspaceSnapshot } from '../../types/jee';

const CHECKIN_STORAGE_KEY = 'studysync_streak_checkins_v1';
const CELEBRATED_STORAGE_KEY = 'studysync_celebrated_milestones_v1';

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

function loadStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveStringArray(key: string, items: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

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
  const [checkins, setCheckins] = useState<string[]>(() => loadStringArray(CHECKIN_STORAGE_KEY));
  const [celebrated, setCelebrated] = useState<number[]>(() =>
    loadStringArray(CELEBRATED_STORAGE_KEY).map(Number).filter(Number.isFinite)
  );
  const [selectedDay, setSelectedDay] = useState<{
    date: string;
    minutes: number;
    checkedIn: boolean;
    active: boolean;
  } | null>(null);

  const activityByDate = useMemo(() => {
    const map = new Map<string, { minutes: number; events: number; checkedIn: boolean }>();
    const bump = (date: string | undefined, mins: number, isCheckin = false) => {
      if (!date || date.length < 10) return;
      const d = date.slice(0, 10);
      const prev = map.get(d) || { minutes: 0, events: 0, checkedIn: false };
      map.set(d, {
        minutes: prev.minutes + Math.max(0, mins),
        events: prev.events + 1,
        checkedIn: prev.checkedIn || isCheckin,
      });
    };

    for (const s of snapshot.studySessions) {
      bump(s.date, s.durationMinutes || 0);
    }
    for (const l of snapshot.lectures) {
      if (l.status === 'COMPLETED' && l.actualStudyDate) {
        bump(l.actualStudyDate, Math.max(30, l.durationMinutes || 45));
      }
    }
    for (const t of snapshot.dailyTasks) {
      if (t.completed) {
        bump(t.date, Math.max(20, t.targetMinutes || 25));
      }
    }
    for (const ps of snapshot.practiceSets) {
      if (ps.status === 'COMPLETED' && ps.completedAt) {
        bump(ps.completedAt, 45);
      }
    }
    for (const d of checkins) {
      bump(d, 0, true);
    }

    return map;
  }, [snapshot.studySessions, snapshot.lectures, snapshot.dailyTasks, snapshot.practiceSets, checkins]);

  // Current streak (stay alive if yesterday was active even before today's check-in)
  const { currentStreak, longestStreak, activeLast84, consistency30 } = useMemo(() => {
    let cur = 0;
    let cursor = activityByDate.has(today) ? today : addDays(today, -1);
    while (activityByDate.has(cursor)) {
      cur++;
      cursor = addDays(cursor, -1);
      if (cur > 3650) break;
    }

    // Compute longest historical streak
    const sortedDates = Array.from(activityByDate.keys()).sort();
    let best = cur;
    let run = 0;
    let prevDate: string | null = null;
    for (const d of sortedDates) {
      if (prevDate && addDays(prevDate, 1) === d) {
        run++;
      } else {
        run = 1;
      }
      if (run > best) best = run;
      prevDate = d;
    }

    // Last 84 days active count & last 30 days consistency %
    let active84 = 0;
    let active30 = 0;
    for (let i = 0; i < 84; i++) {
      const d = addDays(today, -i);
      if (activityByDate.has(d)) {
        active84++;
        if (i < 30) active30++;
      }
    }

    return {
      currentStreak: cur,
      longestStreak: best,
      activeLast84: active84,
      consistency30: Math.round((active30 / 30) * 100),
    };
  }, [activityByDate, today]);

  // Build 12-week heatmap grid (84 days, oldest column left -> today right)
  const heatmapWeeks = useMemo(() => {
    const days: {
      date: string;
      minutes: number;
      checkedIn: boolean;
      active: boolean;
      level: 0 | 1 | 2 | 3 | 4;
      isToday: boolean;
    }[] = [];
    for (let i = 83; i >= 0; i--) {
      const date = addDays(today, -i);
      const rec = activityByDate.get(date);
      const mins = rec?.minutes || 0;
      const active = Boolean(rec);
      let level: 0 | 1 | 2 | 3 | 4 = 0;
      if (active) {
        if (mins >= 180) level = 4;
        else if (mins >= 90) level = 3;
        else if (mins >= 30) level = 2;
        else level = 1;
      }
      days.push({
        date,
        minutes: mins,
        checkedIn: Boolean(rec?.checkedIn),
        active,
        level,
        isToday: date === today,
      });
    }
    const cols: typeof days[] = [];
    for (let i = 0; i < days.length; i += 7) {
      cols.push(days.slice(i, i + 7));
    }
    return cols;
  }, [activityByDate, today]);

  // Auto-celebrate newly unlocked milestones
  useEffect(() => {
    const newlyUnlocked = MILESTONES.filter(
      (m) => currentStreak >= m.days && !celebrated.includes(m.days)
    );
    if (newlyUnlocked.length === 0) return;
    const latest = newlyUnlocked[newlyUnlocked.length - 1];
    const nextCelebrated = Array.from(
      new Set([...celebrated, ...newlyUnlocked.map((m) => m.days)])
    );
    setCelebrated(nextCelebrated);
    saveStringArray(CELEBRATED_STORAGE_KEY, nextCelebrated.map(String));
    fireMilestoneConfetti(true);
    toast(`Milestone unlocked: ${latest.days}d ${latest.title}!`, 'success');
  }, [currentStreak, celebrated, toast]);

  const checkedInToday = checkins.includes(today);
  const activeToday = activityByDate.has(today);

  const handleDailyCheckIn = () => {
    if (checkedInToday) {
      fireMilestoneConfetti(false);
      toast(`Already checked in today (${currentStreak}d streak strong)!`, 'info');
      return;
    }
    const next = Array.from(new Set([...checkins, today]));
    setCheckins(next);
    saveStringArray(CHECKIN_STORAGE_KEY, next);
    fireMilestoneConfetti(true);
    toast('Daily study check-in complete! Keep the flame alive.', 'success');
  };

  const nextMilestone = MILESTONES.find((m) => currentStreak < m.days) || MILESTONES[MILESTONES.length - 1];
  const prevMilestoneDays =
    [...MILESTONES].reverse().find((m) => m.days <= currentStreak)?.days || 0;
  const milestoneSpan = Math.max(1, nextMilestone.days - prevMilestoneDays);
  const milestonePct =
    currentStreak >= nextMilestone.days
      ? 100
      : Math.min(100, Math.round(((currentStreak - prevMilestoneDays) / milestoneSpan) * 100));

  const getCellStyle = (level: 0 | 1 | 2 | 3 | 4, isToday: boolean) => {
    const base: React.CSSProperties = {};
    if (level === 0) base.backgroundColor = 'var(--surface-subtle)';
    else if (level === 1) base.backgroundColor = 'rgba(13, 148, 136, 0.36)';
    else if (level === 2) base.backgroundColor = 'rgba(37, 99, 235, 0.58)';
    else if (level === 3) base.backgroundColor = '#6D28D9';
    else base.background = 'linear-gradient(135deg, #F59E0B 0%, #E11D48 100%)';
    if (isToday) {
      base.boxShadow = '0 0 0 2px #4F46E5';
    }
    return base;
  };

  return (
    <section
      className="ss-card relative overflow-hidden p-4 sm:p-5 space-y-4"
      style={{
        background:
          'linear-gradient(135deg, color-mix(in srgb, #F59E0B 7%, var(--surface-card)) 0%, var(--surface-card) 42%, color-mix(in srgb, #7C3AED 8%, var(--surface-card)) 78%, color-mix(in srgb, #0D9488 7%, var(--surface-card)) 100%)',
        borderColor: 'rgba(124, 58, 237, 0.22)',
      }}
    >
      {/* Decorative Academic SVG Aura */}
      <svg
        aria-hidden="true"
        viewBox="0 0 420 140"
        preserveAspectRatio="xMaxYMid slice"
        className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.14] dark:opacity-[0.18]"
      >
        <g fill="none" strokeWidth="1.2">
          <circle cx="372" cy="52" r="46" stroke="#7C3AED" strokeDasharray="4 6" />
          <circle cx="372" cy="52" r="28" stroke="#F59E0B" />
          <ellipse cx="372" cy="52" rx="64" ry="18" stroke="#0D9488" transform="rotate(-16 372 52)" />
          <path d="M18,120 Q88,68 158,108 T298,84 T420,104" stroke="#2563EB" strokeDasharray="3 5" />
          <path fill="#F59E0B" stroke="none" d="M322 22l2.2 5.4 5.4 2.2-5.4 2.2-2.2 5.4-2.2-5.4-5.4-2.2 5.4-2.2z" />
          <path fill="#E11D48" stroke="none" d="M240 18l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" />
          <circle cx="402" cy="96" r="3" fill="#0D9488" stroke="none" />
          <circle cx="112" cy="24" r="2.5" fill="#7C3AED" stroke="none" />
        </g>
      </svg>

      {/* Header + Check-In Action */}
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md ss-pulse-soft"
            style={{
              background: 'linear-gradient(135deg, #F59E0B 0%, #EA580C 50%, #E11D48 100%)',
              boxShadow: '0 8px 20px rgba(234, 88, 12, 0.32)',
            }}
          >
            <Flame size={20} strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-[16px] sm:text-[17px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
              Daily Study Streak &amp; Consistency
            </h3>
            <p className="text-[11.5px] text-[var(--text-muted)] leading-snug">
              {currentStreak > 0
                ? `${currentStreak}-day streak active · ${
                    currentStreak >= nextMilestone.days
                      ? 'All milestones conquered!'
                      : `${nextMilestone.days - currentStreak}d left to unlock ${nextMilestone.title}`
                  }`
                : 'Check in or finish a lecture today to ignite your streak!'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDailyCheckIn}
          className={`h-9 px-4 rounded-full text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-all active:scale-95 shrink-0 ${
            checkedInToday
              ? 'bg-emerald-600/14 text-emerald-700 dark:text-emerald-300 border border-emerald-500/35 hover:bg-emerald-600/20'
              : 'text-white shadow-md hover:brightness-110'
          }`}
          style={
            !checkedInToday
              ? {
                  background: 'linear-gradient(135deg, #F59E0B 0%, #E11D48 55%, #7C3AED 100%)',
                  boxShadow: '0 6px 18px rgba(225, 29, 72, 0.28)',
                }
              : undefined
          }
        >
          {checkedInToday ? (
            <>
              <CheckCircle2 size={14} /> Checked In · Celebrate
            </>
          ) : activeToday ? (
            <>
              <PartyPopper size={14} /> Seal Today’s Streak
            </>
          ) : (
            <>
              <Flame size={14} /> Check In Today
            </>
          )}
        </button>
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
              className="rounded-2xl p-2.5 sm:p-3 border flex items-center gap-2.5"
              style={{
                background: `linear-gradient(145deg, ${kpi.bg} 0%, var(--surface-card) 88%)`,
                borderColor: `color-mix(in srgb, ${kpi.color} 22%, transparent)`,
              }}
            >
              <span
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-white shadow-xs"
                style={{ backgroundColor: kpi.color }}
              >
                <Icon size={15} />
              </span>
              <div className="min-w-0">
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

      {/* 12-Week Consistency Heatmap + Milestones side-by-side on desktop */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* Heatmap */}
        <div className="lg:col-span-7 rounded-2xl p-3 sm:p-3.5 bg-[var(--surface-card)]/75 border border-[var(--border-hairline)] flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[11.5px] font-bold text-[var(--text-primary)]">
              12-Week Consistency Heatmap
            </span>
            <div className="flex items-center gap-1 text-[9.5px] font-medium text-[var(--text-muted)]">
              <span>Less</span>
              <span className="w-2.5 h-2.5 rounded-[3px] bg-[var(--surface-subtle)] border border-[var(--border-hairline)]" />
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: 'rgba(13,148,136,0.36)' }} />
              <span className="w-2.5 h-2.5 rounded-[3px]" style={{ backgroundColor: 'rgba(37,99,235,0.58)' }} />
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
                      onClick={() =>
                        setSelectedDay({
                          date: day.date,
                          minutes: day.minutes,
                          checkedIn: day.checkedIn,
                          active: day.active,
                        })
                      }
                      title={`${formatShortDate(day.date)}: ${
                        day.minutes > 0
                          ? `${day.minutes} mins`
                          : day.checkedIn
                            ? 'Checked in'
                            : 'No activity'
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
            <span className="tabular-nums">
              {selectedDay ? (
                <>
                  <strong className="text-[var(--text-primary)]">{formatShortDate(selectedDay.date)}</strong>
                  {' · '}
                  {selectedDay.active
                    ? selectedDay.minutes > 0
                      ? `${selectedDay.minutes} min studied${selectedDay.checkedIn ? ' + checked in' : ''}`
                      : 'Checked in ✓'
                    : 'Rest / No activity'}
                </>
              ) : (
                'Tap any square to inspect that day’s study activity'
              )}
            </span>
            <span className="font-math text-[10px] shrink-0">84 days</span>
          </div>
        </div>

        {/* Interactive Milestone Badges + Progress Bar */}
        <div className="lg:col-span-5 rounded-2xl p-3 sm:p-3.5 bg-[var(--surface-card)]/75 border border-[var(--border-hairline)] flex flex-col justify-between gap-3">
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
                          borderColor: `color-mix(in srgb, ${m.color} 42%, transparent)`,
                          boxShadow: `0 4px 14px ${m.color}22`,
                        }
                      : undefined
                  }
                >
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white ${
                      unlocked ? 'shadow-md' : 'bg-slate-400/35 text-[var(--text-muted)]'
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
