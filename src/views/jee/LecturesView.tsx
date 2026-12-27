import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HardDrive,
  LayoutGrid,
  List,
  Monitor,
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
import { ProSelect } from '../../components/jee/ProSelect';
import { DesktopFitFrame } from '../../components/jee/DesktopFitFrame';
import { SharedLibraryPanel } from '../../components/jee/SharedLibraryPanel';
import { extractYouTubeVideoId, formatSeconds, formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import { useLecturesDesktopMode } from '../../hooks/useLecturesDesktopMode';
import {
  clearAllLecturesAndPracticeSets,
  deleteLecture,
  updateLecture,
} from '../../services/jeeStore';
import { sortLectureQueue } from '../../services/backlogEngine';
import { isSafeHttpUrl, publishLectureToShared } from '../../services/sharedLibraryService';
import type { Lecture, LectureStatus } from '../../types/jee';

const LAYOUT_STORAGE_KEY = 'ss_lectures_queue_layout';

function readInitialLayout(): 'grid' | 'list' {
  if (typeof window === 'undefined') return 'grid';
  try {
    const saved = window.localStorage.getItem(LAYOUT_STORAGE_KEY);
    if (saved === 'list' || saved === 'grid') return saved;
  } catch {
    // ignore storage errors
  }
  return 'grid';
}

function formatDurationBadge(minutes: number): string {
  const m = Math.max(0, Math.round(minutes || 0));
  if (m >= 60) {
    const hrs = Math.floor(m / 60);
    const rem = m % 60;
    return rem ? `${hrs}h ${rem}m` : `${hrs}h`;
  }
  return `${m}m`;
}

export const LecturesView: React.FC = () => {
  const { user, snapshot, openLecturePlayer, openAddLectureWizard, requestConfirm, toast } = useApp();
  const { desktopMode, toggleDesktopMode } = useLecturesDesktopMode();
  const [viewMode, setViewMode] = useState<'MINE' | 'SHARED'>('MINE');
  const [queueLayout, setQueueLayout] = useState<'grid' | 'list'>(readInitialLayout);
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | LectureStatus>('ALL');
  const [search, setSearch] = useState('');
  const [sharingId, setSharingId] = useState<string | null>(null);
  const [failedThumbs, setFailedThumbs] = useState<Record<string, boolean>>({});

  const changeQueueLayout = (next: 'grid' | 'list') => {
    setQueueLayout(next);
    try {
      window.localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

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

  const subjectById = useMemo(
    () => new Map(snapshot.subjects.map((s) => [s.id, s])),
    [snapshot.subjects]
  );
  const chapterById = useMemo(
    () => new Map(snapshot.chapters.map((c) => [c.id, c])),
    [snapshot.chapters]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortLectureQueue(snapshot.lectures).filter((l) => {
      if (subjectFilter !== 'ALL' && l.subjectId !== subjectFilter) return false;
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (q) {
        const ch = chapterById.get(l.chapterId)?.title || '';
        if (!`${l.title} ${ch}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [snapshot.lectures, chapterById, subjectFilter, statusFilter, search]);

  const pendingCount = snapshot.lectures.filter((l) => l.status !== 'COMPLETED').length;
  const doneCount = snapshot.lectures.filter((l) => l.status === 'COMPLETED').length;

  const isWideCanvas = desktopMode;

  return (
    <div className="-mx-1 sm:-mx-1.5 lg:-mx-2.5 px-1 sm:px-1.5 lg:px-2.5 w-full space-y-3.5">
      {/* Queue Switcher Bar with Desktop Mode toggle — always normal comfortable touch size */}
      <div className="flex items-center gap-2">
        <div className="ss-segment flex-1 grid grid-cols-2 gap-1 shadow-sm">
          <button
            type="button"
            onClick={() => setViewMode('MINE')}
            className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
              viewMode === 'MINE' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
            }`}
          >
            <Video size={14} /> My Queue ({snapshot.lectures.length})
          </button>
          <button
            type="button"
            onClick={() => setViewMode('SHARED')}
            className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
              viewMode === 'SHARED' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
            }`}
          >
            <Users size={14} /> Shared Library
          </button>
        </div>

        <button
          type="button"
          onClick={toggleDesktopMode}
          title={desktopMode ? 'Switch back to responsive view' : 'Fit Desktop Mode layout inside mobile screen'}
          className={`lg:hidden h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition border ${
            desktopMode
              ? 'ss-active-pill border-transparent'
              : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] shadow-sm'
          }`}
        >
          <Monitor size={14} />
          <span>{desktopMode ? 'Desktop On' : 'Desktop'}</span>
        </button>
      </div>

      {/* DesktopFitFrame scales the full desktop layout down to fit 100% inside mobile screen width */}
      <DesktopFitFrame active={isWideCanvas} virtualWidth={960}>
        <div className="w-full space-y-4">
          <PageBanner
            tone="blue"
            icon={Video}
            title="Lecture Queue"
            subtitle="Stay ahead across Physics, Chemistry, and Maths with auto-resuming video playback."
            statValue={String(pendingCount)}
            statLabel="Pending"
            secondaryStatValue={String(doneCount)}
            secondaryStatLabel="Done"
            forceRow={isWideCanvas}
          />

          {viewMode === 'SHARED' ? (
            <SharedLibraryPanel itemType="LECTURE" />
          ) : (
            <>
            {/* Wide Full-Width Desktop Toolbar — no artificial max-width cap */}
            <div
              className={`ss-card relative overflow-visible p-3 sm:px-4 sm:py-3.5 flex gap-2.5 ${
                isWideCanvas ? 'flex-row items-center' : 'flex-col md:flex-row md:items-center'
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-[#0D9488]"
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
                  className="ss-input pl-9 pr-3.5 h-9 text-[13px] w-full"
                />
              </div>

              <div
                className={`flex items-center gap-2 ${
                  isWideCanvas ? 'shrink-0' : 'w-full md:w-auto flex-wrap sm:flex-nowrap'
                }`}
              >
                <ProSelect
                  value={subjectFilter}
                  onChange={setSubjectFilter}
                  ariaLabel="Filter subject"
                  fullWidth={false}
                  className={isWideCanvas ? 'w-[180px]' : 'flex-1 sm:flex-none sm:w-[178px] min-w-[138px]'}
                  options={[
                    { value: 'ALL', label: 'All Subjects', badge: snapshot.lectures.length },
                    ...snapshot.subjects.map((s) => ({
                      value: s.id,
                      label: s.name,
                      color: s.color,
                      badge: snapshot.lectures.filter((l) => l.subjectId === s.id).length,
                    })),
                  ]}
                />

                <ProSelect
                  value={statusFilter}
                  onChange={(v) => setStatusFilter(v as 'ALL' | LectureStatus)}
                  ariaLabel="Filter status"
                  fullWidth={false}
                  className={isWideCanvas ? 'w-[144px]' : 'flex-1 sm:flex-none sm:w-[142px] min-w-[118px]'}
                  options={[
                    { value: 'ALL', label: 'All Status' },
                    { value: 'PENDING', label: 'Pending', color: '#D97706' },
                    { value: 'IN_PROGRESS', label: 'In Progress', color: '#2563EB' },
                    { value: 'COMPLETED', label: 'Done', color: '#059669' },
                  ]}
                />

                {/* Grid / List View Switch */}
                <div className="inline-flex items-center p-0.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] shrink-0">
                  <button
                    type="button"
                    onClick={() => changeQueueLayout('grid')}
                    aria-label="Grid card view"
                    title="Grid view"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                      queueLayout === 'grid'
                        ? 'bg-[var(--surface-card)] text-[#1D4ED8] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <LayoutGrid size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => changeQueueLayout('list')}
                    aria-label="Wide list view"
                    title="List view"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition ${
                      queueLayout === 'list'
                        ? 'bg-[var(--surface-card)] text-[#1D4ED8] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <List size={14} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => openAddLectureWizard(subjectFilter !== 'ALL' ? subjectFilter : undefined)}
                  className="ss-btn-primary h-9 px-3.5 text-[12px] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus size={14} strokeWidth={2.2} className="shrink-0" />
                  <span>Add Lecture</span>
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
                    className="h-9 px-3 rounded-full bg-[var(--tone-danger-soft)] text-[var(--tone-danger)] hover:bg-[var(--tone-danger)] hover:text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition"
                  >
                    <Trash2 size={13} className="shrink-0" />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>

            {/* Lectures Queue: Empty State, Wide Desktop Grid, or Wide Horizontal List */}
            {filtered.length === 0 ? (
              <div className="ss-group relative">
                <div
                  data-ss-ribbon="true"
                  aria-hidden="true"
                  className="pointer-events-none h-[2.5px] w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488] opacity-80"
                />
                <div className="relative overflow-hidden p-10 sm:p-12 text-center space-y-2.5">
                  <svg viewBox="0 0 120 80" className="mx-auto w-28 h-20 opacity-95" aria-hidden="true">
                    <circle cx="60" cy="40" r="30" fill="var(--hue-blue-bg)" className="ss-pulse-soft" />
                    <ellipse
                      cx="60"
                      cy="40"
                      rx="46"
                      ry="15"
                      fill="none"
                      stroke="#2563EB"
                      strokeWidth="1.2"
                      strokeDasharray="4 4"
                      transform="rotate(-14 60 40)"
                      className="ss-spin-slow"
                    />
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
                    Try adjusting your filters or tap &ldquo;Add Lecture&rdquo; above to queue your next lecture.
                  </p>
                </div>
              </div>
            ) : queueLayout === 'grid' ? (
              <div className="grid grid-cols-1 gap-4">
                {filtered.map((lec) => {
                  const sub = subjectById.get(lec.subjectId);
                  const ch = chapterById.get(lec.chapterId);
                  const isDone = lec.status === 'COMPLETED';
                  const subColor = sub?.color || '#2563EB';
                  const ytId = lec.youtubeUrl ? extractYouTubeVideoId(lec.youtubeUrl) : null;
                  const thumbUrl = ytId && !failedThumbs[lec.id] ? `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg` : null;
                  const totalSecs = Math.max(1, (lec.durationMinutes || 0) * 60);
                  const watchPct = isDone
                    ? 100
                    : lec.lastWatchedSeconds > 0
                      ? Math.min(99, Math.max(3, Math.round((lec.lastWatchedSeconds / totalSecs) * 100)))
                      : 0;

                  return (
                    <article
                      key={lec.id}
                      className="ss-card ss-card-interactive relative overflow-hidden flex flex-col min-w-0"
                    >
                      {/* Subject-tinted luminous top accent stripe */}
                      <div
                        aria-hidden="true"
                        className="h-[3.5px] w-full shrink-0"
                        style={{
                          background: `linear-gradient(90deg, ${subColor} 0%, #4F46E5 52%, #0D9488 100%)`,
                        }}
                      />

                      {/* Full-Wide 16:9 YouTube Desktop Thumbnail */}
                      <button
                        type="button"
                        onClick={() => openLecturePlayer(lec.id)}
                        aria-label={`Play ${lec.title}`}
                        className="group relative w-full aspect-video overflow-hidden shrink-0 text-left"
                        style={{
                          background: `linear-gradient(135deg, ${subColor} 0%, color-mix(in srgb, ${subColor} 52%, #0F172A) 100%)`,
                        }}
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={lec.title}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() => setFailedThumbs((prev) => ({ ...prev, [lec.id]: true }))}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="relative w-full h-full flex flex-col items-center justify-center text-white/95 gap-1.5 overflow-hidden">
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 240 140"
                              className="absolute inset-0 w-full h-full opacity-[0.2]"
                            >
                              <circle cx="120" cy="70" r="46" fill="none" stroke="white" strokeWidth="1.2" strokeDasharray="5 6" />
                              <ellipse cx="120" cy="70" rx="82" ry="24" fill="none" stroke="white" strokeWidth="1" transform="rotate(-14 120 70)" />
                              <ellipse cx="120" cy="70" rx="82" ry="24" fill="none" stroke="white" strokeWidth="1" transform="rotate(18 120 70)" />
                            </svg>
                            <span className="relative font-display text-3xl font-extrabold tracking-tight leading-none">
                              {sub?.shortName || 'LEC'}
                            </span>
                            <span className="relative text-xs font-medium opacity-85">Queue #{lec.queueOrder}</span>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/18 to-black/10 flex items-center justify-center">
                          <span
                            className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-white/60 ring-4 ring-white/15 flex items-center justify-center text-white shadow-2xl transition-transform duration-150 group-hover:scale-110 ${
                              isDone ? 'bg-teal-600/88' : 'bg-black/62'
                            }`}
                          >
                            {isDone ? <CheckCircle2 size={24} /> : <Play size={22} className="ml-0.5 fill-current" />}
                          </span>
                        </div>

                        {/* Top corners: Queue index & Live Priority */}
                        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                          <div className="flex items-center gap-1.5">
                            {lec.isLivePriority && !isDone && (
                              <span className="px-2 py-0.5 rounded-md bg-[#DC2626]/92 text-white text-[10.5px] font-semibold leading-none shadow-sm">
                                Live Priority
                              </span>
                            )}
                            {isDone && (
                              <span className="px-2 py-0.5 rounded-md bg-teal-600/92 text-white text-[10.5px] font-semibold leading-none shadow-sm">
                                Completed
                              </span>
                            )}
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-black/72 border border-white/15 text-white text-[10.5px] font-semibold leading-none tabular-nums">
                            #{lec.queueOrder}
                          </span>
                        </div>

                        {/* Bottom duration readout */}
                        <span className="absolute bottom-3 right-3 px-2 py-1 rounded-md bg-black/78 border border-white/15 text-white text-[11px] font-semibold leading-none tabular-nums shadow-sm">
                          {formatDurationBadge(lec.durationMinutes)}
                        </span>

                        {watchPct > 0 && (
                          <div className="absolute bottom-0 inset-x-0 h-[4px] bg-white/25">
                            <div
                              className="h-full transition-[width] duration-300"
                              style={{
                                width: `${watchPct}%`,
                                background: isDone
                                  ? 'linear-gradient(90deg, #14B8A6, #5EEAD4)'
                                  : `linear-gradient(90deg, ${subColor}, #60A5FA)`,
                              }}
                            />
                          </div>
                        )}
                      </button>

                      {/* Card Body with soft luminous bottom wash */}
                      <div
                        className="ss-lecture-footer-wash p-4 sm:p-5 flex-1 flex flex-col gap-3 min-w-0"
                        style={
                          lec.isLivePriority && !isDone
                            ? {
                                background:
                                  'linear-gradient(180deg, color-mix(in srgb, #E11D48 5%, var(--surface-card)) 0%, var(--surface-card) 100%)',
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-start justify-between gap-3 min-w-0">
                          <div className="min-w-0 flex-1 space-y-1.5">
                            <button
                              type="button"
                              onClick={() => openLecturePlayer(lec.id)}
                              className={`text-left text-[15px] sm:text-[17px] font-bold tracking-[-0.015em] line-clamp-2 leading-snug hover:text-[#1D4ED8] transition-colors ${
                                isDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {lec.title}
                            </button>

                            <div className="text-[12px] sm:text-[12.5px] text-[var(--text-muted)] tabular-nums leading-relaxed">
                              <span className="font-semibold" style={{ color: subColor }}>
                                {sub?.name || 'Subject'}
                              </span>
                              <span aria-hidden="true"> · </span>
                              <span>{ch?.title || 'Chapter'}</span>
                              <span aria-hidden="true"> · </span>
                              <span>Q#{lec.queueOrder}</span>
                              <span aria-hidden="true"> · </span>
                              <span>{formatShortDate(lec.scheduledDate)}</span>
                              {lec.lastWatchedSeconds > 0 && !isDone && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="font-semibold text-[var(--accent-text)]">
                                    {formatSeconds(lec.lastWatchedSeconds)} watched
                                  </span>
                                </>
                              )}
                              {lec.videoSourceType === 'LOCAL_VIDEO' && (
                                <>
                                  <span aria-hidden="true"> · </span>
                                  <span className="inline-flex items-center gap-0.5 text-[var(--tone-success)] font-medium">
                                    <HardDrive size={11} /> Offline
                                  </span>
                                </>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              void updateLecture({
                                ...lec,
                                status: isDone ? 'PENDING' : 'COMPLETED',
                                actualStudyDate: isDone ? lec.actualStudyDate : getTodayStr(),
                              })
                            }
                            className={`mt-0.5 w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                              isDone
                                ? 'bg-[var(--tone-success-soft)] text-[var(--tone-success)]'
                                : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                            title="Toggle completion"
                            aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                          >
                            <CheckCircle2 size={18} />
                          </button>
                        </div>

                        {/* Slim inline progress track + percentage */}
                        <div className="flex items-center gap-3">
                          <div className="flex-1 h-1.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-[width] duration-300"
                              style={{
                                width: `${watchPct}%`,
                                background: isDone
                                  ? 'linear-gradient(90deg, #0D9488, #2DD4BF)'
                                  : `linear-gradient(90deg, ${subColor}, #6366F1)`,
                              }}
                            />
                          </div>
                          <span className="text-[11px] font-semibold tabular-nums text-[var(--text-secondary)] shrink-0">
                            {isDone ? '100% done' : `${watchPct}% watched`}
                          </span>
                        </div>

                        <div className="mt-auto pt-2 border-t border-[var(--border-hairline)] flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openLecturePlayer(lec.id)}
                            className="ss-btn-primary flex-1 h-9 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                          >
                            <Play size={13} /> {lec.lastWatchedSeconds > 0 && !isDone ? 'Resume' : 'Play'}
                          </button>
                          {lec.youtubeUrl && isSafeHttpUrl(lec.youtubeUrl) && (
                            <button
                              type="button"
                              disabled={sharingId === lec.id || !user}
                              onClick={() => void handleShareLecture(lec)}
                              className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--accent-text)] disabled:opacity-40 shrink-0"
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
                            className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--tone-danger)] shrink-0"
                            aria-label="Delete lecture"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="ss-group relative">
                <div
                  data-ss-ribbon="true"
                  aria-hidden="true"
                  className="pointer-events-none h-[2.5px] w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488] opacity-80"
                />
                {filtered.map((lec) => {
                  const sub = subjectById.get(lec.subjectId);
                  const ch = chapterById.get(lec.chapterId);
                  const isDone = lec.status === 'COMPLETED';
                  const subColor = sub?.color || '#2563EB';
                  const ytId = lec.youtubeUrl ? extractYouTubeVideoId(lec.youtubeUrl) : null;
                  const thumbUrl = ytId && !failedThumbs[lec.id] ? `https://i.ytimg.com/vi/${ytId}/mqdefault.jpg` : null;
                  const totalSecs = Math.max(1, (lec.durationMinutes || 0) * 60);
                  const watchPct = isDone
                    ? 100
                    : lec.lastWatchedSeconds > 0
                      ? Math.min(99, Math.max(3, Math.round((lec.lastWatchedSeconds / totalSecs) * 100)))
                      : 0;
                  return (
                    <div
                      key={lec.id}
                      className={`p-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-3 sm:gap-4 hover:bg-[var(--surface-subtle)]/55 transition-colors ${
                        isWideCanvas ? 'flex-row' : 'flex-wrap sm:flex-nowrap'
                      }`}
                      style={
                        lec.isLivePriority && !isDone
                          ? {
                              background: `linear-gradient(90deg, color-mix(in srgb, #E11D48 7%, transparent) 0%, transparent 60%)`,
                            }
                          : undefined
                      }
                    >
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
                        {/* Wide 16:9 Lecture Thumbnail Preview */}
                        <button
                          type="button"
                          onClick={() => openLecturePlayer(lec.id)}
                          aria-label={`Play ${lec.title}`}
                          className={`group relative aspect-video rounded-xl overflow-hidden shrink-0 shadow-sm ring-1 ring-black/10 dark:ring-white/10 transition-transform duration-150 active:scale-95 ${
                            isWideCanvas ? 'w-[220px]' : 'w-[120px] sm:w-[176px] lg:w-[216px]'
                          }`}
                          style={{
                            background: `linear-gradient(135deg, ${subColor} 0%, color-mix(in srgb, ${subColor} 58%, #0F172A) 100%)`,
                          }}
                        >
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={lec.title}
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() => setFailedThumbs((prev) => ({ ...prev, [lec.id]: true }))}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-white/90 gap-0.5">
                              <span className="font-display text-[14px] font-extrabold tracking-tight leading-none">
                                {sub?.shortName || 'LEC'}
                              </span>
                              <span className="text-[9px] font-medium opacity-75">Q#{lec.queueOrder}</span>
                            </div>
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex items-center justify-center">
                            <span
                              className={`w-8 h-8 rounded-full border border-white/40 flex items-center justify-center text-white shadow-md transition-transform duration-150 group-hover:scale-110 ${
                                isDone ? 'bg-teal-600/88' : 'bg-black/62'
                              }`}
                            >
                              {isDone ? <CheckCircle2 size={15} /> : <Play size={13} className="ml-0.5 fill-current" />}
                            </span>
                          </div>
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/75 text-white text-[9.5px] font-semibold leading-none tabular-nums">
                            {formatDurationBadge(lec.durationMinutes)}
                          </span>
                          {watchPct > 0 && (
                            <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/25">
                              <div
                                className="h-full transition-[width] duration-300"
                                style={{
                                  width: `${watchPct}%`,
                                  backgroundColor: isDone ? '#2DD4BF' : '#60A5FA',
                                }}
                              />
                            </div>
                          )}
                        </button>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => openLecturePlayer(lec.id)}
                              className={`text-left text-[14px] sm:text-[15px] font-semibold line-clamp-2 leading-snug hover:text-[#1D4ED8] transition-colors ${
                                isDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {lec.title}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void updateLecture({
                                  ...lec,
                                  status: isDone ? 'PENDING' : 'COMPLETED',
                                  actualStudyDate: isDone ? lec.actualStudyDate : getTodayStr(),
                                })
                              }
                              className={`mt-0.5 shrink-0 transition-colors ${
                                isDone
                                  ? 'text-[var(--tone-success)]'
                                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                              }`}
                              title="Toggle completion"
                              aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                            >
                              <CheckCircle2 size={19} />
                            </button>
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] tabular-nums">
                            <span className="font-medium text-[var(--text-secondary)]">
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

                      <div
                        className={`flex items-center gap-2 shrink-0 ${
                          isWideCanvas ? 'w-auto' : 'w-full sm:w-auto'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => openLecturePlayer(lec.id)}
                          className={`ss-btn-primary px-4 h-9 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                            isWideCanvas ? '' : 'flex-1 sm:flex-none'
                          }`}
                        >
                          <Play size={13} /> {lec.lastWatchedSeconds > 0 && !isDone ? 'Resume' : 'Play'}
                        </button>
                        {lec.youtubeUrl && isSafeHttpUrl(lec.youtubeUrl) && (
                          <button
                            type="button"
                            disabled={sharingId === lec.id || !user}
                            onClick={() => void handleShareLecture(lec)}
                            className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--accent-text)] disabled:opacity-40 shrink-0"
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
                          className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--tone-danger)] shrink-0"
                          aria-label="Delete lecture"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            </>
          )}
        </div>
      </DesktopFitFrame>
    </div>
  );
};
