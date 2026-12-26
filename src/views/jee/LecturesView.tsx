import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HardDrive,
  Play,
  Plus,
  Search,
  Share2,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { SharedLibraryPanel } from '../../components/jee/SharedLibraryPanel';
import { formatSeconds, formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import {
  clearAllLecturesAndPracticeSets,
  deleteLecture,
  updateLecture,
} from '../../services/jeeStore';
import { sortLectureQueue } from '../../services/backlogEngine';
import { isSafeHttpUrl, publishLectureToShared } from '../../services/sharedLibraryService';
import type { Lecture, LectureStatus } from '../../types/jee';

export const LecturesView: React.FC = () => {
  const { user, snapshot, openLecturePlayer, openAddLectureWizard, requestConfirm, toast } = useApp();
  const [viewMode, setViewMode] = useState<'MINE' | 'SHARED'>('MINE');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LectureStatus>('ALL');
  const [search, setSearch] = useState('');
  const [sharingId, setSharingId] = useState<string | null>(null);

  const handleShareLecture = async (lec: Lecture) => {
    if (!lec.youtubeUrl || !isSafeHttpUrl(lec.youtubeUrl)) {
      toast('Add a YouTube or http(s) link first to share this lecture.', 'info');
      return;
    }
    setSharingId(lec.id);
    try {
      const ch = snapshot.chapters.find((c) => c.id === lec.chapterId)?.title;
      await publishLectureToShared(lec, ch);
      toast('Shared with all users in Shared Library!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not share lecture.', 'error');
    } finally {
      setSharingId(null);
    }
  };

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

      {/* Full-width My Queue / Shared Library toggle */}
      <div className="ss-segment grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setViewMode('MINE')}
          className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'MINE' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <Video size={14} /> My Queue ({snapshot.lectures.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('SHARED')}
          className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'SHARED' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <Users size={14} /> Shared Library
        </button>
      </div>

      {viewMode === 'SHARED' ? (
        <SharedLibraryPanel itemType="LECTURE" />
      ) : (
        <>
      {/* Unified Responsive Toolbar */}
      <div className="ss-card relative overflow-hidden p-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#0D9488]"
        />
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

        <div className="flex items-center gap-1.5 w-full lg:w-auto lg:flex-1 lg:max-w-xl">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="ss-input px-2.5 h-9 text-[12px] flex-1 min-w-0"
            aria-label="Filter subject"
          >
            <option value="ALL">Subjects</option>
            {snapshot.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | LectureStatus)}
            className="ss-input px-2.5 h-9 text-[12px] flex-1 min-w-0"
            aria-label="Filter status"
          >
            <option value="ALL">Status</option>
            <option value="PENDING">Pending</option>
            <option value="IN_PROGRESS">Progress</option>
            <option value="COMPLETED">Done</option>
          </select>

          <button
            type="button"
            onClick={() => openAddLectureWizard(subjectFilter !== 'ALL' ? subjectFilter : undefined)}
            className="ss-btn-primary h-9 px-3 text-[12px] flex-1 min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Plus size={14} strokeWidth={2.2} className="shrink-0" /> <span className="truncate">Add</span>
          </button>
          {snapshot.lectures.length > 0 && (
            <button
              type="button"
              onClick={() =>
                requestConfirm({
                  title: 'Remove All Lectures & Practice Sets?',
                  message: `This will remove all ${snapshot.lectures.length} lecture(s) and ${snapshot.practiceSets.length} practice set(s). You can upload fresh ones anytime.`,
                  confirmLabel: 'Remove All',
                  danger: true,
                  onConfirm: async () => {
                    await clearAllLecturesAndPracticeSets();
                    toast('All lectures and practice sets removed.', 'info');
                  },
                })
              }
              className="h-9 px-3 rounded-full bg-[var(--tone-danger-soft)] text-[var(--tone-danger)] hover:bg-[var(--tone-danger)] hover:text-white text-[12px] font-semibold flex-1 min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap transition"
            >
              <Trash2 size={13} className="shrink-0" /> <span className="truncate">Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Lectures List */}
      <div className="ss-group relative">
        <div
          data-ss-ribbon="true"
          aria-hidden="true"
          className="pointer-events-none h-[2.5px] w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488] opacity-80"
        />
        {filtered.length === 0 ? (
          <div className="relative overflow-hidden p-10 sm:p-12 text-center space-y-2.5">
            <svg viewBox="0 0 120 80" className="mx-auto w-28 h-20 opacity-95" aria-hidden="true">
              <circle cx="60" cy="40" r="30" fill="var(--hue-blue-bg)" className="ss-pulse-soft" />
              <ellipse cx="60" cy="40" rx="46" ry="15" fill="none" stroke="#2563EB" strokeWidth="1.2" strokeDasharray="4 4" transform="rotate(-14 60 40)" className="ss-spin-slow" />
              <circle cx="60" cy="40" r="18" fill="#2563EB" />
              <polygon points="56,32 70,40 56,48" fill="white" />
              <path fill="#F59E0B" className="ss-twinkle" d="M98 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
              <circle cx="20" cy="54" r="3.5" fill="#0D9488" className="ss-spark-drift" />
              <circle cx="102" cy="58" r="3" fill="#7C3AED" className="ss-spark-drift" />
            </svg>
            <p className="font-display text-[15px] font-bold text-[var(--text-primary)]">
              No lectures found
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              Try adjusting your filters or tap &ldquo;Add&rdquo; above to queue your next lecture.
            </p>
          </div>
        ) : (
          filtered.map((lec) => {
            const sub = snapshot.subjects.find((s) => s.id === lec.subjectId);
            const ch = snapshot.chapters.find((c) => c.id === lec.chapterId);
            const isDone = lec.status === 'COMPLETED';
            const subColor = sub?.color || '#2563EB';
            return (
              <div
                key={lec.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/55 transition-colors"
                style={
                  lec.isLivePriority && !isDone
                    ? {
                        background: `linear-gradient(90deg, color-mix(in srgb, #E11D48 6%, transparent) 0%, transparent 55%)`,
                      }
                    : undefined
                }
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <span
                    className="w-8.5 h-8.5 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ring-2 ring-white/40 dark:ring-white/15"
                    style={{
                      backgroundColor: subColor,
                      boxShadow: isDone ? undefined : `0 4px 12px color-mix(in srgb, ${subColor} 35%, transparent)`,
                    }}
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
                  {lec.youtubeUrl && isSafeHttpUrl(lec.youtubeUrl) && (
                    <button
                      type="button"
                      disabled={sharingId === lec.id || !user}
                      onClick={() => void handleShareLecture(lec)}
                      className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--accent-text)] disabled:opacity-40"
                      aria-label="Share lecture with all users"
                      title={user ? 'Share with all users' : 'Sign in to share'}
                    >
                      <Share2 size={15} />
                    </button>
                  )}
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
        </>
      )}
    </div>
  );
};
