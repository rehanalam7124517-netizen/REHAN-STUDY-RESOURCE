import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileText,
  Flame,
  Play,
  Plus,
  Trash2,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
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

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Focused Hero Card */}
      <section className="ss-hero-surface p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs font-medium text-[var(--text-muted)] tabular-nums">
            <span className={isBacklog ? 'text-[var(--tone-warning)] font-semibold' : 'text-[var(--tone-success)] font-semibold'}>
              {isBacklog ? 'Backlog Recovery' : 'On Track'}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {modeSummary.clearSubjectsCount} of {modeSummary.totalSubjectsCount} subjects clear
            </span>
            {isBacklog && (
              <>
                <span aria-hidden="true">·</span>
                <span>~{modeSummary.estimatedBacklogHours} hrs left</span>
              </>
            )}
          </div>

          <h2 className="font-display text-[24px] sm:text-[30px] font-bold tracking-tight leading-[1.18] text-[var(--text-primary)]">
            {isBacklog
              ? `${modeSummary.pendingLectures} lectures and ${modeSummary.pendingPracticeSets} practice sets left.`
              : hasAnyItems
                ? 'All caught up. Keep the momentum.'
                : 'Your JEE 2028 study desk is ready.'}
          </h2>

          <p className="text-[13.5px] sm:text-[14px] text-[var(--text-secondary)] leading-[1.55] max-w-xl">
            {isBacklog
              ? 'New lectures append cleanly to each subject queue without interrupting your recovery order.'
              : 'Track lectures, practice sets, notes, and revision cycles from one clean workspace.'}
          </p>

          {hasAnyItems && (
            <div className="pt-2 space-y-1.5 max-w-md">
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
                <span>Overall syllabus progress</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {overallCompletionPct}% · {completedItems}/{totalItems}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-300"
                  style={{ width: `${overallCompletionPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => openAddLectureWizard()}
            className="ss-btn-primary h-10 px-4 sm:px-5 text-[13px] inline-flex items-center justify-center gap-1.5"
          >
            <Plus size={16} strokeWidth={2.2} /> Add Lecture
          </button>
          <button
            type="button"
            onClick={() => navigate('schedule')}
            className="ss-btn-secondary h-10 px-4 sm:px-5 text-[13px] inline-flex items-center justify-center gap-1.5"
          >
            <CalendarClock size={15} /> Schedule
          </button>
        </div>
      </section>

      {/* Clean KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          {
            label: 'Pending Lectures',
            value: String(modeSummary.pendingLectures),
            sub: `${modeSummary.completedLectures}/${modeSummary.totalLectures} completed`,
            icon: Video,
          },
          {
            label: 'Practice Sets',
            value: String(modeSummary.pendingPracticeSets),
            sub: `${modeSummary.completedPracticeSets}/${modeSummary.totalPracticeSets} solved`,
            icon: ClipboardList,
          },
          {
            label: "Today's Study",
            value: `${(dailyStudyMinutes / 60).toFixed(1)}h`,
            sub: `Target ${snapshot.userSettings?.dailyStudyTargetHours || 8}h · 7d ${weeklyProgress.hours}h`,
            icon: Clock,
          },
          {
            label: 'Current Streak',
            value: `${streak}d`,
            sub: `7d: ${weeklyProgress.lecDone} lec · ${weeklyProgress.psDone} DPP`,
            icon: Flame,
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="ss-card p-4 sm:p-5 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between gap-2 text-[var(--text-muted)]">
                <span className="text-[12px] font-medium truncate">{kpi.label}</span>
                <Icon size={15} strokeWidth={1.75} className="shrink-0 opacity-70" />
              </div>
              <div>
                <div className="font-display text-[28px] sm:text-[32px] font-bold leading-none tracking-tight tabular-nums text-[var(--text-primary)]">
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

      {/* Compact First-Queue Prompt */}
      {!hasAnyItems && (
        <section className="ss-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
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
            className="ss-btn-primary h-9 px-4 text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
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
            <div key={m.subject.id} className="ss-card ss-card-interactive p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: m.subject.color }}
                  />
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
                  <div className="h-1 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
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
                  <div className="h-1 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full opacity-65 transition-all duration-300"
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
            <h3 className="font-display text-[15px] font-semibold">Today&apos;s Targets</h3>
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
                      onClick={() => void updateDailyTask({ ...t, completed: !t.completed })}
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
            <h3 className="font-display text-[15px] font-semibold">Continue Watching</h3>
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
                      <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center shrink-0">
                        <Play size={14} />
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
            <h3 className="font-display text-[15px] font-semibold">Recent PDFs</h3>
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
              {recentPdfs.map((pdf) => (
                <button
                  key={pdf.id}
                  type="button"
                  onClick={() => openPdfReader(pdf.id, pdf.lastReadPage)}
                  className="ss-row w-full text-left px-3 py-2.5 flex items-center gap-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-[var(--surface-card)] border border-[var(--border-hairline)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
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
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
