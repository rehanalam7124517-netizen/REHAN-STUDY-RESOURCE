import React, { useMemo, useState } from 'react';
import { CheckCircle2, Plus, RotateCw, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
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
    toast(`Completed! Next revision scheduled in ${nextGap} days.`, 'success');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={(e) => void handleAdd(e)} className="ss-card p-4 space-y-3">
        <div className="text-sm font-bold">Schedule Revision Topic</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <input
            type="text"
            required
            placeholder="Topic or formula set..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="ss-input px-3 h-10 text-xs lg:col-span-2"
          />
          <select
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="ss-input px-3 h-10 text-xs"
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
            className="ss-input px-3 h-10 text-xs"
          />
          <div className="flex gap-2">
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as PriorityLevel)}
              className="ss-input px-2.5 h-10 text-xs flex-1"
            >
              <option value="HIGH">High</option>
              <option value="MEDIUM">Med</option>
              <option value="LOW">Low</option>
            </select>
            <button type="submit" className="ss-btn-primary px-4 h-10 text-xs inline-flex items-center gap-1 shrink-0">
              <Plus size={15} /> Add
            </button>
          </div>
        </div>
      </form>

      <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
        {(['DUE', 'UPCOMING', 'COMPLETED'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`w-full h-10 rounded-[12px] text-xs font-semibold transition ${
              filter === tab
                ? 'bg-[var(--surface-card)] text-[#0071E3] dark:text-[#0A84FF] shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            {tab === 'DUE' ? 'Due' : tab === 'UPCOMING' ? 'Upcoming' : 'Done'}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="ss-card p-10 text-center text-sm text-[var(--text-muted)]">
            No revision tasks in this list.
          </div>
        ) : (
          filtered.map((task) => {
            const sub = snapshot.subjects.find((s) => s.id === task.subjectId);
            return (
              <div
                key={task.id}
                className="ss-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => void updateRevisionTask({ ...task, completed: !task.completed })}
                    className={task.completed ? 'text-emerald-500 mt-0.5' : 'text-[var(--text-muted)] mt-0.5'}
                  >
                    <CheckCircle2 size={20} />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white"
                        style={{ backgroundColor: sub?.color || '#2563EB' }}
                      >
                        {sub?.shortName || 'SUB'}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          task.priority === 'HIGH'
                            ? 'bg-red-500/15 text-red-500'
                            : task.priority === 'MEDIUM'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-slate-500/15 text-[var(--text-muted)]'
                        }`}
                      >
                        {task.priority}
                      </span>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        {formatShortDate(task.dueDate)}
                      </span>
                    </div>
                    <div
                      className={`text-sm font-semibold ${
                        task.completed ? 'line-through text-[var(--text-muted)]' : ''
                      }`}
                    >
                      {task.title}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!task.completed && (
                    <button
                      type="button"
                      onClick={() => void handleScheduleNextCycle(task.id)}
                      className="ss-btn-secondary px-3 h-8 text-xs inline-flex items-center gap-1"
                    >
                      <RotateCw size={13} /> Done &amp; Repeat
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteRevisionTask(task.id)}
                    className="p-2 rounded-lg text-[var(--text-muted)] hover:text-red-500"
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
