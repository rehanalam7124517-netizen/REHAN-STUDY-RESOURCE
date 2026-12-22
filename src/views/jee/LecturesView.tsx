import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HardDrive,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatSeconds, formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import { deleteLecture, updateLecture } from '../../services/jeeStore';
import { sortLectureQueue } from '../../services/backlogEngine';
import type { LectureStatus } from '../../types/jee';

export const LecturesView: React.FC = () => {
  const { snapshot, openLecturePlayer, openAddLectureWizard, requestConfirm, toast } = useApp();
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LectureStatus>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortLectureQueue(snapshot.lectures).filter((l) => {
      if (subjectFilter !== 'ALL' && l.subjectId !== subjectFilter) return false;
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (q) {
        const ch = snapshot.chapters.find((c) => c.id === l.chapterId)?.title || '';
        if (!`${l.title} ${ch}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [snapshot.lectures, snapshot.chapters, subjectFilter, statusFilter, search]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="ss-card p-4 flex flex-col gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full">
          <div className="relative sm:col-span-1">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lectures or chapters..."
              className="ss-input pl-9 pr-3 h-11 text-sm w-full"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="ss-input px-3 h-11 text-sm w-full"
            aria-label="Filter subject"
          >
            <option value="ALL">All Subjects</option>
            {snapshot.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | LectureStatus)}
            className="ss-input px-3 h-11 text-sm w-full"
            aria-label="Filter status"
          >
            <option value="ALL">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => openAddLectureWizard(subjectFilter !== 'ALL' ? subjectFilter : undefined)}
          className="ss-btn-primary w-full px-5 h-12 text-sm inline-flex items-center justify-center gap-2"
        >
          <Plus size={18} /> Add New Lecture
        </button>
      </div>

      {/* Lectures List */}
      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="ss-card p-10 text-center text-sm text-[var(--text-muted)]">
            No lectures match your filters. Click &ldquo;Add Lecture&rdquo; to add one to a subject queue.
          </div>
        ) : (
          filtered.map((lec) => {
            const sub = snapshot.subjects.find((s) => s.id === lec.subjectId);
            const ch = snapshot.chapters.find((c) => c.id === lec.chapterId);
            return (
              <div
                key={lec.id}
                className="ss-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() =>
                      void updateLecture({
                        ...lec,
                        status: lec.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED',
                        actualStudyDate: lec.status === 'COMPLETED' ? lec.actualStudyDate : getTodayStr(),
                      })
                    }
                    className={`mt-0.5 shrink-0 ${
                      lec.status === 'COMPLETED' ? 'text-emerald-500' : 'text-[var(--text-muted)]'
                    }`}
                    title="Toggle completion"
                  >
                    <CheckCircle2 size={20} />
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white"
                        style={{ backgroundColor: sub?.color || '#2563EB' }}
                      >
                        {sub?.shortName || 'SUB'}
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                        Q#{lec.queueOrder}
                      </span>
                      {lec.isLivePriority && lec.status !== 'COMPLETED' && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-500">
                          LIVE
                        </span>
                      )}
                      {lec.lastWatchedSeconds > 0 && lec.status !== 'COMPLETED' && (
                        <span className="text-[10px] font-semibold text-blue-500 tabular-nums">
                          {formatSeconds(lec.lastWatchedSeconds)} watched
                        </span>
                      )}
                      {lec.videoSourceType === 'LOCAL_VIDEO' && (
                        <span className="text-[10px] font-semibold text-[#34C759] inline-flex items-center gap-0.5">
                          <HardDrive size={10} /> Offline
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-sm font-semibold truncate ${
                        lec.status === 'COMPLETED' ? 'line-through text-[var(--text-muted)]' : ''
                      }`}
                    >
                      {lec.title}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {ch?.title || 'Chapter'} · {formatShortDate(lec.scheduledDate)} · {lec.durationMinutes} min
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openLecturePlayer(lec.id)}
                    className="ss-btn-primary px-3.5 h-9 text-xs inline-flex items-center gap-1.5"
                  >
                    <Play size={14} /> {lec.lastWatchedSeconds > 0 ? 'Resume' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      requestConfirm({
                        title: 'Delete Lecture?',
                        message: `Remove "${lec.title}" from your queue?`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: async () => {
                          await deleteLecture(lec.id);
                          toast('Lecture removed.', 'info');
                        },
                      })
                    }
                    className="p-2 rounded-xl text-[var(--text-muted)] hover:text-red-500 hover:bg-red-500/10"
                    aria-label="Delete lecture"
                  >
                    <Trash2 size={16} />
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
