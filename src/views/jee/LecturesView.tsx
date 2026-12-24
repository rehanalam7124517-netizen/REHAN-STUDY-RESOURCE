import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HardDrive,
  Play,
  Plus,
  Search,
  Trash2,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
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

  const pendingCount = snapshot.lectures.filter((l) => l.status !== 'COMPLETED').length;
  const doneCount = snapshot.lectures.filter((l) => l.status === 'COMPLETED').length;

  return (
    <div className="space-y-5">
      <PageBanner
        tone="blue"
        icon={Video}
        title="Lecture Queue"
        subtitle="Stay ahead across Physics, Chemistry, and Maths with auto-resuming video playback."
        statValue={String(pendingCount)}
        statLabel="Pending"
        secondaryStatValue={String(doneCount)}
        secondaryStatLabel="Done"
      />

      {/* Unified Responsive Toolbar */}
      <div className="ss-card p-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lectures or chapters..."
            className="ss-input pl-9 pr-3.5 h-10 text-[13px] w-full"
          />
        </div>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="ss-input px-3 h-10 text-[13px] w-full sm:w-44"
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
            className="ss-input px-3 h-10 text-[13px] w-full sm:w-36"
            aria-label="Filter status"
          >
            <option value="ALL">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="COMPLETED">Completed</option>
          </select>

          <button
            type="button"
            onClick={() => openAddLectureWizard(subjectFilter !== 'ALL' ? subjectFilter : undefined)}
            className="col-span-2 sm:col-span-1 ss-btn-primary h-10 px-4 text-[13px] inline-flex items-center justify-center gap-1.5"
          >
            <Plus size={15} strokeWidth={2.2} /> Add Lecture
          </button>
        </div>
      </div>

      {/* Lectures List */}
      <div className="ss-group">
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              No lectures found
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Try adjusting your filters or click &ldquo;Add Lecture&rdquo; to queue a new session.
            </p>
          </div>
        ) : (
          filtered.map((lec) => {
            const sub = snapshot.subjects.find((s) => s.id === lec.subjectId);
            const ch = snapshot.chapters.find((c) => c.id === lec.chapterId);
            const isDone = lec.status === 'COMPLETED';
            return (
              <div
                key={lec.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/50 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span
                    className="w-8 h-8 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 shadow-sm mt-0.5"
                    style={{ backgroundColor: sub?.color || '#2563EB' }}
                  >
                    {(sub?.shortName || 'L')[0]}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void updateLecture({
                        ...lec,
                        status: isDone ? 'PENDING' : 'COMPLETED',
                        actualStudyDate: isDone ? lec.actualStudyDate : getTodayStr(),
                      })
                    }
                    className={`mt-1.5 shrink-0 transition-colors ${
                      isDone
                        ? 'text-[var(--tone-success)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                    title="Toggle completion"
                    aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                  >
                    <CheckCircle2 size={20} />
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div
                      className={`text-[14.5px] font-semibold truncate ${
                        isDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {lec.title}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] tabular-nums">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: sub?.color || '#1D4ED8' }}
                        />
                        {sub?.name || 'Subject'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Queue #{lec.queueOrder}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ch?.title || 'Chapter'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatShortDate(lec.scheduledDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{lec.durationMinutes} min</span>
                      {lec.isLivePriority && !isDone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[var(--tone-danger)]">Live priority</span>
                        </>
                      )}
                      {lec.lastWatchedSeconds > 0 && !isDone && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-[var(--accent-text)]">
                            {formatSeconds(lec.lastWatchedSeconds)} watched
                          </span>
                        </>
                      )}
                      {lec.videoSourceType === 'LOCAL_VIDEO' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-[var(--tone-success)] font-medium">
                            <HardDrive size={11} /> Offline
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
                  <button
                    type="button"
                    onClick={() => openLecturePlayer(lec.id)}
                    className="ss-btn-primary flex-1 sm:flex-none px-4 h-10 sm:h-9 text-xs inline-flex items-center justify-center gap-1.5"
                  >
                    <Play size={13} /> {lec.lastWatchedSeconds > 0 ? 'Resume' : 'Play'}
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
                    className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--tone-danger)]"
                    aria-label="Delete lecture"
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
