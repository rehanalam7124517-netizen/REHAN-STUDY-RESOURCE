import React, { useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { BarChart2, Flame, Search, Sparkles, TrendingUp } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { JEE_CHAPTER_WEIGHTAGE, type WeightageTier } from '../../data/jeeWeightage';
import { FORMULA_SUBJECT_META, type FormulaSubject } from '../../data/jeeFormulas';

type ChapterHeat = 'NOT_STARTED' | 'WEAK' | 'REVISING' | 'STRONG';

const STORAGE_KEY = 'studysync_chapter_heat_v1';

const HEAT_META: Record<ChapterHeat, { label: string; color: string; bg: string }> = {
  NOT_STARTED: { label: 'Todo', color: '#64748B', bg: 'rgba(100,116,139,0.12)' },
  WEAK: { label: 'Weak', color: '#E11D48', bg: 'rgba(225,29,72,0.14)' },
  REVISING: { label: 'Revising', color: '#D97706', bg: 'rgba(217,119,6,0.14)' },
  STRONG: { label: 'Strong', color: '#059669', bg: 'rgba(5,150,105,0.14)' },
};

const TIER_META: Record<WeightageTier, { label: string; color: string }> = {
  S: { label: 'S-Tier', color: '#E11D48' },
  A: { label: 'A-Tier', color: '#7C3AED' },
  B: { label: 'B-Tier', color: '#0284C7' },
};

function loadHeat(): Record<string, ChapterHeat> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ChapterHeat>) : {};
  } catch {
    return {};
  }
}

