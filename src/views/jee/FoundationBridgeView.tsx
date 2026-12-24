import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import {
  FOUNDATION_BRIDGE,
  TRIG_VALUES_TABLE,
  type FoundationBridgeItem,
} from '../../data/jeeFoundationAndRef';
import { FORMULA_SUBJECT_META, type FormulaSubject } from '../../data/jeeFormulas';

const STORAGE_KEY = 'studysync_foundation_mastered';

function loadSet(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

export const FoundationBridgeView: React.FC = () => {
  const { navigate, toast } = useApp();
  const [subject, setSubject] = useState<'ALL' | FormulaSubject>('ALL');
  const [search, setSearch] = useState('');
  const [mastered, setMastered] = useState<Set<string>>(() => loadSet());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const toggleMastered = (id: string) => {
    setMastered((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return FOUNDATION_BRIDGE.filter((item) => {
      if (subject !== 'ALL' && item.subject !== subject) return false;
      if (q) {
        const hay = `${item.class10Topic} ${item.usedIn} ${item.coreRule} ${item.keyExpr} ${item.tip}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [subject, search]);

  const copyCard = (item: FoundationBridgeItem) => {
    const txt = `${item.class10Topic}: ${item.keyExpr} (${item.usedIn})`;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(txt).catch(() => {});
    }
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId((cur) => (cur === item.id ? null : cur)), 1300);
    toast(`Copied ${item.class10Topic}`, 'success');
  };

  const pct = Math.round((mastered.size / FOUNDATION_BRIDGE.length) * 100);

  return (
    <div className="space-y-4">
      <PageBanner
        tone="teal"
        icon={Layers}
        title="Class 10 Bridge"
        subtitle="Master the exact Class 10th concepts that directly power Class 11, Class 12 & JEE."
        statValue={`${mastered.size}/${FOUNDATION_BRIDGE.length}`}
        statLabel="Mastered"
        secondaryStatValue={`${pct}%`}
        secondaryStatLabel="Ready"
        action={
          <button
            type="button"
            onClick={() => navigate('formulas')}
            className="h-8 px-3 rounded-full bg-white/18 hover:bg-white/28 border border-white/28 text-[11.5px] font-semibold text-white inline-flex items-center gap-1 transition whitespace-nowrap"
          >
            Formula Vault <ArrowRight size={13} />
          </button>
        }
      />

      {/* Search + Full-width Subject Segmented Bar */}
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
            placeholder="Search 10th topic or 11th/12th target (e.g. Ohm, Trig, IUPAC)..."
            className="ss-input pl-9 pr-3.5 h-9 text-[12.5px] w-full"
          />
        </div>
        <div className="ss-segment grid grid-cols-4 gap-1 w-full">
          {(
            [
              { id: 'ALL', label: 'All' },
              { id: 'PHYSICS', label: 'Physics' },
              { id: 'CHEMISTRY', label: 'Chemistry' },
              { id: 'MATHS', label: 'Maths' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubject(t.id)}
              className={`ss-segment-btn w-full h-8 text-[11.5px] font-semibold whitespace-nowrap ${
                subject === t.id
                  ? 'ss-segment-btn-active'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive ASTC Quadrant + Trig Exact Values Table (shown on All & Maths) */}
      {(subject === 'ALL' || subject === 'MATHS') && !search.trim() && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2 ss-card p-3.5 sm:p-4 space-y-2.5 overflow-hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <Sparkles size={13} />
                </span>
                <h3 className="font-display text-[14px] font-bold">
                  Exact Trig Table (+ Physics 37° &amp; 53°)
                </h3>
              </div>
              <span className="text-[10.5px] font-medium text-[var(--text-muted)]">
                Daily JEE Essential
              </span>
            </div>

            <div className="overflow-x-auto -mx-1 px-1">
              <table className="w-full text-center border-collapse font-math text-[11px] sm:text-[11.5px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                    <th className="py-1.5 px-1.5 text-left font-display font-bold">Ratio</th>
                    {['0°', '30°', '37°★', '45°', '53°★', '60°', '90°'].map((deg) => (
                      <th
                        key={deg}
                        className={`py-1.5 px-1.5 font-bold whitespace-nowrap ${
                          deg.includes('★') ? 'text-amber-600 dark:text-amber-400' : ''
                        }`}
                      >
                        {deg}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {TRIG_VALUES_TABLE.map((row) => (
                    <tr key={row.fn} className="hover:bg-[var(--surface-subtle)]/50 transition-colors">
                      <td className="py-1.5 px-1.5 text-left font-bold text-[var(--accent-text)] whitespace-nowrap">
                        {row.fn}
                      </td>
                      <td className="py-1.5 px-1.5">{row.a0}</td>
                      <td className="py-1.5 px-1.5">{row.a30}</td>
                      <td className="py-1.5 px-1.5 font-semibold text-amber-600 dark:text-amber-400">
                        {row.a37}
                      </td>
                      <td className="py-1.5 px-1.5">{row.a45}</td>
                      <td className="py-1.5 px-1.5 font-semibold text-amber-600 dark:text-amber-400">
                        {row.a53}
                      </td>
                      <td className="py-1.5 px-1.5">{row.a60}</td>
                      <td className="py-1.5 px-1.5">{row.a90}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ASTC Sign Quadrant Diagram */}
          <div className="ss-card p-3.5 sm:p-4 flex flex-col items-center justify-between gap-2 relative overflow-hidden">
            <div className="w-full flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <Compass size={13} />
              </span>
              <h3 className="font-display text-[14px] font-bold">ASTC Sign Rule</h3>
            </div>
            <svg viewBox="0 0 180 140" className="w-44 h-32">
              <line x1="90" y1="10" x2="90" y2="130" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
              <line x1="16" y1="70" x2="164" y2="70" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1.5" />
              <rect x="94" y="16" width="62" height="48" rx="10" fill="#10B981" fillOpacity="0.14" />
              <rect x="24" y="16" width="62" height="48" rx="10" fill="#2563EB" fillOpacity="0.14" />
              <rect x="24" y="76" width="62" height="48" rx="10" fill="#7C3AED" fillOpacity="0.14" />
              <rect x="94" y="76" width="62" height="48" rx="10" fill="#F59E0B" fillOpacity="0.15" />
              <text x="125" y="38" textAnchor="middle" fontSize="13" fontWeight="800" fill="#059669">ALL +</text>
              <text x="125" y="54" textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.65">0°–90° (I)</text>
              <text x="55" y="38" textAnchor="middle" fontSize="13" fontWeight="800" fill="#2563EB">sin +</text>
              <text x="55" y="54" textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.65">90°–180° (II)</text>
              <text x="55" y="98" textAnchor="middle" fontSize="13" fontWeight="800" fill="#7C3AED">tan +</text>
              <text x="55" y="114" textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.65">180°–270° (III)</text>
              <text x="125" y="98" textAnchor="middle" fontSize="13" fontWeight="800" fill="#D97706">cos +</text>
              <text x="125" y="114" textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.65">270°–360° (IV)</text>
            </svg>
            <p className="text-[10.5px] text-[var(--text-muted)] text-center">
              “Add Sugar To Coffee” — reciprocal follows same sign
            </p>
          </div>
        </div>
      )}

      {/* Bridge Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((item) => {
          const meta = FORMULA_SUBJECT_META[item.subject];
          const isDone = mastered.has(item.id);
          const isCopied = copiedId === item.id;
          return (
            <div
              key={item.id}
              className={`ss-card ss-card-interactive relative overflow-hidden p-4 flex flex-col justify-between gap-2.5 ${
                isDone ? 'ring-1 ring-emerald-500/40' : ''
              }`}
              style={{
                background: `linear-gradient(148deg, color-mix(in srgb, ${meta.color} 8%, var(--surface-card)) 0%, var(--surface-card) 72%)`,
                borderColor: `color-mix(in srgb, ${meta.color} 22%, transparent)`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap text-[9.5px] font-bold uppercase tracking-wider">
                    <span style={{ color: meta.color }}>{meta.short} · 10th Base</span>
                    <span className="text-[var(--text-muted)]">·</span>
                    <span
                      style={{
                        color:
                          item.importance === 'CRITICAL'
                            ? '#E11D48'
                            : item.importance === 'HIGH'
                              ? '#D97706'
                              : '#0D9488',
                      }}
                    >
                      {item.importance}
                    </span>
                  </div>
                  <h4 className="font-display text-[14.5px] font-bold leading-snug text-[var(--text-primary)]">
                    {item.class10Topic}
                  </h4>
                  <p className="text-[11px] font-semibold text-[var(--accent-text)] inline-flex items-center gap-1">
                    <ArrowRight size={11} /> {item.usedIn}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleMastered(item.id)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                    isDone
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)]'
                  }`}
                  title={isDone ? 'Mastered' : 'Mark mastered'}
                  aria-label="Toggle mastered"
                >
                  <CheckCircle2 size={16} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => copyCard(item)}
                className="w-full text-left rounded-xl px-3 py-2 bg-[var(--surface-subtle)]/75 border border-[var(--border-hairline)] hover:border-[var(--accent-ring)] transition-colors group"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-math text-[11.5px] font-semibold text-[var(--text-primary)] leading-relaxed break-words">
                    {item.keyExpr}
                  </span>
                  {isCopied ? (
                    <Check size={12} className="text-emerald-500 shrink-0" />
                  ) : (
                    <Copy
                      size={12}
                      className="text-[var(--text-muted)] opacity-0 group-hover:opacity-80 shrink-0 transition-opacity"
                    />
                  )}
                </div>
              </button>

              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)]">JEE Tip:</strong> {item.tip}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
