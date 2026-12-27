import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Plus, RotateCw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { addDays, formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import {
  addRevisionTask,
  deleteRevisionTask,
  updateRevisionTask,
} from '../../services/jeeStore';
import type { PriorityLevel } from '../../types/jee';

export const RevisionView: React.FC = () => {
  const { snapshot, toast } = useApp();
  const today = getTodayStr();
  const [filter, setFilter] = useState<'DUE' | 'UPCOMING' | 'COMPLETED'>('DUE');

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(snapshot.subjects[0]?.id || 'sub_physics');
  const [dueDate, setDueDate] = useState(today);
  const [priority, setPriority] = useState<PriorityLevel>('HIGH');

  const filtered = useMemo(() => {
    return snapshot.revisionTasks
      .filter((r) => {
        if (filter === 'COMPLETED') return r.completed;
        if (filter === 'DUE') return !r.completed && r.dueDate <= today;
        return !r.completed && r.dueDate > today;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [snapshot.revisionTasks, filter, today]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addRevisionTask({
      subjectId,
      title: title.trim(),
      dueDate,
      priority,
    });
    setTitle('');
    toast('Revision task scheduled.', 'success');
  };

  const handleScheduleNextCycle = async (taskId: string) => {
    const task = snapshot.revisionTasks.find((r) => r.id === taskId);
    if (!task) return;
    await updateRevisionTask({ ...task, completed: true });
    const nextGap = task.cycleCount === 1 ? 3 : task.cycleCount === 2 ? 7 : 14;
    await addRevisionTask({
      subjectId: task.subjectId,
      chapterId: task.chapterId,
      noteId: task.noteId,
      title: task.title,
      dueDate: addDays(today, nextGap),
      priority: task.priority,
    });
    try {
      void confetti({
        particleCount: 40,
        spread: 58,
        origin: { y: 0.72 },
        colors: ['#4338CA', '#7C3AED', '#0D9488', '#F59E0B', '#EC4899'],
      });
    } catch {
      // ignore
    }
    toast(`Completed! Next revision scheduled in ${nextGap} days.`, 'success');
  };

  const dueCount = snapshot.revisionTasks.filter((r) => !r.completed && r.dueDate <= today).length;
  const doneCount = snapshot.revisionTasks.filter((r) => r.completed).length;

  return (
    <div className="space-y-5">
      <PageBanner
        tone="indigo"
        icon={RotateCw}
        title="Spaced Revision"
        subtitle="Lock in tough concepts using repeating 1, 3, 7, and 14-day revision cycles."
        statValue={String(dueCount)}
        statLabel="Due now"
        secondaryStatValue={String(doneCount)}
        secondaryStatLabel="Revised"
      />
      <form onSubmit={(e) => void handleAdd(e)} className="ss-card relative overflow-visible p-5 space-y-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#0D9488]"
        />
        <div className="font-display text-[15px] font-semibold">Schedule Revision Topic</div>
        <div className="flex flex-col lg:flex-row gap-2 w-full">
          <input
            type="text"
            required
            placeholder="Topic or formula set..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="ss-input px-3 h-9 text-[12.5px] w-full lg:flex-1 min-w-0"
          />
          <div className="grid grid-cols-2 sm:grid-cols-[1.25fr_1fr_0.9fr_auto] gap-2 w-full lg:w-[500px] shrink-0">
            <ProSelect
              value={subjectId}
              onChange={setSubjectId}
              ariaLabel="Subject"
              options={snapshot.subjects.map((s) => ({
                value: s.id,
                label: s.shortName,
                color: s.color,
              }))}
            />
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="ss-input px-2 h-9.5 text-[11.5px] w-full min-w-0"
              aria-label="Due date"
            />
            <ProSelect
              value={priority}
              onChange={(v) => setPriority(v as PriorityLevel)}
              ariaLabel="Priority"
              options={[
                { value: 'HIGH', label: 'High', color: '#E11D48' },
                { value: 'MEDIUM', label: 'Medium', color: '#D97706' },
                { value: 'LOW', label: 'Low', color: '#0D9488' },
              ]}
            />
            <button
              type="submit"
              className="ss-btn-primary h-9 px-2 text-[12px] w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Plus size={14} className="shrink-0" /> <span>Add</span>
            </button>
          </div>
        </div>
      </form>

      <div className="ss-segment grid grid-cols-3 gap-1 w-full">
        {(['DUE', 'UPCOMING', 'COMPLETED'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`ss-segment-btn w-full h-9 text-xs font-semibold ${
              filter === tab ? 'ss-segment-btn-active' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {tab === 'DUE' ? 'Due' : tab === 'UPCOMING' ? 'Upcoming' : 'Done'}
          </button>
        ))}
      </div>

      <div className="ss-group relative">
        <div
          data-ss-ribbon="true"
          aria-hidden="true"
          className="pointer-events-none h-[2.5px] w-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#0D9488] opacity-80"
        />
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2 relative overflow-hidden">
            <svg viewBox="0 0 120 74" className="w-24 h-16 mx-auto opacity-95" aria-hidden="true">
              <defs>
                <linearGradient id="revEmptyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.08" />
                </linearGradient>
              </defs>
              <ellipse cx="60" cy="39" rx="44" ry="26" fill="url(#revEmptyGrad)" className="ss-pulse-soft" />
              <g className="ss-spin-slow">
                <path d="M40 37 A20 20 0 0 1 76 26" fill="none" stroke="#4F46E5" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M77 19 L77 27 L69 26" fill="none" stroke="#4F46E5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M80 39 A20 20 0 0 1 44 50" fill="none" stroke="#7C3AED" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M43 57 L43 49 L51 50" fill="none" stroke="#7C3AED" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <circle cx="60" cy="38" r="5" fill="#10B981" opacity="0.9" />
              <path d="M92 17 L94 21 L98 23 L94 25 L92 29 L90 25 L86 23 L90 21 Z" fill="#F59E0B" className="ss-twinkle" />
              <circle cx="26" cy="49" r="2.6" fill="#EC4899" opacity="0.75" className="ss-spark-drift" />
            </svg>
            <p className="font-display text-sm font-semibold">All caught up here</p>
            <p className="text-xs text-[var(--text-muted)]">
              No revision tasks in this view. Schedule a topic above to build your 1-3-7-14 cycle.
            </p>
          </div>
        ) : (
          filtered.map((task) => {
            const sub = snapshot.subjects.find((s) => s.id === task.subjectId);
            const subColor = sub?.color || '#4F46E5';
            return (
              <div
                key={task.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/55 transition-colors"
                style={
                  !task.completed && task.priority === 'HIGH'
                    ? {
                        background:
                          'linear-gradient(90deg, color-mix(in srgb, #E11D48 6%, transparent) 0%, transparent 55%)',
                      }
                    : undefined
                }
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className="w-8.5 h-8.5 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ring-2 ring-white/40 dark:ring-white/15"
                    style={{
                      backgroundColor: subColor,
                      boxShadow: task.completed
                        ? undefined
                        : `0 4px 12px color-mix(in srgb, ${subColor} 35%, transparent)`,
                    }}
                  >
                    {(sub?.shortName || 'R')[0]}
                  </span>
                  <button
                    type="button"
                    onClick={() => void updateRevisionTask({ ...task, completed: !task.completed })}
                    className={`mt-1.5 shrink-0 transition-colors ${
                      task.completed
                        ? 'text-[var(--tone-success)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    <CheckCircle2 size={20} />
                  </button>
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className={`text-[14.5px] font-semibold ${
                        task.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: sub?.color || '#1D4ED8' }}
                        />
                        {sub?.name || 'Subject'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          task.priority === 'HIGH'
                            ? 'text-[var(--tone-danger)] font-semibold'
                            : task.priority === 'MEDIUM'
                              ? 'text-[var(--tone-warning)] font-medium'
                              : ''
                        }
                      >
                        {task.priority.charAt(0) + task.priority.slice(1).toLowerCase()} priority
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortDate(task.dueDate)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
                  {!task.completed && (
                    <button
                      type="button"
                      onClick={() => void handleScheduleNextCycle(task.id)}
                      className="ss-btn-secondary flex-1 sm:flex-none px-4 h-10 sm:h-8 text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      <RotateCw size={12} /> Done &amp; Repeat
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteRevisionTask(task.id)}
                    className="ss-icon-btn w-8 h-8 flex items-center justify-center hover:text-[var(--tone-danger)]"
                    aria-label="Delete revision task"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
