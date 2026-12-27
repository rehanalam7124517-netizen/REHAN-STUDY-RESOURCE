import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Layers,
  Search,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { SharedLibraryPanel } from '../../components/jee/SharedLibraryPanel';
import { BuiltinSheetReader } from '../../components/jee/BuiltinSheetReader';
import { ProSelect, type ProSelectOption } from '../../components/jee/ProSelect';
import {
  BUILTIN_PRACTICE_SHEETS,
  formatElapsedTime,
  loadSheetSession,
  summarizeSheetSession,
} from '../../data/builtinPracticeSheets';
import type { PracticeSheetSubject } from '../../types/practiceSheet';

const SHEET_SUBJECT_META: Record<
  PracticeSheetSubject,
  { label: string; shortLabel: string; color: string; tint: string }
> = {
  MATHEMATICS: {
    label: 'Mathematics',
    shortLabel: 'Maths',
    color: '#7C3AED',
    tint: 'rgba(124, 58, 237, 0.12)',
  },
  PHYSICS: {
    label: 'Physics',
    shortLabel: 'Physics',
    color: '#2563EB',
    tint: 'rgba(37, 99, 235, 0.12)',
  },
  PHYSICAL_CHEMISTRY: {
    label: 'Physical Chemistry',
    shortLabel: 'Physical',
    color: '#0D9488',
    tint: 'rgba(13, 148, 136, 0.12)',
  },
  INORGANIC_CHEMISTRY: {
    label: 'Inorganic Chemistry',
    shortLabel: 'Inorganic',
    color: '#D97706',
    tint: 'rgba(217, 119, 6, 0.12)',
  },
  ORGANIC_CHEMISTRY: {
    label: 'Organic Chemistry',
    shortLabel: 'Organic',
    color: '#DB2777',
    tint: 'rgba(219, 39, 119, 0.12)',
  },
};

const SHEET_MOTIFS: Record<string, { symbol: string; accent2: string }> = {
  // Mathematics
  maths_basic_sheet_1: { symbol: '∀x', accent2: '#5B21B6' },
  maths_sets_sheet_1: { symbol: '∩', accent2: '#6D28D9' },
  maths_trig_ratios_sheet_1: { symbol: 'sinθ', accent2: '#9333EA' },
  maths_trig_equations_sheet_1: { symbol: 'nπ', accent2: '#A855F7' },
  maths_quadratic_sheet_1: { symbol: 'ax²', accent2: '#7C3AED' },
  maths_sequence_sheet_1: { symbol: '∑aₙ', accent2: '#4F46E5' },
  maths_binomial_sheet_1: { symbol: 'ⁿCᵣ', accent2: '#C026D3' },
  // Physics
  physics_basic_maths_sheet_1: { symbol: 'dx', accent2: '#1D4ED8' },
  physics_units_sheet_1: { symbol: 'MLT', accent2: '#0284C7' },
  physics_vector_sheet_1: { symbol: 'A⃗·B⃗', accent2: '#3B82F6' },
  physics_motion_plane_sheet_1: { symbol: 'u·θ', accent2: '#0284C7' },
  physics_relative_motion_sheet_1: { symbol: 'vᵣₑₗ', accent2: '#06B6D4' },
  physics_nlm_sheet_1: { symbol: 'ΣF', accent2: '#1E40AF' },
  physics_friction_sheet_1: { symbol: 'μN', accent2: '#0369A1' },
  physics_circular_motion_sheet_1: { symbol: 'ω²r', accent2: '#4F46E5' },
  physics_wpe_sheet_1: { symbol: '½mv²', accent2: '#0EA5E9' },
  // Physical Chemistry
  chem_mole_concept_sheet_1: { symbol: 'mol', accent2: '#0F766E' },
  chem_structure_atom_sheet_1: { symbol: 'e⁻', accent2: '#059669' },
  // Inorganic Chemistry
  chem_periodic_table_sheet_1: { symbol: 'Z', accent2: '#B45309' },
  chem_chemical_bonding_sheet_1: { symbol: 'sp³', accent2: '#EA580C' },
  // Organic Chemistry
  chem_iupac_sheet_2: { symbol: 'C–C', accent2: '#BE185D' },
  chem_iupac_sheet_1: { symbol: 'C=C', accent2: '#9D174D' },
  chem_isomerism_sheet_1: { symbol: 'E/Z', accent2: '#EC4899' },
};

