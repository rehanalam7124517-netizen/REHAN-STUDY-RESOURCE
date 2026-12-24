import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Flame,
  Play,
  Plus,
  RotateCw,
  Trash2,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FocusTimerWidget } from '../../components/jee/FocusTimerWidget';
import {
  addDays,
  formatSeconds,
  formatShortDate,
  getTodayStr,
} from '../../data/jeeDefaults';
import { computeStudyStreak } from '../../services/backlogEngine';
import {
  addDailyTask,
  deleteDailyTask,
  updateDailyTask,
} from '../../services/jeeStore';

const MiniRing: React.FC<{ pct: number; color: string; size?: number; stroke?: number }> = ({
  pct,
  color,
  size = 34,
  stroke = 3.5,
}) => {
  const clamped = Math.max(0, Math.min(100, pct));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0" aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(148,163,184,0.22)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped / 100)}
        style={{ transition: 'stroke-dashoffset 0.35s ease' }}
      />
    </svg>
  );
};

export const DashboardView: React.FC = () => {
  const {
    snapshot,
    subjectMetrics,
    modeSummary,
    navigate,
    openLecturePlayer,
    openPdfReader,
    openAddLectureWizard,
  } = useApp();

  const today = getTodayStr();
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState(snapshot.subjects[0]?.id || 'sub_physics');

  const isBacklog = modeSummary.mode === 'BACKLOG';
  const hasAnyItems = modeSummary.totalLectures > 0 || modeSummary.totalPracticeSets > 0;
  const totalItems = modeSummary.totalLectures + modeSummary.totalPracticeSets;
  const completedItems = modeSummary.completedLectures + modeSummary.completedPracticeSets;
  const overallCompletionPct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const todayTasks = useMemo(
    () => snapshot.dailyTasks.filter((t) => t.date === today),
    [snapshot.dailyTasks, today]
  );
  const completedTodayCount = todayTasks.filter((t) => t.completed).length;

  const dailyStudyMinutes = useMemo(
    () =>
      snapshot.studySessions
        .filter((s) => s.date === today)
        .reduce((sum, s) => sum + (s.durationMinutes || 0), 0),
    [snapshot.studySessions, today]
  );

  const weeklyProgress = useMemo(() => {
    const start = addDays(today, -6);
    const lecDone = snapshot.lectures.filter(
      (l) => l.status === 'COMPLETED' && (l.actualStudyDate || '') >= start
    ).length;
    const psDone = snapshot.practiceSets.filter(
      (p) => p.status === 'COMPLETED' && (p.completedAt || '').slice(0, 10) >= start
    ).length;
    const mins = snapshot.studySessions
      .filter((s) => s.date >= start)
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return { lecDone, psDone, hours: Math.round((mins / 60) * 10) / 10 };
  }, [snapshot.lectures, snapshot.practiceSets, snapshot.studySessions, today]);

  const streak = useMemo(
    () => computeStudyStreak(snapshot.studySessions, snapshot.dailyTasks, snapshot.lectures, today),
    [snapshot.studySessions, snapshot.dailyTasks, snapshot.lectures, today]
  );

  const last7Days = useMemo(() => {
    const barColors = ['#2563EB', '#4F46E5', '#7C3AED', '#0D9488', '#0284C7', '#D97706', '#E11D48'];
    const items: { label: string; date: string; minutes: number; color: string; isToday: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDays(today, -i);
      const minutes = snapshot.studySessions
        .filter((s) => s.date === date)
        .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
      const [y, m, d] = date.split('-').map(Number);
      const label = new Intl.DateTimeFormat('en-IN', { weekday: 'short' })
        .format(new Date(y, m - 1, d))
        .slice(0, 2);
      items.push({ label, date, minutes, color: barColors[6 - i], isToday: i === 0 });
    }
    return items;
  }, [snapshot.studySessions, today]);

  const greeting = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const continueWatching = useMemo(
    () =>
      snapshot.lectures
        .filter((l) => l.status === 'IN_PROGRESS' || (l.status === 'PENDING' && l.lastWatchedSeconds > 0))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 3),
    [snapshot.lectures]
  );

  const upcomingLive = useMemo(
    () =>
      snapshot.lectures
        .filter((l) => l.isLivePriority && l.status !== 'COMPLETED')
        .sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate))
        .slice(0, 3),
    [snapshot.lectures]
  );

  const recentPdfs = useMemo(
    () =>
      [...snapshot.pdfs]
        .sort((a, b) => (b.lastOpenedAt || b.updatedAt).localeCompare(a.lastOpenedAt || a.updatedAt))
        .slice(0, 3),
    [snapshot.pdfs]
  );

  const handleAddDailyTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    await addDailyTask({
      date: today,
      title: newTaskTitle.trim(),
      subjectId: newTaskSubject,
      linkedType: 'CUSTOM',
      targetMinutes: 60,
      completed: false,
    });
    setNewTaskTitle('');
  };

  const targetExamYear = snapshot.userSettings?.targetExamYear || 2028;
  const daysToJee = useMemo(() => {
    const examDate = new Date(targetExamYear, 0, 24);
    const diff = Math.ceil((examDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  }, [targetExamYear]);

  const lecturePct =
    modeSummary.totalLectures > 0
      ? Math.round((modeSummary.completedLectures / modeSummary.totalLectures) * 100)
      : 0;
  const practicePct =
    modeSummary.totalPracticeSets > 0
      ? Math.round((modeSummary.completedPracticeSets / modeSummary.totalPracticeSets) * 100)
      : 0;
  const targetMins = (snapshot.userSettings?.dailyStudyTargetHours || 8) * 60;
  const studyPct = targetMins > 0 ? Math.min(100, Math.round((dailyStudyMinutes / targetMins) * 100)) : 0;
  const streakPct = Math.min(100, Math.round((streak / 30) * 100));

  const quickShortcuts = [
    { label: 'Lectures', icon: Video, color: '#2563EB', bg: 'var(--hue-blue-bg)', onClick: () => navigate('lectures') },
    { label: 'Practice', icon: ClipboardList, color: '#7C3AED', bg: 'var(--hue-violet-bg)', onClick: () => navigate('practice') },
    { label: 'PDF Library', icon: FileText, color: '#D97706', bg: 'var(--hue-amber-bg)', onClick: () => navigate('pdfs') },
    { label: 'Notes', icon: BookOpen, color: '#0D9488', bg: 'var(--hue-teal-bg)', onClick: () => navigate('notes') },
    { label: 'Revision', icon: RotateCw, color: '#E11D48', bg: 'var(--hue-rose-bg)', onClick: () => navigate('revision') },
    { label: 'Analytics', icon: BarChart3, color: '#4F46E5', bg: 'var(--hue-violet-bg)', onClick: () => navigate('analytics') },
  ];

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Vibrant Decorated Gradient Hero Card */}
      <section className="ss-hero-surface relative overflow-hidden p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Subtle decorative academic geometry overlay */}
        <svg
          aria-hidden="true"
          viewBox="0 0 360 220"
          className="pointer-events-none select-none absolute right-0 top-0 h-full w-auto opacity-[0.16] hidden sm:block"
        >
          <g fill="none" stroke="white" strokeWidth="1.2">
            <ellipse cx="265" cy="110" rx="88" ry="30" transform="rotate(-24 265 110)" />
            <ellipse cx="265" cy="110" rx="88" ry="30" transform="rotate(24 265 110)" />
            <ellipse cx="265" cy="110" rx="88" ry="30" transform="rotate(86 265 110)" />
            <circle cx="265" cy="110" r="9" fill="white" fillOpacity="0.65" />
            <circle cx="195" cy="52" r="4" fill="#5EEAD4" stroke="none" />
            <circle cx="328" cy="162" r="3.5" fill="#FDE68A" stroke="none" />
            <circle cx="155" cy="175" r="22" strokeDasharray="4 5" />
          </g>
          <text x="115" y="68" fill="white" fillOpacity="0.55" fontSize="22" fontWeight="600">
            Σ
          </text>
          <text x="315" y="54" fill="#99F6E4" fillOpacity="0.8" fontSize="18" fontWeight="600">
            π
          </text>
          <text x="200" y="198" fill="#FDE68A" fillOpacity="0.7" fontSize="16" fontWeight="600">
            Δ
          </text>
        </svg>

        <div className="relative z-10 space-y-2.5 max-w-2xl">
          <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs font-medium text-white/90 tabular-nums">
            <span className="text-white font-semibold">{greeting}</span>
            <span aria-hidden="true" className="text-white/45">·</span>
            <span className={isBacklog ? 'text-[#FDE68A] font-semibold' : 'text-[#99F6E4] font-semibold'}>
              {isBacklog ? 'Backlog Recovery' : 'On Track'}
            </span>
            <span aria-hidden="true" className="text-white/45">·</span>
            <span>
              {modeSummary.clearSubjectsCount} of {modeSummary.totalSubjectsCount} subjects clear
            </span>
            {daysToJee > 0 && (
              <>
                <span aria-hidden="true" className="text-white/45">·</span>
                <span className="text-[#FDE68A] font-semibold">
                  {daysToJee} days to JEE {targetExamYear}
                </span>
              </>
            )}
          </div>

          <h2 className="font-display text-[24px] sm:text-[31px] font-bold tracking-tight leading-[1.16] text-white">
            {isBacklog
              ? `${modeSummary.pendingLectures} lectures and ${modeSummary.pendingPracticeSets} practice sets left.`
              : hasAnyItems
                ? 'All caught up. Keep the momentum.'
                : `Your JEE ${targetExamYear} study desk is ready.`}
          </h2>

          <p className="text-[13.5px] sm:text-[14px] text-white/85 leading-[1.55] max-w-xl">
            {isBacklog
              ? 'New lectures append cleanly to each subject queue without interrupting your recovery order.'
              : 'Track lectures, practice sets, notes, PDFs, focus sprints, and revision cycles in one colorful desk.'}
          </p>

          {hasAnyItems && (
            <div className="pt-2 space-y-1.5 max-w-md">
              <div className="flex items-center justify-between text-xs text-white/90 tabular-nums">
                <span>Overall syllabus progress</span>
                <span className="font-semibold text-white">
                  {overallCompletionPct}% · {completedItems}/{totalItems}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5EEAD4] via-[#FDE68A] to-[#F9A8D4] transition-all duration-300"
                  style={{ width: `${overallCompletionPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto shrink-0">
          <button
            type="button"
            onClick={() => openAddLectureWizard()}
            className="w-full sm:w-auto h-11 sm:h-10 px-5 rounded-full bg-white text-[#1E40AF] hover:bg-blue-50 active:scale-[0.98] text-[13.5px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-md transition whitespace-nowrap"
          >
            <Plus size={16} strokeWidth={2.4} /> Add Lecture
          </button>
          <button
            type="button"
            onClick={() => navigate('schedule')}
            className="w-full sm:w-auto h-11 sm:h-10 px-5 rounded-full bg-white/15 text-white border border-white/30 hover:bg-white/25 active:scale-[0.98] text-[13.5px] sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 backdrop-blur-sm transition whitespace-nowrap"
          >
            <CalendarClock size={15} /> Schedule
          </button>
        </div>
      </section>

      {/* Colorful Quick-Launch Study Bar */}
      <section className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
        {quickShortcuts.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="ss-card ss-card-interactive p-3 flex flex-col items-center justify-center gap-2 text-center"
              style={{ backgroundColor: item.bg }}
            >
              <span
                className="w-9 h-9 rounded-full flex items-center justify-center text-white shadow-sm"
                style={{ backgroundColor: item.color }}
              >
                <Icon size={16} strokeWidth={2.1} />
              </span>
              <span className="text-[11.5px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
                {item.label}
              </span>
            </button>
          );
        })}
      </section>

      {/* Color-Coded KPI Strip with Mini SVG Progress Rings */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Pending Lectures',
            value: String(modeSummary.pendingLectures),
            sub: `${modeSummary.completedLectures}/${modeSummary.totalLectures} completed`,
            pct: lecturePct,
            icon: Video,
            cardClass: 'ss-kpi-blue',
            iconColor: 'var(--hue-blue)',
            hex: '#2563EB',
          },
          {
            label: 'Practice Sets',
            value: String(modeSummary.pendingPracticeSets),
            sub: `${modeSummary.completedPracticeSets}/${modeSummary.totalPracticeSets} solved`,
            pct: practicePct,
            icon: ClipboardList,
            cardClass: 'ss-kpi-violet',
            iconColor: 'var(--hue-violet)',
            hex: '#7C3AED',
          },
          {
            label: "Today's Study",
            value: `${(dailyStudyMinutes / 60).toFixed(1)}h`,
            sub: `Target ${snapshot.userSettings?.dailyStudyTargetHours || 8}h · 7d ${weeklyProgress.hours}h`,
            pct: studyPct,
            icon: Clock,
            cardClass: 'ss-kpi-teal',
            iconColor: 'var(--hue-teal)',
            hex: '#0D9488',
          },
          {
            label: 'Current Streak',
            value: `${streak}d`,
            sub: `7d: ${weeklyProgress.lecDone} lec · ${weeklyProgress.psDone} DPP`,
            pct: streakPct,
            icon: Flame,
            cardClass: 'ss-kpi-amber',
            iconColor: 'var(--hue-amber)',
            hex: '#D97706',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`${kpi.cardClass} relative overflow-hidden p-4 sm:p-5 flex flex-col justify-between gap-3`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--text-secondary)] truncate">
                  {kpi.label}
                </span>
                <div className="relative flex items-center justify-center shrink-0">
                  <MiniRing pct={kpi.pct} color={kpi.hex} size={34} stroke={3.5} />
                  <span
                    className="absolute inset-0 flex items-center justify-center"
                    style={{ color: kpi.iconColor }}
                  >
                    <Icon size={13} strokeWidth={2.2} />
                  </span>
                </div>
              </div>
              <div>
                <div
                  className="font-display text-[28px] sm:text-[33px] font-bold leading-none tracking-tight tabular-nums"
                  style={{ color: kpi.iconColor }}
                >
                  {kpi.value}
                </div>
                <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums mt-1.5 truncate">
                  {kpi.sub}
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Working Focus Timer & Daily Quote */}
      <FocusTimerWidget />

      {/* 7-Day Colorful Study Activity + Streak Milestones */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        <div
          className="ss-card p-5 space-y-4 lg:col-span-2"
          style={{
            background:
              'linear-gradient(155deg, color-mix(in srgb, var(--hue-blue) 5%, var(--surface-card)) 0%, var(--surface-card) 60%, color-mix(in srgb, var(--hue-teal) 6%, var(--surface-card)) 100%)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--hue-blue-bg)', color: 'var(--hue-blue)' }}
              >
                <BarChart3 size={14} />
              </span>
              <h3 className="font-display text-[15px] font-semibold">7-Day Study Rhythm</h3>
            </div>
            <span className="text-xs font-semibold text-[var(--accent-text)] tabular-nums">
              {weeklyProgress.hours}h this week
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {last7Days.map((day) => {
              const maxMins = Math.max(60, ...last7Days.map((d) => d.minutes));
              const pct = day.minutes > 0 ? Math.max(14, Math.round((day.minutes / maxMins) * 100)) : 8;
              return (
                <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[10px] font-semibold text-[var(--text-muted)] tabular-nums leading-none">
                    {day.minutes > 0 ? `${(day.minutes / 60).toFixed(1)}h` : '—'}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 flex items-end justify-center rounded-full bg-[var(--surface-subtle)] p-0.5 overflow-hidden">
                    <div
                      className="w-full rounded-full transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: day.minutes > 0 ? day.color : 'var(--surface-hover)',
                        opacity: day.minutes > 0 ? 1 : 0.65,
                      }}
                    />
                  </div>
                  <span
                    className={`text-[10.5px] font-semibold leading-none ${
                      day.isToday ? 'text-[var(--accent-text)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="ss-card p-5 flex flex-col justify-between gap-4"
          style={{
            background:
              'linear-gradient(155deg, color-mix(in srgb, var(--hue-violet) 7%, var(--surface-card)) 0%, color-mix(in srgb, var(--hue-amber) 7%, var(--surface-card)) 100%)',
            borderColor: 'var(--hue-violet-border)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--hue-violet-bg)', color: 'var(--hue-violet)' }}
              >
                <Award size={14} />
              </span>
              <h3 className="font-display text-[15px] font-semibold">Streak Badges</h3>
            </div>
            <span className="text-xs font-semibold text-[var(--hue-amber)] tabular-nums">
              {streak}d streak
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {[
              { days: 1, color: '#0D9488' },
              { days: 3, color: '#2563EB' },
              { days: 7, color: '#7C3AED' },
              { days: 14, color: '#D97706' },
              { days: 30, color: '#E11D48' },
            ].map((badge) => {
              const unlocked = streak >= badge.days;
              return (
                <div key={badge.days} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums transition-transform ${
                      unlocked
                        ? 'text-white shadow-md scale-105'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-hairline)]'
                    }`}
                    style={unlocked ? { backgroundColor: badge.color } : undefined}
                  >
                    {badge.days}d
                  </div>
                  <span className="text-[10px] font-medium text-[var(--text-muted)]">
                    {unlocked ? 'Won' : 'Next'}
                  </span>
                </div>
              );
            })}
          </div>

          <p className="text-[11.5px] text-[var(--text-muted)] leading-snug">
            Complete a lecture, target, or study session daily to unlock the next circular badge.
          </p>
        </div>
      </section>

      {/* Colorful First-Queue Prompt */}
      {!hasAnyItems && (
        <section className="ss-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[var(--hue-blue-border)]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-11 h-11 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm"
              style={{ background: 'linear-gradient(135deg, #2563EB 0%, #0D9488 100%)' }}
            >
              <Video size={19} />
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-[15px] font-semibold text-[var(--text-primary)]">
                Start your first lecture queue
              </h3>
              <p className="text-[12.5px] text-[var(--text-muted)] leading-snug mt-0.5">
                Paste a YouTube link, video URL, or upload a file to auto-build your subject queue.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openAddLectureWizard()}
            className="ss-btn-primary w-full sm:w-auto h-11 sm:h-10 px-5 text-[13px] sm:text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
          >
            <Plus size={14} strokeWidth={2.2} /> Add First Lecture
          </button>
        </section>
      )}

      {/* Subject-wise Progress Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
            Subjects
          </h3>
          <button
            type="button"
            onClick={() => navigate('analytics')}
            className="text-xs font-semibold text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
          >
            Analytics <ArrowRight size={13} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {subjectMetrics.map((m) => (
            <div
              key={m.subject.id}
              className="ss-card ss-card-interactive p-4 space-y-3"
              style={{
                background: `linear-gradient(160deg, color-mix(in srgb, ${m.subject.color} 11%, var(--surface-card)) 0%, var(--surface-card) 72%)`,
                borderColor: `color-mix(in srgb, ${m.subject.color} 22%, transparent)`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-sm"
                    style={{ backgroundColor: m.subject.color }}
                  >
                    {m.subject.shortName[0]}
                  </span>
                  <span className="text-[13px] font-semibold truncate text-[var(--text-primary)]">
                    {m.subject.name}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-semibold shrink-0 ${
                    m.isClear ? 'text-[var(--tone-success)]' : 'text-[var(--tone-warning)]'
                  }`}
                >
                  {m.isClear ? 'Clear' : 'Active'}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-[11.5px] text-[var(--text-muted)] mb-1 tabular-nums">
                    <span>Lectures</span>
                    <span>
                      {m.pendingLectures} left · {m.lectureProgressPct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${m.lectureProgressPct}%`, backgroundColor: m.subject.color }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11.5px] text-[var(--text-muted)] mb-1 tabular-nums">
                    <span>Practice</span>
                    <span>
                      {m.pendingPracticeSets} left · {m.practiceProgressPct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full opacity-70 transition-all duration-300"
                      style={{ width: `${m.practiceProgressPct}%`, backgroundColor: m.subject.color }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Main Lower Grid: Today's Targets + Continue Watching / Live + PDFs */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        {/* Today's Targets */}
        <div className="ss-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--hue-teal-bg)', color: 'var(--hue-teal)' }}
              >
                <CheckCircle2 size={15} />
              </span>
              <h3 className="font-display text-[15px] font-semibold">Today&apos;s Targets</h3>
            </div>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {completedTodayCount} of {todayTasks.length}
            </span>
          </div>

          <form onSubmit={(e) => void handleAddDailyTask(e)} className="flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add a goal for today..."
              className="ss-input px-3.5 h-9 text-xs flex-1 min-w-0"
            />
            <select
              value={newTaskSubject}
              onChange={(e) => setNewTaskSubject(e.target.value)}
              className="ss-input px-2 h-9 text-xs max-w-[84px]"
              aria-label="Subject"
            >
              {snapshot.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortName}
                </option>
              ))}
            </select>
            <button
              type="submit"
              aria-label="Add target"
              className="ss-btn-primary w-9 h-9 flex items-center justify-center shrink-0"
            >
              <Plus size={16} />
            </button>
          </form>

          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {todayTasks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-8">
                No targets added for today yet.
              </p>
            ) : (
              todayTasks.map((t) => {
                const sub = snapshot.subjects.find((s) => s.id === t.subjectId);
                return (
                  <div
                    key={t.id}
                    className="ss-row flex items-center gap-2.5 px-3 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        const nextDone = !t.completed;
                        void updateDailyTask({ ...t, completed: nextDone });
                        if (nextDone) {
                          try {
                            void confetti({
                              particleCount: 38,
                              spread: 55,
                              origin: { y: 0.72 },
                              colors: ['#2563EB', '#0D9488', '#F59E0B', '#7C3AED', '#EC4899'],
                            });
                          } catch {
                            // ignore
                          }
                        }
                      }}
                      aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}
                      className={`shrink-0 transition-colors ${
                        t.completed
                          ? 'text-[var(--tone-success)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <CheckCircle2 size={17} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[13px] font-medium truncate ${
                          t.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {t.title}
                      </div>
                      {sub && (
                        <div className="text-[11px] text-[var(--text-muted)]">{sub.name}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteDailyTask(t.id)}
                      className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--tone-danger)] shrink-0"
                      aria-label="Remove target"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Continue Watching + Upcoming Live */}
        <div className="ss-card p-5 space-y-5">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--hue-blue-bg)', color: 'var(--hue-blue)' }}
              >
                <Play size={13} />
              </span>
              <h3 className="font-display text-[15px] font-semibold">Continue Watching</h3>
            </div>
            {continueWatching.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3">
                Start any lecture to resume right where you left off.
              </p>
            ) : (
              <div className="space-y-1.5">
                {continueWatching.map((lec) => {
                  const sub = snapshot.subjects.find((s) => s.id === lec.subjectId);
                  return (
                    <button
                      key={lec.id}
                      type="button"
                      onClick={() => openLecturePlayer(lec.id)}
                      className="ss-row w-full text-left px-3 py-2.5 flex items-center gap-3"
                    >
                      <div
                        className="w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm"
                        style={{ backgroundColor: sub?.color || '#2563EB' }}
                      >
                        <Play size={14} className="ml-0.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold truncate">{lec.title}</div>
                        <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums">
                          {sub?.shortName} · Resume at {formatSeconds(lec.lastWatchedSeconds)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
            <h3 className="font-display text-[15px] font-semibold">Upcoming Live</h3>
            {upcomingLive.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-2">
                No live-priority sessions queued. Clear a subject queue to prioritize upcoming classes.
              </p>
            ) : (
              <div className="space-y-1.5">
                {upcomingLive.map((lec) => (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => openLecturePlayer(lec.id)}
                    className="ss-row w-full text-left px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold truncate">{lec.title}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)]">
                        {formatShortDate(lec.scheduledDate)}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold text-[var(--tone-danger)] shrink-0">
                      Live
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recently Opened PDFs */}
        <div className="ss-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--hue-amber-bg)', color: 'var(--hue-amber)' }}
              >
                <FileText size={14} />
              </span>
              <h3 className="font-display text-[15px] font-semibold">Recent PDFs</h3>
            </div>
            <button
              type="button"
              onClick={() => navigate('pdfs')}
              className="text-xs font-semibold text-[var(--accent-text)] hover:underline"
            >
              Open Library
            </button>
          </div>
          {recentPdfs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              Upload modules, DPPs, notes, or PYQs in PDF Library for quick access.
            </p>
          ) : (
            <div className="space-y-1.5">
              {recentPdfs.map((pdf) => {
                const sub = snapshot.subjects.find((s) => s.id === pdf.subjectId);
                return (
                  <button
                    key={pdf.id}
                    type="button"
                    onClick={() => openPdfReader(pdf.id, pdf.lastReadPage)}
                    className="ss-row w-full text-left px-3 py-2.5 flex items-center gap-3"
                  >
                    <div
                      className="w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm"
                      style={{ backgroundColor: sub?.color || '#D97706' }}
                    >
                      <FileText size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold truncate">{pdf.title}</div>
                      <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums">
                        Page {pdf.lastReadPage}
                        {pdf.totalPages ? ` / ${pdf.totalPages}` : ''} · {pdf.sourceType}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
