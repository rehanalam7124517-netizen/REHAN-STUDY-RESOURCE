import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Plus, RotateCw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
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
      <form onSubmit={(e) => void handleAdd(e)} className="ss-card p-5 space-y-3">
        <div className="font-display text-[15px] font-semibold">Schedule Revision Topic</div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2.5">
          <input
            type="text"
            required
            placeholder="Topic or formula set..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="ss-input px-3.5 h-10 text-[13px] lg:col-span-5"
          />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="ss-input px-3 h-10 text-[13px] lg:col-span-2"
          >
            {snapshot.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="ss-input px-3 h-10 text-xs lg:col-span-2"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as PriorityLevel)}
            className="ss-input px-3 h-10 text-[13px] lg:col-span-1"
          >
            <option value="HIGH">High</option>
            <option value="MEDIUM">Med</option>
            <option value="LOW">Low</option>
          </select>
          <button
            type="submit"
            className="ss-btn-primary h-10 px-4 text-xs inline-flex items-center justify-center gap-1.5 lg:col-span-2"
          >
            <Plus size={15} /> Add
          </button>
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

      <div className="ss-group">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[var(--text-muted)]">
            No revision tasks in this view.
          </div>
        ) : (
          filtered.map((task) => {
            const sub = snapshot.subjects.find((s) => s.id === task.subjectId);
            return (
              <div
                key={task.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/50 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-sm mt-0.5"
                    style={{ backgroundColor: sub?.color || '#4F46E5' }}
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
