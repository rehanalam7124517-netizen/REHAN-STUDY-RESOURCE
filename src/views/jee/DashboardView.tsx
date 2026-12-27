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
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ExamCountdownCard } from '../../components/jee/ExamCountdownCard';
import { FocusTimerWidget } from '../../components/jee/FocusTimerWidget';
import { ProSelect } from '../../components/jee/ProSelect';
import { StreakConsistencyWidget } from '../../components/jee/StreakConsistencyWidget';
import {
  addDays,
  formatSeconds,
  formatShortDate,
  getTodayStr,
} from '../../data/jeeDefaults';
import {
  FORMULA_SUBJECT_META,
  HIGH_YIELD_FORMULAS,
  JEE_FORMULAS,
  type FormulaSubject,
} from '../../data/jeeFormulas';
import { computeStreakOverview } from '../../services/backlogEngine';
import {
  addDailyTask,
  deleteDailyTask,
  pruneDailyHabitsMap,
  updateDailyTask,
  updateUserSettings,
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
    toast,
  } = useApp();

  const today = getTodayStr();
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSubject, setNewTaskSubject] = useState(snapshot.subjects[0]?.id || 'sub_physics');
  const [formulaTab, setFormulaTab] = useState<'ALL' | FormulaSubject>('ALL');
  const habitsMap = useMemo(
    () => snapshot.userSettings?.dailyHabitsMap || {},
    [snapshot.userSettings?.dailyHabitsMap]
  );
  const habits: Record<string, boolean> = habitsMap[today] || {};
  const toggleHabit = (key: string) => {
    const nextDay = { ...habits, [key]: !habits[key] };
    const nextMap = pruneDailyHabitsMap({ ...habitsMap, [today]: nextDay });
    void updateUserSettings({ dailyHabitsMap: nextMap });
    if (nextDay[key]) {
      try {
        void confetti({
          particleCount: 24,
          spread: 45,
          origin: { y: 0.78 },
          colors: ['#2563EB', '#0D9488', '#F59E0B', '#7C3AED', '#E11D48'],
        });
      } catch {
        // ignore
      }
    }
  };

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

  const streakOverview = useMemo(
    () =>
      computeStreakOverview(
        {
          studySessions: snapshot.studySessions,
          lectures: snapshot.lectures,
          practiceSets: snapshot.practiceSets,
          notes: snapshot.notes,
          dailyTasks: snapshot.dailyTasks,
          dailyTargetHours: snapshot.userSettings?.dailyStudyTargetHours || 6,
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
      snapshot.userSettings?.dailyStudyTargetHours,
      snapshot.userSettings?.streakStartDate,
      today,
    ]
  );
  const streak = streakOverview.currentStreak;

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
      <section className="ss-hero-surface ss-banner-sheen relative overflow-hidden p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 w-full">
        {/* Top luminous hairline accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
        />
        {/* Full-width multi-layered academic geometry overlay */}
        <svg
          aria-hidden="true"
          viewBox="0 0 760 220"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.18]"
        >
          <g fill="none" stroke="white" strokeWidth="1.2">
            {/* Left subtle hexagon molecule */}
            <polygon points="62,28 88,43 88,73 62,88 36,73 36,43" strokeOpacity="0.4" />
            <circle cx="62" cy="58" r="12" strokeDasharray="3 3" strokeOpacity="0.4" />
            {/* Center flowing sine wave */}
            <path d="M120,175 Q185,120 250,175 T380,175 T510,175 T640,175" stroke="#99F6E4" strokeOpacity="0.45" />
            {/* Right atom orbital */}
            <ellipse cx="645" cy="110" rx="92" ry="30" transform="rotate(-24 645 110)" />
            <ellipse cx="645" cy="110" rx="92" ry="30" transform="rotate(24 645 110)" />
            <ellipse cx="645" cy="110" rx="92" ry="30" transform="rotate(86 645 110)" />
            <circle cx="645" cy="110" r="9" fill="white" fillOpacity="0.65" />
            <circle cx="575" cy="52" r="4" fill="#5EEAD4" stroke="none" />
            <circle cx="718" cy="162" r="3.5" fill="#FDE68A" stroke="none" />
            <circle cx="515" cy="175" r="24" strokeDasharray="4 5" />
            {/* Constellation */}
            <polyline points="240,36 310,18 390,44 468,20 538,48" strokeDasharray="4 5" strokeOpacity="0.4" />
          </g>
          {/* Sparkles */}
          <path fill="#FDE68A" fillOpacity="0.88" className="ss-twinkle" d="M350 76l2.6 6.4 6.4 2.6-6.4 2.6-2.6 6.4-2.6-6.4-6.4-2.6 6.4-2.6z" />
          <path fill="white" fillOpacity="0.82" className="ss-spark-drift" d="M726 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
          <path fill="#99F6E4" fillOpacity="0.85" className="ss-twinkle" d="M180 120l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" />
          <text x="148" y="42" fill="white" fillOpacity="0.55" fontSize="18" fontWeight="600">∫</text>
          <text x="455" y="68" fill="white" fillOpacity="0.55" fontSize="22" fontWeight="600">Σ</text>
          <text x="695" y="58" fill="#99F6E4" fillOpacity="0.8" fontSize="18" fontWeight="600">π</text>
          <text x="560" y="198" fill="#FDE68A" fillOpacity="0.7" fontSize="16" fontWeight="600">Δ</text>
          <text x="295" y="198" fill="white" fillOpacity="0.48" fontSize="15" fontWeight="600">E=mc²</text>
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

          <h2 className="font-display text-[23px] sm:text-[29px] lg:text-[32px] font-extrabold tracking-tight leading-[1.15] text-white">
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

        <div className="relative z-10 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 w-full lg:w-auto shrink-0">
          {/* Frosted mini readiness + countdown cluster filling right side harmoniously */}
          <div className="w-full sm:w-auto flex items-center justify-center sm:justify-start gap-3 px-3.5 py-2.5 rounded-2xl bg-white/14 border border-white/22 backdrop-blur-md">
            <div className="relative flex items-center justify-center shrink-0">
              <MiniRing pct={overallCompletionPct} color="#FDE68A" size={44} stroke={4} />
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold text-white tabular-nums">
                {overallCompletionPct}%
              </span>
            </div>
            <div className="tabular-nums leading-tight text-left">
              <div className="font-display text-[17px] font-bold text-[#FDE68A]">
                {daysToJee} days
              </div>
              <div className="text-[10.5px] text-white/85 font-medium">
                until JEE {targetExamYear} · {modeSummary.clearSubjectsCount}/{modeSummary.totalSubjectsCount} clear
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => openAddLectureWizard()}
              className="w-full sm:w-auto h-10 px-4 sm:px-5 rounded-full bg-white text-[#1E40AF] hover:bg-blue-50 active:scale-[0.98] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 shadow-md transition whitespace-nowrap"
            >
              <Plus size={16} strokeWidth={2.4} /> Add Lecture
            </button>
            <button
              type="button"
              onClick={() => navigate('schedule')}
              className="w-full sm:w-auto h-10 px-4 sm:px-5 rounded-full bg-white/15 text-white border border-white/30 hover:bg-white/25 active:scale-[0.98] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 backdrop-blur-sm transition whitespace-nowrap"
            >
              <CalendarClock size={15} /> Schedule
            </button>
          </div>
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
              className="ss-card ss-card-interactive relative overflow-hidden p-3 flex flex-col items-center justify-center gap-2 text-center"
              style={{
                background: `linear-gradient(155deg, ${item.bg} 0%, var(--surface-card) 92%)`,
                borderColor: `color-mix(in srgb, ${item.color} 20%, transparent)`,
              }}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-4 -top-4 w-12 h-12 rounded-full opacity-20"
                style={{ backgroundColor: item.color }}
              />
              <span
                className="relative z-10 w-9.5 h-9.5 rounded-2xl flex items-center justify-center text-white shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${item.color} 0%, color-mix(in srgb, ${item.color} 72%, #0F172A) 100%)`,
                  boxShadow: `0 5px 14px color-mix(in srgb, ${item.color} 32%, transparent)`,
                }}
              >
                <Icon size={16} strokeWidth={2.2} />
              </span>
              <span className="relative z-10 text-[11.5px] font-semibold text-[var(--text-primary)] whitespace-nowrap">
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
              className={`${kpi.cardClass} relative overflow-hidden p-4 sm:p-5 flex flex-col justify-between gap-3 transition-transform hover:-translate-y-0.5`}
            >
              {/* Luminous top hairline rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-4 top-0 h-[2px] rounded-full opacity-75"
                style={{ background: `linear-gradient(90deg, transparent, ${kpi.hex}, transparent)` }}
              />
              {/* Soft decorative corner orb & concentric rings */}
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                className="pointer-events-none select-none absolute -right-4 -bottom-4 w-24 h-24 opacity-[0.14]"
              >
                <circle cx="62" cy="62" r="34" fill="none" stroke={kpi.hex} strokeWidth="2" strokeDasharray="5 5" />
                <circle cx="62" cy="62" r="20" fill="none" stroke={kpi.hex} strokeWidth="1.5" />
                <circle cx="62" cy="62" r="6" fill={kpi.hex} />
              </svg>
              <div className="relative z-10 flex items-center justify-between gap-2">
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
              <div className="relative z-10">
                <div
                  className="font-display text-[27px] sm:text-[32px] font-extrabold leading-none tracking-tight tabular-nums"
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

      {/* Live Exam Countdown & Daily Target Pacing Card */}
      <ExamCountdownCard snapshot={snapshot} toast={toast} />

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
                        background:
                          day.minutes > 0
                            ? `linear-gradient(180deg, ${day.color} 0%, color-mix(in srgb, ${day.color} 68%, #1E1B4B) 100%)`
                            : 'var(--surface-hover)',
                        boxShadow: day.isToday && day.minutes > 0 ? `0 0 12px ${day.color}66` : undefined,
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
          className="ss-card relative overflow-hidden p-5 flex flex-col justify-between gap-3.5"
          style={{
            background:
              'linear-gradient(155deg, color-mix(in srgb, var(--hue-violet) 7%, var(--surface-card)) 0%, color-mix(in srgb, var(--hue-teal) 7%, var(--surface-card)) 100%)',
            borderColor: 'var(--hue-violet-border)',
          }}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 120 90"
            className="pointer-events-none absolute -right-2 -top-2 w-24 h-20 opacity-[0.15]"
          >
            <circle cx="84" cy="34" r="24" fill="none" stroke="#7C3AED" strokeWidth="1.2" strokeDasharray="3 4" />
            <circle cx="84" cy="34" r="10" fill="none" stroke="#0D9488" strokeWidth="1.2" />
            <circle cx="102" cy="18" r="2.5" fill="#F59E0B" />
          </svg>
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--hue-violet-bg)', color: 'var(--hue-violet)' }}
              >
                <Sparkles size={14} />
              </span>
              <h3 className="font-display text-[15px] font-semibold">Subject Balance</h3>
            </div>
            <span className="text-[11px] font-semibold text-[var(--accent-text)]">
              Progress
            </span>
          </div>

          <div className="relative z-10 space-y-2.5">
            {subjectMetrics.map((m) => {
              const total = m.totalLectures + m.totalPracticeSets;
              const done = m.completedLectures + m.completedPracticeSets;
              const pct = total > 0 ? Math.round((done / total) * 100) : m.lectureProgressPct;
              return (
                <div key={m.subject.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: m.subject.color }}
                      />
                      {m.subject.name}
                    </span>
                    <span className="font-math text-[11px] font-bold text-[var(--text-secondary)]">
                      {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(pct > 0 ? 6 : 0, pct)}%`,
                        backgroundColor: m.subject.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="relative z-10 text-[11px] text-[var(--text-muted)] leading-snug">
            Keep Physics, Chemistry &amp; Maths moving in parallel every week.
          </p>
        </div>
      </section>

      {/* Flagship Daily Study Streak & Consistency Tracker with Confetti Milestones */}
      <StreakConsistencyWidget snapshot={snapshot} toast={toast} />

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

      {/* Subject-wise Progress Grid — dynamic columns so zero right-side empty gap */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
              Subjects
            </h3>
            <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
              · {subjectMetrics.length} core tracks
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('analytics')}
            className="text-xs font-semibold text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline"
          >
            Analytics <ArrowRight size={13} />
          </button>
        </div>

        <div
          className={`grid gap-3 ${
            subjectMetrics.length === 3
              ? 'grid-cols-1 sm:grid-cols-3'
              : subjectMetrics.length === 2
                ? 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {subjectMetrics.map((m) => {
            const nameLower = m.subject.name.toLowerCase();
            const isChem = nameLower.includes('chem');
            const isMath = nameLower.includes('math');
            return (
              <div
                key={m.subject.id}
                className="ss-card ss-card-interactive relative overflow-hidden p-4 space-y-3"
                style={{
                  background: `linear-gradient(155deg, color-mix(in srgb, ${m.subject.color} 13%, var(--surface-card)) 0%, var(--surface-card) 74%)`,
                  borderColor: `color-mix(in srgb, ${m.subject.color} 24%, transparent)`,
                }}
              >
                {/* Bespoke subject corner SVG illustration */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 110 90"
                  className="pointer-events-none select-none absolute -right-2 -top-2 w-24 h-20 opacity-[0.16]"
                >
                  {isChem ? (
                    <g fill="none" stroke={m.subject.color} strokeWidth="2">
                      <polygon points="55,10 82,26 82,58 55,74 28,58 28,26" />
                      <circle cx="55" cy="42" r="14" strokeDasharray="3 3" />
                      <line x1="82" y1="26" x2="100" y2="16" />
                      <circle cx="100" cy="16" r="3" fill={m.subject.color} />
                    </g>
                  ) : isMath ? (
                    <g fill="none" stroke={m.subject.color} strokeWidth="2">
                      <line x1="12" y1="70" x2="102" y2="70" strokeDasharray="3 3" />
                      <line x1="55" y1="8" x2="55" y2="82" strokeDasharray="3 3" />
                      <path d="M18,22 Q55,92 92,22" />
                      <circle cx="55" cy="57" r="3.5" fill={m.subject.color} />
                    </g>
                  ) : (
                    <g fill="none" stroke={m.subject.color} strokeWidth="1.8">
                      <ellipse cx="58" cy="44" rx="38" ry="13" transform="rotate(-24 58 44)" />
                      <ellipse cx="58" cy="44" rx="38" ry="13" transform="rotate(34 58 44)" />
                      <circle cx="58" cy="44" r="5" fill={m.subject.color} />
                      <circle cx="90" cy="28" r="2.8" fill={m.subject.color} />
                    </g>
                  )}
                </svg>

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-sm"
                      style={{ backgroundColor: m.subject.color }}
                    >
                      {m.subject.shortName[0]}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[13.5px] font-semibold truncate text-[var(--text-primary)] leading-tight">
                        {m.subject.name}
                      </span>
                      <span
                        className={`text-[10.5px] font-semibold ${
                          m.isClear ? 'text-[var(--tone-success)]' : 'text-[var(--tone-warning)]'
                        }`}
                      >
                        {m.isClear ? 'All clear' : 'In progress'}
                      </span>
                    </div>
                  </div>
                  <MiniRing pct={Math.round((m.lectureProgressPct + m.practiceProgressPct) / 2)} color={m.subject.color} size={34} stroke={3.5} />
                </div>

                <div className="relative z-10 space-y-2">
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
                        className="h-full rounded-full opacity-75 transition-all duration-300"
                        style={{ width: `${m.practiceProgressPct}%`, backgroundColor: m.subject.color }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* High-Yield JEE Formula Wall with quick link to full Formula Vault */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--hue-violet-bg)', color: 'var(--hue-violet)' }}
            >
              <Sparkles size={13} />
            </span>
            <h3 className="font-display text-[14.5px] font-semibold tracking-tight text-[var(--text-primary)] truncate">
              Must-Know JEE Formulas
            </h3>
          </div>
          <button
            type="button"
            onClick={() => navigate('formulas')}
            className="text-[11.5px] font-semibold text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline whitespace-nowrap shrink-0"
          >
            All {JEE_FORMULAS.length} Formulas <ArrowRight size={13} />
          </button>
        </div>

        <div className="ss-segment grid grid-cols-4 gap-1 w-full">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'PHYSICS', label: 'Physics' },
              { id: 'CHEMISTRY', label: 'Chemistry' },
              { id: 'MATHS', label: 'Maths' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFormulaTab(tab.id)}
              className={`ss-segment-btn w-full h-7 text-[11px] font-semibold whitespace-nowrap ${
                formulaTab === tab.id
                  ? 'ss-segment-btn-active'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {(formulaTab === 'ALL'
            ? [
                ...HIGH_YIELD_FORMULAS.filter((f) => f.subject === 'PHYSICS').slice(0, 4),
                ...HIGH_YIELD_FORMULAS.filter((f) => f.subject === 'CHEMISTRY').slice(0, 4),
                ...HIGH_YIELD_FORMULAS.filter((f) => f.subject === 'MATHS').slice(0, 4),
              ]
            : HIGH_YIELD_FORMULAS.filter((f) => f.subject === formulaTab)
          ).map((f) => {
              const meta = FORMULA_SUBJECT_META[f.subject];
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard?.writeText) {
                      void navigator.clipboard.writeText(`${f.title}: ${f.expr}`).catch(() => {});
                    }
                    toast(`Copied ${f.title}`, 'success');
                  }}
                  className="ss-card ss-card-interactive relative overflow-hidden p-2.5 text-left flex flex-col justify-between gap-1"
                  style={{
                    background: `linear-gradient(145deg, ${meta.bg} 0%, var(--surface-card) 86%)`,
                    borderColor: `color-mix(in srgb, ${meta.color} 22%, transparent)`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-3 -bottom-3 w-10 h-10 rounded-full opacity-20"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span
                    className="text-[9px] font-bold tracking-wider uppercase relative z-10 truncate"
                    style={{ color: meta.color }}
                  >
                    {meta.short} · {f.classLevel}th · {f.title}
                  </span>
                  <span className="font-math text-[10.5px] font-semibold text-[var(--text-primary)] leading-snug relative z-10 line-clamp-2">
                    {f.expr}
                  </span>
                </button>
              );
            })}
        </div>
      </section>

      {/* Ornamental Sparkle Divider */}
      <div className="ss-section-divider py-0.5" aria-hidden="true">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold tracking-widest uppercase text-[var(--accent-text)] opacity-80">
          <Sparkles size={11} className="ss-pulse-soft text-amber-500" />
          Daily Boost
          <Sparkles size={11} className="ss-pulse-soft text-violet-500" />
        </span>
      </div>

      {/* Decorated JEE Mission Crest Strip */}
      <section className="ss-banner ss-banner-indigo ss-banner-sheen relative overflow-hidden rounded-[16px] p-3.5 sm:p-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <svg
          aria-hidden="true"
          viewBox="0 0 360 90"
          preserveAspectRatio="xMaxYMid slice"
          className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.22]"
        >
          <g fill="none" stroke="white" strokeWidth="1.1">
            <circle cx="305" cy="45" r="34" strokeDasharray="4 5" />
            <circle cx="305" cy="45" r="20" />
            <ellipse cx="305" cy="45" rx="48" ry="14" transform="rotate(-16 305 45)" />
            <path d="M18,72 Q75,24 132,62 T246,44" stroke="#99F6E4" strokeDasharray="3 4" />
            <circle cx="305" cy="45" r="4" fill="#FDE68A" stroke="none" />
            <circle cx="246" cy="44" r="3" fill="#F9A8D4" stroke="none" />
            <circle cx="75" cy="40" r="2.5" fill="white" stroke="none" />
            <path fill="#FDE68A" stroke="none" d="M192 20l1.8 4.6 4.6 1.8-4.6 1.8-1.8 4.6-1.8-4.6-4.6-1.8 4.6-1.8z" />
            <path fill="white" stroke="none" d="M342 18l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" />
          </g>
        </svg>

        <div className="relative z-10 flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-white/18 border border-white/30 flex items-center justify-center shrink-0 shadow-sm">
            <svg viewBox="0 0 28 28" className="w-5 h-5" aria-hidden="true">
              <circle cx="14" cy="14" r="10" fill="none" stroke="#FDE68A" strokeWidth="1.6" strokeDasharray="3 2" />
              <circle cx="14" cy="14" r="5.5" fill="none" stroke="white" strokeWidth="1.6" />
              <circle cx="14" cy="14" r="2.2" fill="#FDE68A" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
              Stay Relentless · JEE {snapshot.userSettings?.targetExamYear || 2028}
            </div>
            <p className="font-display text-[13.5px] sm:text-[14.5px] font-bold leading-snug">
              Small daily consistency beats marathon cramming.
            </p>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto shrink-0">
          <button
            type="button"
            onClick={() => navigate('formulas')}
            className="w-full sm:w-auto h-9 sm:h-8 px-3 rounded-full bg-white/18 hover:bg-white/26 border border-white/28 text-[11.5px] font-semibold text-white inline-flex items-center justify-center transition whitespace-nowrap"
          >
            Formula Vault
          </button>
          <button
            type="button"
            onClick={() => navigate('schedule')}
            className="w-full sm:w-auto h-9 sm:h-8 px-3 rounded-full bg-[#FDE68A] hover:bg-[#FEF08A] text-[11.5px] font-bold text-slate-900 inline-flex items-center justify-center transition whitespace-nowrap"
          >
            Plan Today
          </button>
        </div>
      </section>

      {/* Flagship 3-Pillar Knowledge Hubs: 10th Bridge · Formula Vault · Reference Hub */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {[
          {
            id: 'foundation' as const,
            tag: 'Class 10 Base',
            title: '10th → 11/12 Bridge',
            desc: 'Trig table, ASTC quadrant, Ohm, Optics, pH & Carbon basics',
            color: '#0D9488',
            bg: 'var(--hue-teal-bg)',
            glyph: 'Δ',
          },
          {
            id: 'formulas' as const,
            tag: '10 · 11 · 12 · JEE',
            title: 'Formula Vault',
            desc: `${JEE_FORMULAS.length}+ organized Main & Advanced equations`,
            color: '#7C3AED',
            bg: 'var(--hue-violet-bg)',
            glyph: '∑',
          },
          {
            id: 'reference' as const,
            tag: 'Pocket Handbook',
            title: 'Reference Hub',
            desc: 'Constants, SI dimensions, Periodic block & Chem series',
            color: '#0284C7',
            bg: 'var(--hue-blue-bg)',
            glyph: 'ħ',
          },
        ].map((hub) => (
          <button
            key={hub.id}
            type="button"
            onClick={() => navigate(hub.id)}
            className="ss-card ss-card-interactive relative overflow-hidden p-3.5 text-left flex items-center gap-3"
            style={{
              background: `linear-gradient(145deg, ${hub.bg} 0%, var(--surface-card) 82%)`,
              borderColor: `color-mix(in srgb, ${hub.color} 25%, transparent)`,
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-1 -bottom-3 font-math text-[52px] font-bold leading-none opacity-[0.09]"
              style={{ color: hub.color }}
            >
              {hub.glyph}
            </span>
            <span
              className="w-10 h-10 rounded-2xl text-white font-math text-[18px] font-bold flex items-center justify-center shrink-0 shadow-sm relative z-10"
              style={{ background: `linear-gradient(135deg, ${hub.color} 0%, color-mix(in srgb, ${hub.color} 72%, #1E1B4B) 100%)` }}
            >
              {hub.glyph}
            </span>
            <div className="min-w-0 relative z-10 flex-1">
              <div className="text-[9.5px] font-bold uppercase tracking-wider" style={{ color: hub.color }}>
                {hub.tag}
              </div>
              <div className="font-display text-[13.5px] font-bold text-[var(--text-primary)] leading-tight truncate">
                {hub.title}
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)] leading-snug mt-0.5 line-clamp-1">
                {hub.desc}
              </div>
            </div>
            <ArrowRight size={14} className="shrink-0 relative z-10 opacity-70" style={{ color: hub.color }} />
          </button>
        ))}
      </section>

      {/* Prep Intelligence Duo: Weightage Heat Map & Interactive Mistake Log */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {[
          {
            id: 'weightage' as const,
            tag: 'S / A / B Priority',
            title: 'Weightage Heat Map',
            desc: 'Track strong, weak & revising chapters by JEE Main & Adv weightage',
            color: '#D97706',
            bg: 'var(--hue-amber-bg)',
            glyph: '★',
          },
          {
            id: 'mistakes' as const,
            tag: 'Error Notebook',
            title: 'Interactive Mistake Log',
            desc: 'Log silly errors, concept gaps & formula misses — mark resolved',
            color: '#E11D48',
            bg: 'var(--hue-rose-bg)',
            glyph: '!',
          },
        ].map((hub) => (
          <button
            key={hub.id}
            type="button"
            onClick={() => navigate(hub.id)}
            className="ss-card ss-card-interactive relative overflow-hidden p-3.5 text-left flex items-center gap-3"
            style={{
              background: `linear-gradient(145deg, ${hub.bg} 0%, var(--surface-card) 82%)`,
              borderColor: `color-mix(in srgb, ${hub.color} 25%, transparent)`,
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none select-none absolute -right-1 -bottom-3 font-math text-[50px] font-bold leading-none opacity-[0.09]"
              style={{ color: hub.color }}
            >
              {hub.glyph}
            </span>
            <span
              className="w-10 h-10 rounded-2xl text-white font-display text-[17px] font-bold flex items-center justify-center shrink-0 shadow-sm relative z-10"
              style={{
                background: `linear-gradient(135deg, ${hub.color} 0%, color-mix(in srgb, ${hub.color} 72%, #1E1B4B) 100%)`,
              }}
            >
              {hub.glyph}
            </span>
            <div className="min-w-0 relative z-10 flex-1">
              <div className="text-[9.5px] font-bold uppercase tracking-wider" style={{ color: hub.color }}>
                {hub.tag}
              </div>
              <div className="font-display text-[13.5px] font-bold text-[var(--text-primary)] leading-tight truncate">
                {hub.title}
              </div>
              <div className="text-[10.5px] text-[var(--text-muted)] leading-snug mt-0.5 line-clamp-1">
                {hub.desc}
              </div>
            </div>
            <ArrowRight size={14} className="shrink-0 relative z-10 opacity-70" style={{ color: hub.color }} />
          </button>
        ))}
      </section>

      {/* Decorated Daily Study Rituals Check-in */}
      <section
        className="ss-card relative overflow-hidden p-4 sm:p-5 space-y-3"
        style={{
          background:
            'linear-gradient(135deg, color-mix(in srgb, var(--hue-blue) 7%, var(--surface-card)) 0%, color-mix(in srgb, var(--hue-violet) 7%, var(--surface-card)) 50%, color-mix(in srgb, var(--hue-amber) 7%, var(--surface-card)) 100%)',
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-5 top-0 h-[2px] rounded-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#F59E0B] opacity-75"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 260 80"
          className="pointer-events-none select-none absolute right-0 top-0 h-full w-auto opacity-[0.16]"
        >
          <path d="M10,60 Q60,12 110,50 T210,36 T260,55" fill="none" stroke="#7C3AED" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="195" cy="24" r="14" fill="none" stroke="#2563EB" strokeWidth="1.2" />
          <path fill="#F59E0B" d="M236 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
          <path fill="#0D9488" d="M148 56l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8z" />
        </svg>
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-white"
              style={{ background: 'linear-gradient(135deg, #F59E0B 0%, #E11D48 100%)' }}
            >
              <Award size={13} />
            </span>
            <h3 className="font-display text-[14.5px] font-semibold">Daily Study Rituals</h3>
          </div>
          <span className="text-[11px] font-semibold tabular-nums text-[var(--accent-text)]">
            {Object.values(habits).filter(Boolean).length}/4 done today
          </span>
        </div>
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { id: 'revise', label: 'Revise Notes', sub: '15 min recap', color: '#2563EB', bg: 'var(--hue-blue-bg)' },
            { id: 'pyq', label: 'Solve PYQs', sub: '10 questions', color: '#7C3AED', bg: 'var(--hue-violet-bg)' },
            { id: 'formula', label: 'Formula Check', sub: 'Key sheets', color: '#0D9488', bg: 'var(--hue-teal-bg)' },
            { id: 'hydrate', label: 'Break & Water', sub: 'Stay fresh', color: '#D97706', bg: 'var(--hue-amber-bg)' },
          ].map((h) => {
            const done = Boolean(habits[h.id]);
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => toggleHabit(h.id)}
                className="rounded-2xl border p-2.5 flex items-center gap-2.5 text-left transition-all duration-150 active:scale-[0.97]"
                style={{
                  background: done
                    ? `linear-gradient(135deg, ${h.color} 0%, color-mix(in srgb, ${h.color} 74%, #0F172A) 100%)`
                    : h.bg,
                  borderColor: done ? 'transparent' : `color-mix(in srgb, ${h.color} 22%, transparent)`,
                  color: done ? '#FFFFFF' : 'var(--text-primary)',
                  boxShadow: done ? `0 6px 16px color-mix(in srgb, ${h.color} 34%, transparent)` : undefined,
                }}
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 border"
                  style={{
                    backgroundColor: done ? 'rgba(255,255,255,0.22)' : 'var(--surface-card)',
                    borderColor: done ? 'rgba(255,255,255,0.4)' : `color-mix(in srgb, ${h.color} 35%, transparent)`,
                    color: done ? '#FFFFFF' : h.color,
                  }}
                >
                  <CheckCircle2 size={14} />
                </span>
                <div className="min-w-0">
                  <div className={`text-[12px] font-semibold truncate ${done ? 'line-through opacity-95' : ''}`}>
                    {h.label}
                  </div>
                  <div className={`text-[10px] truncate ${done ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                    {h.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Lower Grid: Today's Targets + Continue Watching / Live + PDFs */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-5">
        {/* Today's Targets */}
        <div className="ss-card relative overflow-visible p-5 space-y-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#0D9488] to-transparent opacity-70"
          />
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
            <ProSelect
              value={newTaskSubject}
              onChange={setNewTaskSubject}
              ariaLabel="Subject"
              fullWidth={false}
              align="right"
              className="w-[104px] shrink-0"
              options={snapshot.subjects.map((s) => ({
                value: s.id,
                label: s.shortName,
                color: s.color,
              }))}
            />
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
        <div className="ss-card relative overflow-hidden p-5 space-y-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#2563EB] to-transparent opacity-70"
          />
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
                  const subColor = sub?.color || '#2563EB';
                  const pct = Math.min(
                    99,
                    Math.max(4, Math.round((lec.lastWatchedSeconds / Math.max(1, (lec.durationMinutes || 60) * 60)) * 100))
                  );
                  return (
                    <button
                      key={lec.id}
                      type="button"
                      onClick={() => openLecturePlayer(lec.id)}
                      className="ss-row w-full text-left px-3 py-2.5 flex items-center gap-3 active:scale-[0.985]"
                    >
                      <div
                        className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm"
                        style={{
                          background: `linear-gradient(135deg, ${subColor} 0%, color-mix(in srgb, ${subColor} 72%, #0F172A) 100%)`,
                          boxShadow: `0 4px 10px color-mix(in srgb, ${subColor} 28%, transparent)`,
                        }}
                      >
                        <Play size={14} className="ml-0.5 fill-current" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[13px] font-semibold truncate">{lec.title}</div>
                        <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {sub?.shortName} · Resume {formatSeconds(lec.lastWatchedSeconds)} · {pct}%
                        </div>
                        <div className="ss-watch-track h-1 w-full">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%`, backgroundColor: subColor }}
                          />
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
        <div className="ss-card relative overflow-hidden p-5 space-y-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-5 top-0 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#D97706] to-transparent opacity-70"
          />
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
              Upload DPPs, notes, or PYQs in PDF Library for quick access.
            </p>
          ) : (
            <div className="space-y-1.5">
              {recentPdfs.map((pdf) => {
                const sub = snapshot.subjects.find((s) => s.id === pdf.subjectId);
                const pdfColor = sub?.color || '#D97706';
                const pct =
                  pdf.totalPages > 0
                    ? Math.min(100, Math.max(4, Math.round((pdf.lastReadPage / pdf.totalPages) * 100)))
                    : 0;
                return (
                  <button
                    key={pdf.id}
                    type="button"
                    onClick={() => openPdfReader(pdf.id, pdf.lastReadPage)}
                    className="ss-row w-full text-left px-3 py-2.5 flex items-center gap-3 active:scale-[0.985]"
                  >
                    <div
                      className="w-9 h-9 rounded-xl text-white flex items-center justify-center shrink-0 shadow-sm"
                      style={{
                        background: `linear-gradient(135deg, ${pdfColor} 0%, color-mix(in srgb, ${pdfColor} 72%, #0F172A) 100%)`,
                        boxShadow: `0 4px 10px color-mix(in srgb, ${pdfColor} 28%, transparent)`,
                      }}
                    >
                      <FileText size={15} />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[13px] font-semibold truncate">{pdf.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        Page {pdf.lastReadPage}
                        {pdf.totalPages ? ` / ${pdf.totalPages}` : ''} · {pdf.sourceType}
                      </div>
                      {pct > 0 && (
                        <div className="ss-watch-track h-1 w-full">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%`, backgroundColor: pdfColor }}
                          />
                        </div>
                      )}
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