export const WeightageView: React.FC = () => {
  const { toast } = useApp();
  const [heatMap, setHeatMap] = useState<Record<string, ChapterHeat>>(() => loadHeat());
  const [subject, setSubject] = useState<'ALL' | FormulaSubject>('ALL');
  const [classFilter, setClassFilter] = useState<'ALL' | '11' | '12'>('ALL');
  const [heatFilter, setHeatFilter] = useState<'ALL' | ChapterHeat>('ALL');
  const [search, setSearch] = useState('');

  const setChapterHeat = (id: string, next: ChapterHeat, title: string) => {
    setHeatMap((prev) => {
      const updated = { ...prev, [id]: next };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    if (next === 'STRONG') {
      try {
        void confetti({
          particleCount: 40,
          spread: 58,
          origin: { y: 0.7 },
          colors: ['#059669', '#0D9488', '#2563EB', '#F59E0B'],
        });
      } catch {
        // ignore
      }
      toast(`${title} marked Strong!`, 'success');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return JEE_CHAPTER_WEIGHTAGE.filter((c) => {
      const st = heatMap[c.id] || 'NOT_STARTED';
      if (subject !== 'ALL' && c.subject !== subject) return false;
      if (classFilter !== 'ALL' && c.classLevel !== classFilter) return false;
      if (heatFilter !== 'ALL' && st !== heatFilter) return false;
      if (q && !`${c.chapter} ${c.tip} ${c.subject}`.toLowerCase().includes(q)) return false;
      return true;
    }).sort((a, b) => b.weightPct - a.weightPct);
  }, [heatMap, subject, classFilter, heatFilter, search]);

  const stats = useMemo(() => {
    let strong = 0;
    let weak = 0;
    let revising = 0;
    let weightedStrong = 0;
    let totalWeight = 0;
    for (const c of JEE_CHAPTER_WEIGHTAGE) {
      totalWeight += c.weightPct;
      const st = heatMap[c.id] || 'NOT_STARTED';
      if (st === 'STRONG') {
        strong++;
        weightedStrong += c.weightPct;
      } else if (st === 'WEAK') weak++;
      else if (st === 'REVISING') {
        revising++;
        weightedStrong += c.weightPct * 0.5;
      }
    }
    const readiness = Math.round((weightedStrong / Math.max(1, totalWeight)) * 100);
    return { strong, weak, revising, readiness };
  }, [heatMap]);

  return (
    <div className="space-y-4">
      <PageBanner
        tone="amber"
        icon={BarChart2}
        title="Weightage & Heat Map"
        subtitle="Prioritize S-Tier JEE Main & Advanced chapters and track your strength heat live."
        statValue={`${stats.readiness}%`}
        statLabel="Weighted Ready"
        secondaryStatValue={`${stats.weak}`}
        secondaryStatLabel="Weak"
      />

      {/* Heat Summary Strip */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Strong', count: stats.strong, color: '#059669', bg: 'var(--hue-teal-bg)', filter: 'STRONG' as ChapterHeat },
          { label: 'Revising', count: stats.revising, color: '#D97706', bg: 'var(--hue-amber-bg)', filter: 'REVISING' as ChapterHeat },
          { label: 'Weak', count: stats.weak, color: '#E11D48', bg: 'var(--hue-rose-bg)', filter: 'WEAK' as ChapterHeat },
        ].map((tile) => (
          <button
            key={tile.label}
            type="button"
            onClick={() => setHeatFilter((cur) => (cur === tile.filter ? 'ALL' : tile.filter))}
            className={`ss-card ss-card-interactive p-3 text-left ${heatFilter === tile.filter ? 'ring-2' : ''}`}
            style={{
              background: `linear-gradient(145deg, ${tile.bg} 0%, var(--surface-card) 85%)`,
              borderColor: `color-mix(in srgb, ${tile.color} 26%, transparent)`,
              ['--tw-ring-color' as string]: tile.color,
            }}
          >
            <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tile.color }}>
              {tile.label}
            </div>
            <div className="font-display text-xl font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
              {tile.count}
            </div>
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="ss-card p-3 sm:p-4 space-y-2.5">
        <div className="relative w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chapter (e.g. Modern Physics, GOC, Vectors)..."
            className="ss-input pl-9 pr-3.5 h-9 text-[12.5px] w-full"
          />
        </div>
        <div className="grid grid-cols-3 gap-1.5 w-full">
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value as 'ALL' | FormulaSubject)}
            className="ss-input px-2 h-9 text-[12px] w-full"
            aria-label="Filter subject"
          >
            <option value="ALL">All Subjects</option>
            <option value="PHYSICS">Physics</option>
            <option value="CHEMISTRY">Chemistry</option>
            <option value="MATHS">Maths</option>
          </select>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value as 'ALL' | '11' | '12')}
            className="ss-input px-2 h-9 text-[12px] w-full"
            aria-label="Filter class"
          >
            <option value="ALL">All Class</option>
            <option value="11">Class 11th</option>
            <option value="12">Class 12th</option>
          </select>
          <select
            value={heatFilter}
            onChange={(e) => setHeatFilter(e.target.value as 'ALL' | ChapterHeat)}
            className="ss-input px-2 h-9 text-[12px] w-full"
            aria-label="Filter status"
          >
            <option value="ALL">All Status</option>
            <option value="WEAK">Weak</option>
            <option value="REVISING">Revising</option>
            <option value="STRONG">Strong</option>
            <option value="NOT_STARTED">Todo</option>
          </select>
        </div>
      </div>

      {/* Chapter Weightage Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((item) => {
          const meta = FORMULA_SUBJECT_META[item.subject];
          const status = heatMap[item.id] || 'NOT_STARTED';
          const hm = HEAT_META[status];
          const tm = TIER_META[item.tier];
          return (
            <div
              key={item.id}
              className="ss-card relative overflow-hidden p-3.5 space-y-2.5"
              style={{
                background: `linear-gradient(150deg, color-mix(in srgb, ${meta.color} 7%, var(--surface-card)) 0%, var(--surface-card) 78%)`,
                borderColor: `color-mix(in srgb, ${hm.color} 28%, transparent)`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap text-[10px] font-bold uppercase tracking-wider">
                    <span style={{ color: meta.color }}>{meta.short} · {item.classLevel}th</span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span style={{ color: tm.color }}>{tm.label}</span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span className="text-[var(--text-muted)]">{item.avgQuestions}</span>
                  </div>
                  <h4 className="font-display text-[14px] font-bold text-[var(--text-primary)] leading-snug">
                    {item.chapter}
                  </h4>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-math text-[15px] font-bold leading-none" style={{ color: tm.color }}>
                    {item.weightPct}%
                  </div>
                  <div className="text-[9px] font-semibold text-[var(--text-muted)] uppercase mt-0.5">
                    Weight
                  </div>
                </div>
              </div>

              {/* Weightage bar */}
              <div className="h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(100, item.weightPct * 7.5)}%`,
                    background: `linear-gradient(90deg, ${meta.color} 0%, ${tm.color} 100%)`,
                  }}
                />
              </div>

              <p className="text-[11px] text-[var(--text-secondary)] leading-snug inline-flex items-start gap-1.5">
                {item.tier === 'S' ? (
                  <Flame size={12} className="text-rose-500 shrink-0 mt-0.5" />
                ) : (
                  <TrendingUp size={12} className="text-violet-500 shrink-0 mt-0.5" />
                )}
                <span>{item.tip}</span>
              </p>

              {/* Status segmented toggle */}
              <div className="grid grid-cols-4 gap-1 pt-0.5">
                {(['NOT_STARTED', 'WEAK', 'REVISING', 'STRONG'] as ChapterHeat[]).map((st) => {
                  const active = status === st;
                  const sMeta = HEAT_META[st];
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setChapterHeat(item.id, st, item.chapter)}
                      className={`h-7 rounded-lg text-[10.5px] font-bold transition-all active:scale-95 ${
                        active ? 'text-white shadow-xs' : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                      style={active ? { backgroundColor: sMeta.color } : undefined}
                    >
                      {sMeta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)] pt-1">
        <Sparkles size={12} className="text-amber-500" />
        <span>Focus first on S-Tier chapters marked Weak for the fastest score jump!</span>
      </div>
    </div>
  );
};