type SheetStatusFilter = 'ALL' | 'PENDING' | 'SOLVED';

export const PracticeSetsView: React.FC = () => {
  const { requestConfirm, toast } = useApp();
  const [viewMode, setViewMode] = useState<'SHEETS' | 'SHARED'>('SHEETS');
  const [sheetSubjectFilter, setSheetSubjectFilter] = useState<'ALL' | PracticeSheetSubject>('ALL');
  const [sheetStatusFilter, setSheetStatusFilter] = useState<SheetStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const activeSheet = useMemo(
    () => BUILTIN_PRACTICE_SHEETS.find((s) => s.id === activeSheetId) || null,
    [activeSheetId]
  );

  // Summarize every built-in sheet once per refreshTick
  const enrichedSheets = useMemo(() => {
    const perSubjectIndex: Record<PracticeSheetSubject, number> = {
      MATHEMATICS: 0,
      PHYSICS: 0,
      PHYSICAL_CHEMISTRY: 0,
      INORGANIC_CHEMISTRY: 0,
      ORGANIC_CHEMISTRY: 0,
    };
    return BUILTIN_PRACTICE_SHEETS.map((sheet) => {
      perSubjectIndex[sheet.subject] += 1;
      const stats = summarizeSheetSession(sheet, loadSheetSession(sheet.id));
      return { sheet, chapterOrder: perSubjectIndex[sheet.subject], stats };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick]);

  const counts = useMemo(() => {
    const bySubject: Record<'ALL' | PracticeSheetSubject, number> = {
      ALL: enrichedSheets.length,
      MATHEMATICS: 0,
      PHYSICS: 0,
      PHYSICAL_CHEMISTRY: 0,
      INORGANIC_CHEMISTRY: 0,
      ORGANIC_CHEMISTRY: 0,
    };
    let solved = 0;
    let pending = 0;
    for (const item of enrichedSheets) {
      bySubject[item.sheet.subject] += 1;
      if (item.stats.submitted) solved += 1;
      else pending += 1;
    }
    return { bySubject, solved, pending };
  }, [enrichedSheets]);

  const visibleSheets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedSheets.filter(({ sheet, stats }) => {
      if (sheetSubjectFilter !== 'ALL' && sheet.subject !== sheetSubjectFilter) return false;
      if (sheetStatusFilter === 'PENDING' && stats.submitted) return false;
      if (sheetStatusFilter === 'SOLVED' && !stats.submitted) return false;
      if (q) {
        const hay = `${sheet.chapter} ${sheet.title} ${sheet.subtitle} ${SHEET_SUBJECT_META[sheet.subject].label}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedSheets, sheetSubjectFilter, sheetStatusFilter, search]);

  const subjectSelectOptions: ProSelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Subjects', color: '#475569', badge: counts.bySubject.ALL, icon: Layers },
      { value: 'MATHEMATICS', label: 'Mathematics', color: '#7C3AED', badge: counts.bySubject.MATHEMATICS },
      { value: 'PHYSICS', label: 'Physics', color: '#2563EB', badge: counts.bySubject.PHYSICS },
      { value: 'PHYSICAL_CHEMISTRY', label: 'Physical Chemistry', color: '#0D9488', badge: counts.bySubject.PHYSICAL_CHEMISTRY },
      { value: 'INORGANIC_CHEMISTRY', label: 'Inorganic Chemistry', color: '#D97706', badge: counts.bySubject.INORGANIC_CHEMISTRY },
      { value: 'ORGANIC_CHEMISTRY', label: 'Organic Chemistry', color: '#DB2777', badge: counts.bySubject.ORGANIC_CHEMISTRY },
    ],
    [counts.bySubject]
  );

  const statusSelectOptions: ProSelectOption[] = useMemo(
    () => [
      { value: 'ALL', label: 'All Status', color: '#475569', badge: enrichedSheets.length },
      { value: 'PENDING', label: 'Pending', color: '#D97706', badge: counts.pending },
      { value: 'SOLVED', label: 'Solved', color: '#059669', badge: counts.solved },
    ],
    [counts.pending, counts.solved, enrichedSheets.length]
  );

  if (activeSheet) {
    return (
      <BuiltinSheetReader
        sheet={activeSheet}
        onBack={() => {
          setActiveSheetId(null);
          setRefreshTick((t) => t + 1);
        }}
        toast={toast}
        onRequestReset={(onConfirm) =>
          requestConfirm({
            title: 'Reset Sheet Progress?',
            message: `Clear all saved answers for "${activeSheet.title}"?`,
            confirmLabel: 'Reset',
            danger: true,
            onConfirm: () => {
              onConfirm();
              setRefreshTick((t) => t + 1);
            },
          })
        }
      />
    );
  }

  return (
    <div className="space-y-4 w-full max-w-none">
      <PageBanner
        tone="violet"
        icon={ClipboardList}
        title="Practice Sets & Sheets"
        subtitle="Full-width interactive chapter sheets — start Pending, submit to mark Solved."
        statValue={String(counts.pending)}
        statLabel="Pending"
        secondaryStatValue={String(counts.solved)}
        secondaryStatLabel="Solved"
      />

      {/* 2-Tab Segmented Control: Sheets | Shared */}
      <div className="ss-segment grid grid-cols-2 gap-1 w-full">
        <button
          type="button"
          onClick={() => setViewMode('SHEETS')}
          className={`ss-segment-btn w-full h-10 text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
            viewMode === 'SHEETS' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <BookOpen size={15} /> Sheets ({BUILTIN_PRACTICE_SHEETS.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('SHARED')}
          className={`ss-segment-btn w-full h-10 text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer ${
            viewMode === 'SHARED' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <Users size={15} /> Shared
        </button>
      </div>

      {viewMode === 'SHARED' ? (
        <SharedLibraryPanel itemType="PRACTICE" />
      ) : (
        <div className="space-y-4 w-full">
          {/* Single-Row Professional Control Bar: Search + Subject ProSelect + Status ProSelect */}
          <div className="ss-card relative overflow-visible p-3 sm:p-3.5 w-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-2xl bg-gradient-to-r from-[#7C3AED] via-[#2563EB] to-[#DB2777]"
            />
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search chapter, topic, or subject..."
                  className="ss-input pl-9 pr-3.5 h-9.5 text-[13px] w-full rounded-xl"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                <div className="flex-1 sm:flex-none sm:w-[228px] min-w-0">
                  <ProSelect
                    value={sheetSubjectFilter}
                    onChange={(v) => setSheetSubjectFilter(v as 'ALL' | PracticeSheetSubject)}
                    options={subjectSelectOptions}
                    ariaLabel="Select subject"
                    size="sm"
                  />
                </div>
                <div className="w-[144px] sm:w-[154px] shrink-0">
                  <ProSelect
                    value={sheetStatusFilter}
                    onChange={(v) => setSheetStatusFilter(v as SheetStatusFilter)}
                    options={statusSelectOptions}
                    ariaLabel="Filter status"
                    size="sm"
                    align="right"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Full-Wide Sheet Card Grid */}
          {visibleSheets.length === 0 ? (
            <div className="ss-card p-10 text-center space-y-2 w-full">
              <p className="font-display text-base font-bold">No matching sheets</p>
              <p className="text-xs text-[var(--text-muted)]">
                Try switching the subject or status selector to view more practice sheets.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
              {visibleSheets.map(({ sheet, chapterOrder, stats }) => {
                const isSolved = stats.submitted;
                const cardPct = isSolved
                  ? stats.gradedTotal
                    ? Math.round((stats.correct / stats.gradedTotal) * 100)
                    : 100
                  : stats.pct;
                const subjectMeta = SHEET_SUBJECT_META[sheet.subject];
                const motif = SHEET_MOTIFS[sheet.id] || {
                  symbol: sheet.subject === 'PHYSICS' ? 'F' : '{ }',
                  accent2: subjectMeta.color,
                };
                const chapterNum = String(chapterOrder).padStart(2, '0');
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
                    className="ss-card ss-card-interactive relative overflow-hidden p-4 sm:p-5 space-y-3.5 cursor-pointer text-left border-[1.5px] border-slate-300/90 dark:border-slate-600/80 flex flex-col justify-between"
                    style={{
                      background: `linear-gradient(145deg, color-mix(in srgb, ${subjectMeta.color} 11%, var(--surface-card)) 0%, var(--surface-card) 62%, color-mix(in srgb, ${motif.accent2} 5%, var(--surface-card)) 100%)`,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[4px]"
                      style={{
                        background: `linear-gradient(90deg, ${subjectMeta.color}, ${motif.accent2})`,
                      }}
                    />

                    {/* Subtle subject-specific geometric watermark */}
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 130 100"
                      className="pointer-events-none select-none absolute -right-1 top-1 w-28 h-20 opacity-[0.17]"
                    >
                      {sheet.subject === 'PHYSICS' ? (
                        <>
                          <ellipse cx="82" cy="48" rx="34" ry="12" transform="rotate(-24 82 48)" fill="none" stroke={subjectMeta.color} strokeWidth="1.5" />
                          <ellipse cx="82" cy="48" rx="34" ry="12" transform="rotate(24 82 48)" fill="none" stroke={motif.accent2} strokeWidth="1.4" strokeDasharray="4 3" />
                          <circle cx="82" cy="48" r="4.5" fill={subjectMeta.color} />
                        </>
                      ) : sheet.subject === 'MATHEMATICS' ? (
                        <>
                          <circle cx="66" cy="48" r="22" fill="none" stroke={subjectMeta.color} strokeWidth="1.7" />
                          <circle cx="94" cy="48" r="22" fill="none" stroke={motif.accent2} strokeWidth="1.7" strokeDasharray="4 3" />
                          <circle cx="80" cy="48" r="3.5" fill={subjectMeta.color} />
                        </>
                      ) : (
                        <>
                          <polygon points="82,20 106,34 106,62 82,76 58,62 58,34" fill="none" stroke={subjectMeta.color} strokeWidth="1.7" />
                          <circle cx="82" cy="48" r="14" fill="none" stroke={motif.accent2} strokeWidth="1.4" strokeDasharray="3 3" />
                        </>
                      )}
                      <text x="8" y="28" fontSize="15" fontWeight="800" fill={subjectMeta.color}>
                        {motif.symbol}
                      </text>
                    </svg>

                    <div className="relative z-10 flex items-start gap-3">
                      <span
                        className="w-10 h-10 rounded-xl text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 shadow-md ring-2 ring-white/40 dark:ring-white/15 tabular-nums"
                        style={{
                          background: `linear-gradient(135deg, ${subjectMeta.color}, ${motif.accent2})`,
                        }}
                      >
                        {chapterNum}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {/* Subject Badge */}
                          <span
                            className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border"
                            style={{
                              color: subjectMeta.color,
                              backgroundColor: subjectMeta.tint,
                              borderColor: `color-mix(in srgb, ${subjectMeta.color} 35%, transparent)`,
                            }}
                          >
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: subjectMeta.color }}
                            />
                            {subjectMeta.shortLabel}
                          </span>

                          {/* Pending / Solved Status Badge */}
                          {isSolved ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                              <CheckCircle2 size={11} /> Solved
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                              <Clock size={11} /> Pending
                            </span>
                          )}
                        </div>
                        <h4 className="font-display text-[15.5px] font-extrabold leading-snug pr-6">
                          {sheet.chapter}
                        </h4>
                        <p className="text-xs text-[var(--text-muted)] line-clamp-2 pr-4">
                          {sheet.subtitle}
                        </p>
                      </div>
                    </div>

                    <div className="relative z-10 space-y-3 pt-1">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          {isSolved ? (
                            <>
                              <span className="text-[var(--text-muted)]">
                                Score:{' '}
                                <strong className="text-[var(--text-primary)]">
                                  {stats.correct} / {stats.gradedTotal}
                                </strong>
                              </span>
                              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                {stats.accuracy}% accuracy
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="text-[var(--text-muted)]">
                                Attempted:{' '}
                                <strong className="text-[var(--text-primary)]">
                                  {stats.attempted} / {stats.total}
                                </strong>{' '}
                                ({stats.pct}%)
                              </span>
                              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                                {stats.elapsedSeconds > 0
                                  ? formatElapsedTime(stats.elapsedSeconds)
                                  : `${stats.total} Qs`}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--border-hairline)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${cardPct}%`,
                              background: isSolved
                                ? 'linear-gradient(90deg, #059669, #10B981)'
                                : `linear-gradient(90deg, ${subjectMeta.color}, ${motif.accent2})`,
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-hairline)]">
                        <span className="text-[11px] font-medium text-[var(--text-muted)]">
                          {isSolved ? 'Completed · Review ready' : 'Submit to mark Solved'}
                        </span>
                        <span className="ss-btn-primary h-8 px-3.5 text-xs inline-flex items-center gap-1.5">
                          {isSolved ? 'View Result' : stats.attempted > 0 ? 'Continue' : 'Start Sheet'}{' '}
                          <ArrowRight size={13} />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
