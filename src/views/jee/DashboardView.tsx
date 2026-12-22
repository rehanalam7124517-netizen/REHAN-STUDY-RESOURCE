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
  Sparkles,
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
    <div className="space-y-6">
      {/* Apple-style Hero Status Card */}
      <div className="ss-card p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full opacity-15 blur-3xl"
          style={{ backgroundColor: isBacklog ? '#FF9500' : '#34C759' }}
        />
        <div className="space-y-2 relative">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              className={`text-[11px] font-bold tracking-wide uppercase px-2.5 py-1 rounded-full ${
                isBacklog
                  ? 'bg-[#FF9500]/12 text-[#CC7700] dark:text-[#FF9F0A]'
                  : 'bg-[#34C759]/12 text-[#248A3D] dark:text-[#30D158]'
              }`}
            >
              {isBacklog ? 'Backlog Mode' : 'Normal Preparation'}
            </span>
            <span className="text-xs font-medium text-[var(--text-muted)]">
              {modeSummary.clearSubjectsCount} of {modeSummary.totalSubjectsCount} subjects clear
            </span>
          </div>
          <h2 className="text-2xl md:text-[28px] font-bold tracking-[-0.03em] leading-tight">
            {isBacklog
              ? `${modeSummary.pendingLectures} lectures & ${modeSummary.pendingPracticeSets} practice sets left`
              : hasAnyItems
                ? 'Backlog Zero achieved. Stay consistent.'
                : 'Your JEE 2028 workspace is ready.'}
          </h2>
          <p className="text-[13.5px] text-[var(--text-muted)] max-w-2xl leading-relaxed">
            {isBacklog
              ? `Estimated workload: ${modeSummary.estimatedBacklogHours} hrs. New lectures append to each subject queue without interrupting older backlog.`
              : 'Attend live lectures, finish daily DPPs, revise formulas, and track weekly performance.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full relative">
          <button
            type="button"
            onClick={() => openAddLectureWizard()}
            className="ss-btn-primary w-full px-5 h-12 text-sm inline-flex items-center justify-center gap-2"
          >
            <Plus size={18} /> Add New Lecture
          </button>
          <button
            type="button"
            onClick={() => navigate('schedule')}
            className="ss-btn-secondary w-full px-5 h-12 text-sm inline-flex items-center justify-center gap-2"
          >
            <CalendarClock size={16} /> View Schedule
          </button>
        </div>
      </div>

      {/* Empty Workspace Clean Prompt (zero pre-filled data) */}
      {!hasAnyItems && (
        <div className="ss-card p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#0071E3]/12 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center mx-auto">
            <Sparkles size={22} />
          </div>
          <div className="space-y-1">
            <h3 className="text-[16px] font-bold tracking-tight">Nothing added yet</h3>
            <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
              Start fresh — tap below to enter your lecture details, paste a YouTube or video link (or pick an offline video file), and choose the subject.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAddLectureWizard()}
            className="ss-btn-primary w-full h-12 text-sm inline-flex items-center justify-center gap-2"
          >
            <Plus size={18} /> Add Your First Lecture
          </button>
        </div>
      )}

      {/* Apple Bento KPI Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="ss-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Pending Lectures</span>
            <span className="w-8 h-8 rounded-[10px] bg-[#0071E3]/12 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center">
              <Video size={16} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight tabular-nums">{modeSummary.pendingLectures}</div>
            <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums mt-0.5">
              {modeSummary.completedLectures} of {modeSummary.totalLectures} completed
            </div>
          </div>
        </div>

        <div className="ss-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Practice Sets</span>
            <span className="w-8 h-8 rounded-[10px] bg-[#AF52DE]/12 text-[#AF52DE] flex items-center justify-center">
              <ClipboardList size={16} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight tabular-nums">
              {modeSummary.pendingPracticeSets}
            </div>
            <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums mt-0.5">
              {modeSummary.completedPracticeSets} of {modeSummary.totalPracticeSets} done
            </div>
          </div>
        </div>

        <div className="ss-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Today&apos;s Study</span>
            <span className="w-8 h-8 rounded-[10px] bg-[#32ADE6]/14 text-[#0A84FF] flex items-center justify-center">
              <Clock size={16} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight tabular-nums">
              {(dailyStudyMinutes / 60).toFixed(1)}h
            </div>
            <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums mt-0.5">
              Goal {snapshot.userSettings?.dailyStudyTargetHours || 8}h · 7d {weeklyProgress.hours}h
            </div>
          </div>
        </div>

        <div className="ss-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[var(--text-muted)]">Study Streak</span>
            <span className="w-8 h-8 rounded-[10px] bg-[#FF9500]/14 text-[#FF9500] flex items-center justify-center">
              <Flame size={16} />
            </span>
          </div>
          <div>
            <div className="text-3xl font-bold tracking-tight tabular-nums">{streak}d</div>
            <div className="text-[11.5px] text-[var(--text-muted)] tabular-nums mt-0.5">
              7d: {weeklyProgress.lecDone} lec · {weeklyProgress.psDone} DPP
            </div>
          </div>
        </div>
      </div>

      {/* Subject-wise Backlog Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold">Subject-Wise Backlog</h3>
          <button
            type="button"
            onClick={() => navigate('analytics')}
            className="text-xs font-semibold text-blue-500 inline-flex items-center gap-1 hover:underline"
          >
            View Analytics <ArrowRight size={13} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {subjectMetrics.map((m) => (
            <div key={m.subject.id} className="ss-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: m.subject.color }}
                  />
                  <span className="text-xs font-bold truncate">{m.subject.name}</span>
                </div>
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    m.isClear
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-amber-500/15 text-amber-500'
                  }`}
                >
                  {m.isClear ? 'CLEAR' : 'BACKLOG'}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <div className="flex justify-between text-[11px] text-[var(--text-muted)] mb-1 tabular-nums">
                    <span>Lectures</span>
                    <span>
                      {m.pendingLectures} pending ({m.lectureProgressPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${m.lectureProgressPct}%`, backgroundColor: m.subject.color }}
                    />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-[var(--text-muted)] mb-1 tabular-nums">
                    <span>Practice</span>
                    <span>
                      {m.pendingPracticeSets} pending ({m.practiceProgressPct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full opacity-75 transition-all"
                      style={{ width: `${m.practiceProgressPct}%`, backgroundColor: m.subject.color }}
                    />
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Lower Grid: Today's Targets + Continue Watching / Live / PDFs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Today's Targets */}
        <div className="ss-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Today&apos;s Targets</h3>
            <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
              {completedTodayCount} / {todayTasks.length}
            </span>
          </div>

          <form onSubmit={(e) => void handleAddDailyTask(e)} className="flex gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder="Add today's target..."
              className="ss-input px-3 h-9 text-xs flex-1 min-w-0"
            />
            <select
              value={newTaskSubject}
              onChange={(e) => setNewTaskSubject(e.target.value)}
              className="ss-input px-2 h-9 text-xs max-w-[92px]"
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

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {todayTasks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] text-center py-6">
                No targets set for today yet. Add lectures, DPPs, or revision goals above.
              </p>
            ) : (
              todayTasks.map((t) => {
                const sub = snapshot.subjects.find((s) => s.id === t.subjectId);
                return (
                  <div
                    key={t.id}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]"
                  >
                    <button
                      type="button"
                      onClick={() => void updateDailyTask({ ...t, completed: !t.completed })}
                      className={`shrink-0 ${
                        t.completed ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      <CheckCircle2 size={18} />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs font-medium truncate ${
                          t.completed ? 'line-through text-[var(--text-muted)]' : ''
                        }`}
                      >
                        {t.title}
                      </div>
                      {sub && (
                        <div className="text-[10px] text-[var(--text-muted)]">{sub.name}</div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => void deleteDailyTask(t.id)}
                      className="text-[11px] text-[var(--text-muted)] hover:text-red-500 px-1"
                      aria-label="Remove"
                    >
                      ×
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Continue Watching + Upcoming Live */}
        <div className="ss-card p-4 space-y-4">
          <div className="space-y-2">
            <h3 className="text-sm font-bold">Continue Watching</h3>
            {continueWatching.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3">
                Start any lecture to resume right where you left off.
              </p>
            ) : (
              continueWatching.map((lec) => {
                const sub = snapshot.subjects.find((s) => s.id === lec.subjectId);
                return (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => openLecturePlayer(lec.id)}
                    className="w-full text-left p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-center gap-3 hover:border-blue-500/40 transition"
                  >
                    <div className="w-9 h-9 rounded-lg bg-blue-600/15 text-blue-500 flex items-center justify-center shrink-0">
                      <Play size={15} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{lec.title}</div>
                      <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {sub?.shortName} · Resume at {formatSeconds(lec.lastWatchedSeconds)}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
            <h3 className="text-sm font-bold">Upcoming Live Lectures</h3>
            {upcomingLive.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-2">
                No live-priority lectures queued right now. Clear a subject queue to prioritize upcoming live sessions.
              </p>
            ) : (
              upcomingLive.map((lec) => (
                <button
                  key={lec.id}
                  type="button"
                  onClick={() => openLecturePlayer(lec.id)}
                  className="w-full text-left p-2.5 rounded-xl bg-rose-500/8 border border-rose-500/20 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{lec.title}</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {formatShortDate(lec.scheduledDate)}
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-rose-500 shrink-0">LIVE</span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Recently Opened PDFs */}
        <div className="ss-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold">Recently Opened PDFs</h3>
            <button
              type="button"
              onClick={() => navigate('pdfs')}
              className="text-xs font-semibold text-blue-500 hover:underline"
            >
              Library
            </button>
          </div>
          {recentPdfs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              Upload modules, DPPs, notes, or PYQs in PDF Library to see quick access here.
            </p>
          ) : (
            <div className="space-y-2">
              {recentPdfs.map((pdf) => (
                <button
                  key={pdf.id}
                  type="button"
                  onClick={() => openPdfReader(pdf.id, pdf.lastReadPage)}
                  className="w-full text-left p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-center gap-3 hover:border-blue-500/40 transition"
                >
                  <div className="w-9 h-9 rounded-lg bg-indigo-500/15 text-indigo-500 flex items-center justify-center shrink-0">
                    <FileText size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold truncate">{pdf.title}</div>
                    <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      Page {pdf.lastReadPage}
                      {pdf.totalPages ? ` / ${pdf.totalPages}` : ''} · {pdf.sourceType}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
