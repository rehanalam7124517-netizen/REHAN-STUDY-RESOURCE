import React, { useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  FileText,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { SharedLibraryPanel } from '../../components/jee/SharedLibraryPanel';
import { BuiltinSheetReader } from '../../components/jee/BuiltinSheetReader';
import {
  BUILTIN_PRACTICE_SHEETS,
  formatElapsedTime,
  loadSheetSession,
  summarizeSheetSession,
} from '../../data/builtinPracticeSheets';
import {
  addPracticeSet,
  clearAllLecturesAndPracticeSets,
  deletePracticeSet,
  updatePracticeSet,
  uploadPdfFile,
} from '../../services/jeeStore';
import { publishPracticeToShared } from '../../services/sharedLibraryService';
import type { PracticeSet, PracticeStatus } from '../../types/jee';

export const PracticeSetsView: React.FC = () => {
  const { user, snapshot, openPdfReader, openLecturePlayer, requestConfirm, toast } = useApp();
  const [viewMode, setViewMode] = useState<'SHEETS' | 'MINE' | 'SHARED'>('SHEETS');
  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | PracticeStatus>('ALL');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const activeSheet = useMemo(
    () => BUILTIN_PRACTICE_SHEETS.find((s) => s.id === activeSheetId) || null,
    [activeSheetId]
  );

  const handleSharePractice = async (ps: PracticeSet) => {
    try {
      const ch = snapshot.chapters.find((c) => c.id === ps.chapterId)?.title;
      await publishPracticeToShared(ps, ch);
      toast('Practice set shared with all users!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not share practice set.', 'error');
    }
  };

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(snapshot.subjects[0]?.id || 'sub_physics');
  const [lectureId, setLectureId] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [totalQuestions, setTotalQuestions] = useState(25);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingForId, setUploadingForId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.practiceSets.filter((p) => {
      if (subjectFilter !== 'ALL' && p.subjectId !== subjectFilter) return false;
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (q && !p.title.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [snapshot.practiceSets, subjectFilter, statusFilter, search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ch = snapshot.chapters.find((c) => c.subjectId === subjectId);
    await addPracticeSet({
      subjectId,
      chapterId: ch?.id || '',
      lectureId: lectureId || undefined,
      title: title.trim(),
      pdfUrl: pdfUrl.trim(),
      totalQuestions: Math.max(1, Number(totalQuestions) || 25),
      completedQuestions: 0,
      lastOpenedPage: 1,
      status: 'PENDING',
    });
    setTitle('');
    setPdfUrl('');
    setLectureId('');
    setShowAdd(false);
    toast('Practice set added.', 'success');
  };

  const handleAttachPdf = async (file: File) => {
    if (!uploadingForId) return;
    const ps = snapshot.practiceSets.find((p) => p.id === uploadingForId);
    if (!ps) return;
    try {
      const res = await uploadPdfFile(file, {
        title: ps.title,
        category: 'DPP',
        subjectId: ps.subjectId,
        chapterId: ps.chapterId,
        lectureId: ps.lectureId,
      });
      await updatePracticeSet({
        ...ps,
        pdfId: res.pdf.id,
        pdfUrl: res.pdf.url || ps.pdfUrl,
      });
      toast(res.warning || 'Practice PDF uploaded and attached.', res.warning ? 'info' : 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'PDF upload failed.', 'error');
    } finally {
      setUploadingForId(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const pendingSets = snapshot.practiceSets.filter((p) => p.status !== 'COMPLETED').length;
  const doneSets = snapshot.practiceSets.filter((p) => p.status === 'COMPLETED').length;

  if (activeSheet) {
    return (
      <BuiltinSheetReader
        sheet={activeSheet}
        onBack={() => setActiveSheetId(null)}
        toast={toast}
        onRequestReset={(onConfirm) =>
          requestConfirm({
            title: 'Reset Sheet Progress?',
            message: `Clear all saved answers for "${activeSheet.title}"?`,
            confirmLabel: 'Reset',
            danger: true,
            onConfirm,
          })
        }
      />
    );
  }

  return (
    <div className="space-y-5">
      <PageBanner
        tone="violet"
        icon={ClipboardList}
        title="Practice Sets & DPPs"
        subtitle="Solve chapter sheets on one clean page, track DPPs, and master every question."
        statValue={String(pendingSets)}
        statLabel="Pending"
        secondaryStatValue={String(doneSets)}
        secondaryStatLabel="Solved"
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleAttachPdf(f);
        }}
      />

      <div className="ss-segment grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => setViewMode('SHEETS')}
          className={`ss-segment-btn w-full h-9 text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'SHEETS' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <BookOpen size={14} /> Sheets ({BUILTIN_PRACTICE_SHEETS.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('MINE')}
          className={`ss-segment-btn w-full h-9 text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'MINE' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <ClipboardList size={14} /> My Sets ({snapshot.practiceSets.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('SHARED')}
          className={`ss-segment-btn w-full h-9 text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'SHARED' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <Users size={14} /> Shared
        </button>
      </div>

      {viewMode === 'SHEETS' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {BUILTIN_PRACTICE_SHEETS.map((sheet) => {
            const stats = summarizeSheetSession(sheet, loadSheetSession(sheet.id));
            const cardPct = stats.submitted
              ? stats.gradedTotal
                ? Math.round((stats.correct / stats.gradedTotal) * 100)
                : 0
              : stats.pct;
            return (
              <div
                key={sheet.id}
                onClick={() => setActiveSheetId(sheet.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActiveSheetId(sheet.id);
                  }
                }}
                className="ss-card ss-card-interactive relative overflow-hidden p-5 space-y-4 cursor-pointer text-left"
                style={{
                  background: `linear-gradient(150deg, color-mix(in srgb, ${sheet.subjectColor} 11%, var(--surface-card)) 0%, var(--surface-card) 68%)`,
                  borderColor: `color-mix(in srgb, ${sheet.subjectColor} 26%, transparent)`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3.5px]"
                  style={{
                    background: `linear-gradient(90deg, ${sheet.subjectColor}, #2563EB, #0D9488)`,
                  }}
                />
                {/* Decorative Venn & set-theory watermark */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 110 90"
                  className="pointer-events-none select-none absolute -right-1 top-2 w-28 h-24 opacity-[0.16]"
                >
                  <circle cx="46" cy="44" r="24" fill="none" stroke={sheet.subjectColor} strokeWidth="1.8" />
                  <circle cx="72" cy="44" r="24" fill="none" stroke="#2563EB" strokeWidth="1.8" strokeDasharray="4 3" />
                  <circle cx="59" cy="44" r="4" fill="#0D9488" />
                  <text x="16" y="24" fontSize="14" fontWeight="700" fill={sheet.subjectColor}>
                    {'{ }'}
                  </text>
                  <path fill="#F59E0B" className="ss-twinkle" d="M96 14l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8z" />
                </svg>

                <div className="relative z-10 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl text-white text-sm font-extrabold flex items-center justify-center shrink-0 mt-0.5 shadow-sm"
                      style={{
                        background: `linear-gradient(135deg, ${sheet.subjectColor}, #2563EB)`,
                      }}
                    >
                      {sheet.subjectLabel[0]}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap text-[11px] font-semibold">
                        <span style={{ color: sheet.subjectColor }}>{sheet.subjectLabel}</span>
                        <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                        <span className="text-[var(--text-muted)] tabular-nums">{stats.total} Qs</span>
                        {stats.elapsedSeconds > 0 && (
                          <>
                            <span className="text-[var(--text-muted)]" aria-hidden="true">·</span>
                            <span className="text-[var(--text-muted)] font-mono tabular-nums">
                              {formatElapsedTime(stats.elapsedSeconds)}
                            </span>
                          </>
                        )}
                      </div>
                      <h4 className="font-display text-base font-extrabold truncate">{sheet.chapter}</h4>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2 pr-8">
                        {sheet.subtitle}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 space-y-2">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    {stats.submitted ? (
                      <>
                        <span className="text-[var(--text-muted)]">
                          Result:{' '}
                          <strong className="text-[var(--text-primary)]">
                            {stats.correct} / {stats.gradedTotal}
                          </strong>{' '}
                          ({cardPct}%)
                        </span>
                        <span className="font-semibold text-[var(--tone-success)]">
                          {stats.accuracy}% accuracy
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="text-[var(--text-muted)]">
                          Answered:{' '}
                          <strong className="text-[var(--text-primary)]">
                            {stats.attempted} / {stats.total}
                          </strong>{' '}
                          ({stats.pct}%)
                        </span>
                        {stats.attempted > 0 && (
                          <span className="font-semibold text-[var(--accent-text)]">
                            In Progress
                          </span>
                        )}
                      </>
                    )}
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--border-hairline)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${cardPct}%`,
                        background: `linear-gradient(90deg, ${sheet.subjectColor}, #2563EB, #0D9488)`,
                      }}
                    />
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between pt-2.5 border-t border-[var(--border-hairline)]">
                  <span className="text-[11px] font-medium text-[var(--text-muted)]">
                    Timed · Result After Submit
                  </span>
                  <span className="ss-btn-primary h-8 px-3.5 text-xs inline-flex items-center gap-1.5">
                    {stats.submitted ? 'View Result' : stats.attempted > 0 ? 'Continue' : 'Start Sheet'}{' '}
                    <ArrowRight size={13} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : viewMode === 'SHARED' ? (
        <SharedLibraryPanel itemType="PRACTICE" />
      ) : (
        <>
      <div className="ss-card relative overflow-hidden p-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#2563EB]"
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
            placeholder="Search practice sets..."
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
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | PracticeStatus)}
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
            onClick={() => setShowAdd(true)}
            className="ss-btn-primary h-9 px-3 text-[12px] flex-1 min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Plus size={14} strokeWidth={2.2} className="shrink-0" /> <span className="truncate">Add</span>
          </button>
          {snapshot.practiceSets.length > 0 && (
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.length === 0 ? (
          <div className="lg:col-span-2 ss-card relative overflow-hidden p-10 sm:p-12 text-center space-y-2.5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#7C3AED] via-[#EC4899] to-[#2563EB] opacity-75"
            />
            <svg viewBox="0 0 120 80" className="mx-auto w-28 h-20 opacity-95" aria-hidden="true">
              <circle cx="60" cy="40" r="30" fill="var(--hue-violet-bg)" className="ss-pulse-soft" />
              <g className="ss-float-slow">
                <rect x="42" y="18" width="36" height="44" rx="7" fill="#7C3AED" />
                <line x1="50" y1="30" x2="70" y2="30" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="50" y1="40" x2="66" y2="40" stroke="#DDD6FE" strokeWidth="2.5" strokeLinecap="round" />
                <line x1="50" y1="50" x2="62" y2="50" stroke="#DDD6FE" strokeWidth="2.5" strokeLinecap="round" />
              </g>
              <path fill="#F59E0B" className="ss-twinkle" d="M98 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
              <circle cx="22" cy="56" r="4" fill="#0D9488" className="ss-spark-drift" />
              <circle cx="24" cy="24" r="3" fill="#E11D48" className="ss-twinkle" />
            </svg>
            <p className="font-display text-[15px] font-bold">No practice sets yet</p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              Add DPPs or problem sheets here — lecture and practice progress stay cleanly tracked.
            </p>
          </div>
        ) : (
          filtered.map((ps) => {
            const sub = snapshot.subjects.find((s) => s.id === ps.subjectId);
            const subColor = sub?.color || '#7C3AED';
            const pct = ps.totalQuestions
              ? Math.min(100, Math.round((ps.completedQuestions / ps.totalQuestions) * 100))
              : 0;
            const hasPdf = Boolean(ps.pdfId || ps.pdfUrl);

            return (
              <div
                key={ps.id}
                className="ss-card ss-card-interactive relative overflow-hidden p-5 space-y-4"
                style={{
                  background: `linear-gradient(155deg, color-mix(in srgb, ${subColor} 9%, var(--surface-card)) 0%, var(--surface-card) 68%)`,
                  borderColor: `color-mix(in srgb, ${subColor} 22%, transparent)`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
                  style={{
                    background: `linear-gradient(90deg, ${subColor}, color-mix(in srgb, ${subColor} 45%, #7C3AED), transparent)`,
                  }}
                />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 90 90"
                  className="pointer-events-none select-none absolute -right-3 -top-3 w-24 h-24 opacity-[0.09]"
                >
                  <polygon points="45,8 78,27 78,63 45,82 12,63 12,27" fill="none" stroke={subColor} strokeWidth="1.5" strokeDasharray="4 4" />
                  <circle cx="45" cy="45" r="20" fill="none" stroke={subColor} strokeWidth="1.2" />
                  <circle cx="72" cy="24" r="2.8" fill={subColor} />
                </svg>
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        ps.status === 'COMPLETED' ? 'ring-2 ring-teal-400/50' : 'ring-2 ring-white/40 dark:ring-white/15'
                      }`}
                      style={{
                        backgroundColor: subColor,
                        boxShadow: `0 4px 12px color-mix(in srgb, ${subColor} 35%, transparent)`,
                      }}
                    >
                      {(sub?.shortName || 'P')[0]}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h4 className="text-[15px] font-semibold truncate">{ps.title}</h4>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] tabular-nums">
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
                          ps.status === 'COMPLETED'
                            ? 'text-[var(--tone-success)] font-medium'
                            : ps.status === 'IN_PROGRESS'
                              ? 'text-[var(--accent-text)] font-medium'
                              : ''
                        }
                      >
                        {ps.status.replace('_', ' ')}
                      </span>
                      {ps.lastOpenedPage > 1 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>Last p.{ps.lastOpenedPage}</span>
                        </>
                      )}
                    </div>
                  </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={!user}
                      onClick={() => void handleSharePractice(ps)}
                      className="ss-icon-btn w-8 h-8 flex items-center justify-center hover:text-[var(--accent-text)] disabled:opacity-40"
                      aria-label="Share practice set with all users"
                      title={user ? 'Share with all users' : 'Sign in to share'}
                    >
                      <Share2 size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        requestConfirm({
                          title: 'Delete Practice Set?',
                          message: `Remove "${ps.title}"?`,
                          confirmLabel: 'Delete',
                          danger: true,
                          onConfirm: async () => {
                            await deletePracticeSet(ps.id);
                            toast('Practice set removed.', 'info');
                          },
                        })
                      }
                      className="ss-icon-btn w-8 h-8 flex items-center justify-center hover:text-[var(--tone-danger)]"
                      aria-label="Delete practice set"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Progress bar + question stepper */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs tabular-nums">
                    <span className="text-[var(--text-muted)]">
                      Questions solved:{' '}
                      <strong className="text-[var(--text-primary)]">
                        {ps.completedQuestions} / {ps.totalQuestions}
                      </strong>{' '}
                      ({pct}%)
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          const next = Math.max(0, ps.completedQuestions - 1);
                          void updatePracticeSet({
                            ...ps,
                            completedQuestions: next,
                            status: next === 0 ? 'PENDING' : next >= ps.totalQuestions ? 'COMPLETED' : 'IN_PROGRESS',
                          });
                        }}
                        className="ss-btn-secondary w-7 h-7 flex items-center justify-center text-sm leading-none"
                        aria-label="Decrease solved count"
                      >
                        -
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = Math.min(ps.totalQuestions, ps.completedQuestions + 1);
                          void updatePracticeSet({
                            ...ps,
                            completedQuestions: next,
                            status: next >= ps.totalQuestions ? 'COMPLETED' : 'IN_PROGRESS',
                          });
                        }}
                        className="ss-btn-secondary w-7 h-7 flex items-center justify-center text-sm leading-none"
                        aria-label="Increase solved count"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background:
                          ps.status === 'COMPLETED'
                            ? 'linear-gradient(90deg, #0D9488, #10B981)'
                            : `linear-gradient(90deg, ${subColor}, color-mix(in srgb, ${subColor} 65%, #7C3AED))`,
                      }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--border-hairline)]">
                  {hasPdf ? (
                    <button
                      type="button"
                      onClick={() => openPdfReader(ps.pdfId || ps.id, ps.lastOpenedPage || 1, ps.id)}
                      className="ss-btn-primary px-3.5 h-8 text-xs inline-flex items-center gap-1.5"
                    >
                      <FileText size={13} /> Open PDF
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setUploadingForId(ps.id);
                        fileInputRef.current?.click();
                      }}
                      className="ss-btn-secondary px-3.5 h-8 text-xs inline-flex items-center gap-1.5"
                    >
                      <Upload size={13} /> Attach PDF
                    </button>
                  )}

                  {ps.lectureId && (
                    <button
                      type="button"
                      onClick={() => openLecturePlayer(ps.lectureId!)}
                      className="ss-btn-secondary px-3.5 h-8 text-xs inline-flex items-center gap-1.5"
                    >
                      <Video size={13} /> Lecture
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      const completing = ps.status !== 'COMPLETED';
                      void updatePracticeSet({
                        ...ps,
                        status: completing ? 'COMPLETED' : 'PENDING',
                        completedQuestions: completing ? ps.totalQuestions : 0,
                      });
                      if (completing) {
                        try {
                          void confetti({
                            particleCount: 45,
                            spread: 60,
                            origin: { y: 0.72 },
                            colors: ['#7C3AED', '#2563EB', '#0D9488', '#F59E0B', '#EC4899'],
                          });
                        } catch {
                          // ignore
                        }
                      }
                    }}
                    className={`ml-auto px-3.5 h-8 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                      ps.status === 'COMPLETED'
                        ? 'text-white shadow-sm'
                        : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                    }`}
                    style={
                      ps.status === 'COMPLETED'
                        ? { background: 'linear-gradient(135deg, #0D9488, #059669)', boxShadow: '0 4px 12px rgba(13, 148, 136, 0.35)' }
                        : undefined
                    }
                  >
                    <CheckCircle2 size={14} /> {ps.status === 'COMPLETED' ? 'Done' : 'Complete'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {showAdd && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowAdd(false)}
        >
          <form
            onSubmit={(e) => void handleAdd(e)}
            onClick={(e) => e.stopPropagation()}
            className="ss-card ss-modal-enter relative overflow-hidden max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#7C3AED] via-[#2563EB] to-[#0D9488]"
            />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Add Practice Set</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="ss-icon-btn w-8 h-8 flex items-center justify-center"
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Title (e.g., Kinematics DPP 01)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="ss-input px-3.5 h-10 text-sm w-full"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="ss-input px-3 h-10 text-xs w-full"
              >
                {snapshot.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={lectureId}
                onChange={(e) => setLectureId(e.target.value)}
                className="ss-input px-3 h-10 text-xs w-full"
              >
                <option value="">Link Lecture (opt)</option>
                {snapshot.lectures
                  .filter((l) => l.subjectId === subjectId)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
              </select>
            </div>
            <input
              type="url"
              placeholder="External PDF URL (optional)"
              value={pdfUrl}
              onChange={(e) => setPdfUrl(e.target.value)}
              className="ss-input px-3.5 h-10 text-xs w-full"
            />
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Total Questions
              </label>
              <input
                type="number"
                min={1}
                max={300}
                value={totalQuestions}
                onChange={(e) => setTotalQuestions(Number(e.target.value))}
                className="ss-input px-3.5 h-10 text-sm w-full tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button type="button" onClick={() => setShowAdd(false)} className="ss-btn-secondary h-10 text-xs">
                Cancel
              </button>
              <button type="submit" className="ss-btn-primary h-10 text-xs">
                Save Set
              </button>
            </div>
          </form>
        </div>
      )}
        </>
      )}
    </div>
  );
};
