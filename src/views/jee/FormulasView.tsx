import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Layers,
  List,
  Search,
  Sigma,
  Sparkles,
  Star,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { FormulaPracticePanel } from '../../components/jee/FormulaPracticePanel';
import {
  FORMULA_SUBJECT_META,
  JEE_FORMULAS,
  type FormulaClass,
  type FormulaExam,
  type FormulaSubject,
  type JeeFormula,
} from '../../data/jeeFormulas';

const SAVED_KEY = 'studysync_saved_formulas';
const DONE_KEY = 'studysync_revised_formulas';

function loadIdSet(key: string): Set<string> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveIdSet(key: string, next: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(next)));
  } catch {
    // ignore storage quota errors
  }
}

type ShowFilter = 'ALL' | 'HIGH_YIELD' | 'SAVED' | 'REVISED';

export const FormulasView: React.FC = () => {
  const { toast } = useApp();
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState<'ALL' | FormulaSubject>('ALL');
  const [classFilter, setClassFilter] = useState<'ALL' | FormulaClass>('ALL');
  const [examFilter, setExamFilter] = useState<'ALL' | FormulaExam>('ALL');
  const [showFilter, setShowFilter] = useState<ShowFilter>('ALL');
  const [viewMode, setViewMode] = useState<'browse' | 'flashcards' | 'quiz'>('browse');

  const [savedIds, setSavedIds] = useState<Set<string>>(() => loadIdSet(SAVED_KEY));
  const [revisedIds, setRevisedIds] = useState<Set<string>>(() => loadIdSet(DONE_KEY));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveIdSet(SAVED_KEY, next);
      return next;
    });
  };

  const toggleRevised = (id: string) => {
    setRevisedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      saveIdSet(DONE_KEY, next);
      return next;
    });
  };

  const copyFormula = (f: JeeFormula) => {
    const text = `${f.title}: ${f.expr}${f.note ? ` (${f.note})` : ''}`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedId(f.id);
    window.setTimeout(() => setCopiedId((cur) => (cur === f.id ? null : cur)), 1400);
    toast(`Copied ${f.title}`, 'success');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return JEE_FORMULAS.filter((f) => {
      if (subject !== 'ALL' && f.subject !== subject) return false;
      if (classFilter !== 'ALL' && f.classLevel !== classFilter) return false;
      if (examFilter !== 'ALL' && f.examLevel !== examFilter) return false;
      if (showFilter === 'HIGH_YIELD' && !f.isHighYield) return false;
      if (showFilter === 'SAVED' && !savedIds.has(f.id)) return false;
      if (showFilter === 'REVISED' && !revisedIds.has(f.id)) return false;
      if (q) {
        const hay = `${f.title} ${f.expr} ${f.chapter} ${f.note || ''} ${f.subject} class ${f.classLevel} ${f.examLevel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [search, subject, classFilter, examFilter, showFilter, savedIds, revisedIds]);

  // Group by subject + chapter preserving dataset order
  const grouped = useMemo(() => {
    const map = new Map<string, { subject: FormulaSubject; chapter: string; items: JeeFormula[] }>();
    for (const f of filtered) {
      const key = `${f.subject}::${f.chapter}`;
      let group = map.get(key);
      if (!group) {
        group = { subject: f.subject, chapter: f.chapter, items: [] };
        map.set(key, group);
      }
      group.items.push(f);
    }
    return Array.from(map.values());
  }, [filtered]);

  const highYieldCount = useMemo(
    () => JEE_FORMULAS.filter((f) => f.isHighYield).length,
    []
  );

  const countByClassAndExam = useMemo(() => {
    const c10 = JEE_FORMULAS.filter((f) => f.classLevel === '10').length;
    const c11 = JEE_FORMULAS.filter((f) => f.classLevel === '11').length;
    const c12 = JEE_FORMULAS.filter((f) => f.classLevel === '12').length;
    const main = JEE_FORMULAS.filter((f) => f.examLevel === 'MAIN').length;
    const adv = JEE_FORMULAS.filter((f) => f.examLevel === 'ADVANCED').length;
    return { c10, c11, c12, main, adv };
  }, []);

  return (
    <div className="space-y-4">
      <PageBanner
        tone="violet"
        icon={Sigma}
        title="Formula Vault"
        subtitle="Class 10 Bridge, Class 11, Class 12, JEE Main & Advanced formula handbook — tap any card to copy."
        statValue={String(JEE_FORMULAS.length)}
        statLabel="Formulas"
        secondaryStatValue={`${revisedIds.size}/${JEE_FORMULAS.length}`}
        secondaryStatLabel="Revised"
      />

      {/* Full-width Mode Switcher: Browse | Flashcards | Quiz */}
      <div className="ss-segment grid grid-cols-3 gap-1 w-full">
        {(
          [
            { id: 'browse', label: 'Formula List', icon: List },
            { id: 'flashcards', label: 'Flashcards', icon: Layers },
            { id: 'quiz', label: 'Quick Quiz', icon: Brain },
          ] as const
        ).map((m) => {
          const Icon = m.icon;
          const active = viewMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`ss-segment-btn w-full h-9 text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
                active
                  ? 'ss-segment-btn-active'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={14} />
              {m.label}
            </button>
          );
        })}
      </div>

      {/* Quick Class / Exam Summary Strip */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {[
          {
            label: '10th',
            value: countByClassAndExam.c10,
            color: '#059669',
            bg: 'var(--hue-teal-bg)',
            active: classFilter === '10',
            onClick: () => setClassFilter((v) => (v === '10' ? 'ALL' : '10')),
          },
          {
            label: '11th',
            value: countByClassAndExam.c11,
            color: '#2563EB',
            bg: 'var(--hue-blue-bg)',
            active: classFilter === '11',
            onClick: () => setClassFilter((v) => (v === '11' ? 'ALL' : '11')),
          },
          {
            label: '12th',
            value: countByClassAndExam.c12,
            color: '#0D9488',
            bg: 'var(--hue-teal-bg)',
            active: classFilter === '12',
            onClick: () => setClassFilter((v) => (v === '12' ? 'ALL' : '12')),
          },
          {
            label: 'JEE Main',
            value: countByClassAndExam.main,
            color: '#4F46E5',
            bg: 'var(--hue-violet-bg)',
            active: examFilter === 'MAIN',
            onClick: () => setExamFilter((v) => (v === 'MAIN' ? 'ALL' : 'MAIN')),
          },
          {
            label: 'JEE Adv',
            value: countByClassAndExam.adv,
            color: '#D97706',
            bg: 'var(--hue-amber-bg)',
            active: examFilter === 'ADVANCED',
            onClick: () => setExamFilter((v) => (v === 'ADVANCED' ? 'ALL' : 'ADVANCED')),
          },
        ].map((tile) => (
          <button
            key={tile.label}
            type="button"
            onClick={tile.onClick}
            className={`ss-card ss-card-interactive p-2.5 sm:p-3 text-left transition-all ${
              tile.active ? 'ring-2' : ''
            }`}
            style={{
              background: `linear-gradient(145deg, ${tile.bg} 0%, var(--surface-card) 86%)`,
              borderColor: tile.active
                ? tile.color
                : `color-mix(in srgb, ${tile.color} 22%, transparent)`,
              ['--tw-ring-color' as string]: tile.color,
            }}
          >
            <div
              className="text-[10px] font-bold tracking-wide uppercase truncate"
              style={{ color: tile.color }}
            >
              {tile.label}
            </div>
            <div className="font-display text-lg sm:text-xl font-bold tabular-nums leading-tight mt-0.5 text-[var(--text-primary)]">
              {tile.value}
            </div>
          </button>
        ))}
      </div>

      {/* Full-width Search + Single-line Filter Controls */}
      <div className="ss-card p-3 sm:p-4 space-y-2.5">
        <div className="relative w-full">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search formula, chapter, law, or symbol (e.g. Nernst, Projectile, King)..."
            className="ss-input pl-9 pr-3.5 h-9 text-[12.5px] w-full"
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5 w-full">
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as 'ALL' | FormulaClass)}
            className="ss-input px-2 h-9 text-[12px] w-full min-w-0"
            aria-label="Filter class"
          >
            <option value="ALL">All Class</option>
            <option value="10">Class 10th</option>
            <option value="11">Class 11th</option>
            <option value="12">Class 12th</option>
          </select>

          <select
            value={examFilter}
            onChange={(e) => setExamFilter(e.target.value as 'ALL' | FormulaExam)}
            className="ss-input px-2 h-9 text-[12px] w-full min-w-0"
            aria-label="Filter exam level"
          >
            <option value="ALL">Main + Adv</option>
            <option value="MAIN">JEE Main</option>
            <option value="ADVANCED">JEE Advanced</option>
          </select>

          <select
            value={showFilter}
            onChange={(e) => setShowFilter(e.target.value as ShowFilter)}
            className="ss-input px-2 h-9 text-[12px] w-full min-w-0"
            aria-label="Filter formula subset"
          >
            <option value="ALL">All ({JEE_FORMULAS.length})</option>
            <option value="HIGH_YIELD">Most Imp ({highYieldCount})</option>
            <option value="SAVED">Saved ({savedIds.size})</option>
            <option value="REVISED">Revised ({revisedIds.size})</option>
          </select>
        </div>

        {/* Full-width Subject Segmented Switcher */}
        <div className="ss-segment grid grid-cols-4 gap-1 w-full">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'PHYSICS', label: 'Physics' },
              { id: 'CHEMISTRY', label: 'Chemistry' },
              { id: 'MATHS', label: 'Maths' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubject(tab.id)}
              className={`ss-segment-btn w-full h-8 text-[11.5px] font-semibold whitespace-nowrap ${
                subject === tab.id
                  ? 'ss-segment-btn-active'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results Meta */}
      <div className="flex items-center justify-between px-1 text-[11.5px] text-[var(--text-muted)]">
        <span className="tabular-nums">
          Showing <strong className="text-[var(--text-primary)]">{filtered.length}</strong> formulas
          across <strong className="text-[var(--text-primary)]">{grouped.length}</strong> chapters
        </span>
        {(subject !== 'ALL' ||
          classFilter !== 'ALL' ||
          examFilter !== 'ALL' ||
          showFilter !== 'ALL' ||
          search.trim() !== '') && (
          <button
            type="button"
            onClick={() => {
              setSubject('ALL');
              setClassFilter('ALL');
              setExamFilter('ALL');
              setShowFilter('ALL');
              setSearch('');
            }}
            className="font-semibold text-[var(--accent-text)] hover:underline"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Flashcards / Quiz Panel OR Formula Chapters */}
      {viewMode !== 'browse' ? (
        <FormulaPracticePanel
          mode={viewMode}
          formulas={filtered}
          revisedIds={revisedIds}
          onMarkRevised={(id) => {
            setRevisedIds((prev) => {
              if (prev.has(id)) return prev;
              const next = new Set(prev);
              next.add(id);
              saveIdSet(DONE_KEY, next);
              return next;
            });
          }}
          toast={toast}
        />
      ) : grouped.length === 0 ? (
        <div className="ss-card p-10 text-center space-y-2 relative overflow-hidden">
          <svg viewBox="0 0 120 74" className="w-24 h-16 mx-auto opacity-90" aria-hidden="true">
            <ellipse cx="60" cy="39" rx="44" ry="26" fill="rgba(124,58,237,0.12)" />
            <text
              x="60"
              y="46"
              textAnchor="middle"
              fontSize="30"
              fontWeight="800"
              fill="#7C3AED"
              opacity="0.85"
            >
              ∑
            </text>
            <path d="M90 18 L92 23 L97 25 L92 27 L90 32 L88 27 L83 25 L88 23 Z" fill="#F59E0B" />
            <circle cx="28" cy="28" r="2.8" fill="#2563EB" opacity="0.65" />
            <circle cx="94" cy="52" r="2.4" fill="#10B981" opacity="0.65" />
          </svg>
          <p className="font-display text-sm font-semibold">No matching formulas</p>
          <p className="text-xs text-[var(--text-muted)]">
            Try changing the class, exam level, or search keywords.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map((group) => {
            const meta = FORMULA_SUBJECT_META[group.subject];
            return (
              <section key={`${group.subject}-${group.chapter}`} className="space-y-2">
                <div
                  className="relative overflow-hidden rounded-xl px-3 py-1.5 flex items-center justify-between gap-2 border"
                  style={{
                    background: `linear-gradient(90deg, ${meta.bg} 0%, transparent 90%)`,
                    borderColor: `color-mix(in srgb, ${meta.color} 20%, transparent)`,
                  }}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 80 28"
                    className="pointer-events-none absolute right-2 top-0 h-full w-auto opacity-20"
                    style={{ color: meta.color }}
                  >
                    {group.subject === 'PHYSICS' ? (
                      <g fill="none" stroke="currentColor" strokeWidth="1.2">
                        <ellipse cx="52" cy="14" rx="22" ry="7" transform="rotate(-14 52 14)" />
                        <ellipse cx="52" cy="14" rx="22" ry="7" transform="rotate(14 52 14)" />
                        <circle cx="52" cy="14" r="2.2" fill="currentColor" stroke="none" />
                      </g>
                    ) : group.subject === 'CHEMISTRY' ? (
                      <g fill="none" stroke="currentColor" strokeWidth="1.2">
                        <polygon points="52,3 63,9 63,21 52,27 41,21 41,9" />
                        <circle cx="52" cy="15" r="4" strokeDasharray="2 2" />
                      </g>
                    ) : (
                      <g fill="none" stroke="currentColor" strokeWidth="1.3">
                        <path d="M22,22 Q36,4 50,18 T76,8" />
                        <circle cx="50" cy="18" r="2.2" fill="currentColor" stroke="none" />
                      </g>
                    )}
                  </svg>
                  <div className="relative z-10 flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                      style={{ backgroundColor: meta.color }}
                    />
                    <h3 className="font-display text-[13px] font-bold tracking-tight text-[var(--text-primary)] truncate">
                      {group.chapter}
                    </h3>
                    <span
                      className="text-[9.5px] font-bold uppercase tracking-wider shrink-0"
                      style={{ color: meta.color }}
                    >
                      {meta.short}
                    </span>
                  </div>
                  <span className="relative z-10 text-[11px] font-semibold text-[var(--text-muted)] tabular-nums shrink-0">
                    {group.items.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {group.items.map((f) => {
                    const isSaved = savedIds.has(f.id);
                    const isDone = revisedIds.has(f.id);
                    const isCopied = copiedId === f.id;
                    const levelColor = f.examLevel === 'ADVANCED' ? '#D97706' : meta.color;

                    return (
                      <div
                        key={f.id}
                        className={`ss-card ss-card-interactive relative overflow-hidden p-3 flex flex-col justify-between gap-2 transition-all ${
                          isDone ? 'ring-1 ring-emerald-500/35' : ''
                        }`}
                        style={{
                          background: `linear-gradient(150deg, color-mix(in srgb, ${meta.color} ${
                            f.isHighYield ? '10%' : '6%'
                          }, var(--surface-card)) 0%, var(--surface-card) 75%)`,
                          borderColor: `color-mix(in srgb, ${levelColor} ${
                            f.examLevel === 'ADVANCED' ? '30%' : '18%'
                          }, transparent)`,
                        }}
                      >
                        {/* Soft decorative corner glow */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-4 -bottom-4 w-14 h-14 rounded-full opacity-[0.14]"
                          style={{ backgroundColor: levelColor }}
                        />

                        {/* Header meta + quick actions */}
                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0 text-[10px] font-bold tracking-wider uppercase">
                            <span style={{ color: meta.color }}>Class {f.classLevel}</span>
                            <span className="text-[var(--text-muted)]">·</span>
                            <span style={{ color: f.examLevel === 'ADVANCED' ? '#D97706' : 'var(--text-muted)' }}>
                              {f.examLevel === 'ADVANCED' ? 'JEE Adv' : 'JEE Main'}
                            </span>
                            {f.isHighYield && (
                              <Star
                                size={11}
                                className="text-amber-500 fill-amber-400 shrink-0"
                                aria-label="Most important"
                              />
                            )}
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => toggleSaved(f.id)}
                              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                                isSaved
                                  ? 'text-amber-500 bg-amber-500/12'
                                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'
                              }`}
                              aria-label={isSaved ? 'Remove bookmark' : 'Save formula'}
                              title={isSaved ? 'Saved' : 'Save formula'}
                            >
                              <Bookmark size={13} className={isSaved ? 'fill-current' : ''} />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleRevised(f.id)}
                              className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors ${
                                isDone
                                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/12'
                                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'
                              }`}
                              aria-label={isDone ? 'Unmark revised' : 'Mark revised'}
                              title={isDone ? 'Revised' : 'Mark revised'}
                            >
                              <CheckCircle2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Formula body — tap to copy */}
                        <button
                          type="button"
                          onClick={() => copyFormula(f)}
                          className="relative z-10 text-left space-y-1 group"
                        >
                          <div className="text-[11.5px] font-semibold text-[var(--text-secondary)] flex items-center justify-between gap-2">
                            <span className="truncate">{f.title}</span>
                            {isCopied ? (
                              <Check size={12} className="text-emerald-500 shrink-0" />
                            ) : (
                              <Copy
                                size={11}
                                className="opacity-0 group-hover:opacity-70 text-[var(--text-muted)] transition-opacity shrink-0"
                              />
                            )}
                          </div>
                          <div className="font-math text-[12px] sm:text-[12.5px] font-semibold text-[var(--text-primary)] leading-snug break-words">
                            {f.expr}
                          </div>
                          {f.note && (
                            <p className="text-[10.5px] text-[var(--text-muted)] leading-snug">
                              {f.note}
                            </p>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Subtle footer tip */}
      <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-2">
        <Sparkles size={12} className="text-amber-500" />
        <span>Starred formulas are highest-weightage for JEE Main &amp; Advanced. Tap any card to copy.</span>
      </div>
    </div>
  );
};
