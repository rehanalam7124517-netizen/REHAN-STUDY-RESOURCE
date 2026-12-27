import React, { useMemo, useState } from 'react';
import {
  Atom,
  Beaker,
  Check,
  Copy,
  FlaskConical,
  Ruler,
  Search,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import {
  CHEM_CHEAT_PACKS,
  JEE_CONSTANTS,
  JEE_DIMENSIONS,
  PERIODIC_ESSENTIALS,
} from '../../data/jeeFoundationAndRef';

type RefTab = 'CONSTANTS' | 'DIMENSIONS' | 'PERIODIC' | 'CHEM';

const BLOCK_STYLES: Record<'s' | 'p' | 'd' | 'f', { color: string; bg: string; label: string }> = {
  s: { color: '#2563EB', bg: 'var(--hue-blue-bg)', label: 's-block' },
  p: { color: '#059669', bg: 'var(--hue-teal-bg)', label: 'p-block' },
  d: { color: '#7C3AED', bg: 'var(--hue-violet-bg)', label: 'd-block' },
  f: { color: '#D97706', bg: 'var(--hue-amber-bg)', label: 'f-block' },
};

export const ReferenceHubView: React.FC = () => {
  const { toast } = useApp();
  const [tab, setTab] = useState<RefTab>('CONSTANTS');
  const [search, setSearch] = useState('');
  const [blockFilter, setBlockFilter] = useState<'ALL' | 's' | 'p' | 'd' | 'f'>('ALL');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string, label: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1200);
    toast(`Copied ${label}`, 'success');
  };

  const q = search.trim().toLowerCase();

  const constants = useMemo(
    () =>
      JEE_CONSTANTS.filter(
        (c) => !q || `${c.symbol} ${c.name} ${c.value} ${c.unit} ${c.shortcut || ''}`.toLowerCase().includes(q)
      ),
    [q]
  );

  const dims = useMemo(
    () =>
      JEE_DIMENSIONS.filter(
        (d) => !q || `${d.quantity} ${d.unit} ${d.dim} ${d.trick}`.toLowerCase().includes(q)
      ),
    [q]
  );

  const elements = useMemo(
    () =>
      PERIODIC_ESSENTIALS.filter((el) => {
        if (blockFilter !== 'ALL' && el.block !== blockFilter) return false;
        if (!q) return true;
        return `${el.z} ${el.sym} ${el.name} ${el.config} ${el.ox}`.toLowerCase().includes(q);
      }),
    [q, blockFilter]
  );

  return (
    <div className="space-y-4">
      <PageBanner
        tone="sky"
        icon={Atom}
        title="JEE Reference Hub"
        subtitle="Pocket handbook for physical constants, SI dimensions, periodic essentials & inorganic/organic cheat series."
        statValue={String(JEE_CONSTANTS.length)}
        statLabel="Constants"
        secondaryStatValue={String(PERIODIC_ESSENTIALS.length)}
        secondaryStatLabel="Elements"
      />

      {/* Full-width single-line Tab Switcher + Search */}
      <div className="ss-card p-3 sm:p-4 space-y-2.5">
        <div className="ss-segment grid grid-cols-4 gap-1 w-full">
          {(
            [
              { id: 'CONSTANTS', label: 'Constants', icon: Sparkles },
              { id: 'DIMENSIONS', label: 'SI & Dim', icon: Ruler },
              { id: 'PERIODIC', label: 'Periodic', icon: Atom },
              { id: 'CHEM', label: 'Chem Pack', icon: FlaskConical },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`ss-segment-btn w-full h-8 text-[11px] sm:text-[12px] font-semibold inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                  tab === item.id
                    ? 'ss-segment-btn-active'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon size={12} className="hidden sm:inline shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab !== 'CHEM' && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  tab === 'CONSTANTS'
                    ? 'Search constant (e.g. Planck, R, Faraday)...'
                    : tab === 'DIMENSIONS'
                      ? 'Search quantity (e.g. Viscosity, Flux, G)...'
                      : 'Search element (e.g. Cr, 29, Copper, d-block)...'
                }
                className="ss-input pl-9 pr-3.5 h-9 text-[12.5px] w-full"
              />
            </div>
            {tab === 'PERIODIC' && (
              <ProSelect
                value={blockFilter}
                onChange={(v) => setBlockFilter(v as 'ALL' | 's' | 'p' | 'd' | 'f')}
                ariaLabel="Filter periodic block"
                fullWidth={false}
                align="right"
                className="w-36 shrink-0"
                options={[
                  { value: 'ALL', label: 'All Blocks' },
                  { value: 's', label: 's-block', color: BLOCK_STYLES.s.color },
                  { value: 'p', label: 'p-block', color: BLOCK_STYLES.p.color },
                  { value: 'd', label: 'd-block', color: BLOCK_STYLES.d.color },
                  { value: 'f', label: 'f-block', color: BLOCK_STYLES.f.color },
                ]}
              />
            )}
          </div>
        )}
      </div>

      {/* CONSTANTS */}
      {tab === 'CONSTANTS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {constants.map((c) => {
            const accent =
              c.category === 'PHY' ? '#2563EB' : c.category === 'CHEM' ? '#059669' : '#7C3AED';
            const copied = copiedKey === `c-${c.symbol}`;
            return (
              <button
                key={c.symbol}
                type="button"
                onClick={() => handleCopy(`c-${c.symbol}`, `${c.name}: ${c.value} ${c.unit}`, c.name)}
                className="ss-card ss-card-interactive relative overflow-hidden p-3 text-left space-y-1.5 group"
                style={{
                  background: `linear-gradient(150deg, color-mix(in srgb, ${accent} 8%, var(--surface-card)) 0%, var(--surface-card) 82%)`,
                  borderColor: `color-mix(in srgb, ${accent} 20%, transparent)`,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-math text-[15px] font-bold" style={{ color: accent }}>
                    {c.symbol}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                      {c.category}
                    </span>
                    {copied ? (
                      <Check size={12} className="text-emerald-500" />
                    ) : (
                      <Copy size={11} className="opacity-0 group-hover:opacity-70 text-[var(--text-muted)]" />
                    )}
                  </div>
                </div>
                <div className="text-[11.5px] font-semibold text-[var(--text-primary)] truncate">
                  {c.name}
                </div>
                <div className="font-math text-[12px] font-bold text-[var(--text-primary)]">
                  {c.value}{' '}
                  <span className="text-[10.5px] font-medium text-[var(--text-muted)]">{c.unit}</span>
                </div>
                {c.shortcut && (
                  <div className="text-[10px] text-[var(--accent-text)] font-medium">
                    Tip: {c.shortcut}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* SI UNITS & DIMENSIONS */}
      {tab === 'DIMENSIONS' && (
        <div className="ss-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 text-[var(--text-muted)] text-[11px]">
                  <th className="py-2.5 px-3.5 font-display font-bold">Quantity</th>
                  <th className="py-2.5 px-3 font-display font-bold">SI Unit</th>
                  <th className="py-2.5 px-3 font-display font-bold">Dimension</th>
                  <th className="py-2.5 px-3.5 font-display font-bold hidden sm:table-cell">Quick Trick</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {dims.map((row) => (
                  <tr
                    key={row.quantity}
                    onClick={() =>
                      handleCopy(`d-${row.quantity}`, `${row.quantity}: ${row.dim} (${row.unit})`, row.quantity)
                    }
                    className="hover:bg-[var(--surface-subtle)]/55 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 px-3.5 font-semibold text-[var(--text-primary)]">
                      {row.quantity}
                    </td>
                    <td className="py-2.5 px-3 font-math text-[11.5px] text-[var(--text-secondary)]">
                      {row.unit}
                    </td>
                    <td className="py-2.5 px-3 font-math text-[11.5px] font-bold text-[var(--accent-text)] whitespace-nowrap">
                      {row.dim}
                    </td>
                    <td className="py-2.5 px-3.5 text-[11px] text-[var(--text-muted)] hidden sm:table-cell">
                      {row.trick}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PERIODIC ESSENTIALS */}
      {tab === 'PERIODIC' && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-3 flex-wrap px-1 text-[10.5px] font-semibold">
            {(['s', 'p', 'd', 'f'] as const).map((b) => (
              <span key={b} className="inline-flex items-center gap-1.5" style={{ color: BLOCK_STYLES[b].color }}>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: BLOCK_STYLES[b].color }} />
                {BLOCK_STYLES[b].label}
              </span>
            ))}
            <span className="text-[var(--text-muted)]">· ★ = Exception config (asked in JEE!)</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {elements.map((el) => {
              const st = BLOCK_STYLES[el.block];
              return (
                <button
                  key={el.z}
                  type="button"
                  onClick={() =>
                    handleCopy(
                      `el-${el.z}`,
                      `${el.sym} (${el.name}): Z=${el.z}, Mass=${el.mass}, Config=${el.config}, Ox=${el.ox}`,
                      el.name
                    )
                  }
                  className="ss-card ss-card-interactive p-2.5 text-left space-y-0.5"
                  style={{
                    background: `linear-gradient(150deg, ${st.bg} 0%, var(--surface-card) 85%)`,
                    borderColor: `color-mix(in srgb, ${st.color} 24%, transparent)`,
                  }}
                >
                  <div className="flex items-center justify-between text-[10px] font-math">
                    <span className="font-bold" style={{ color: st.color }}>
                      {el.z}
                    </span>
                    <span className="text-[var(--text-muted)]">{el.mass}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-display text-[17px] font-extrabold leading-none text-[var(--text-primary)]">
                      {el.sym}
                    </span>
                    <span className="text-[10px] text-[var(--text-secondary)] truncate">{el.name}</span>
                  </div>
                  <div className="font-math text-[9.5px] text-[var(--accent-text)] font-semibold pt-0.5">
                    {el.config}
                  </div>
                  <div className="text-[9.5px] text-[var(--text-muted)] truncate">Ox: {el.ox}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* CHEMISTRY CHEAT PACKS */}
      {tab === 'CHEM' && (
        <div className="space-y-3">
          {CHEM_CHEAT_PACKS.map((pack) => (
            <div
              key={pack.title}
              className="ss-card relative overflow-hidden p-4 space-y-2"
              style={{
                background: `linear-gradient(145deg, color-mix(in srgb, ${pack.color} 8%, var(--surface-card)) 0%, var(--surface-card) 75%)`,
                borderColor: `color-mix(in srgb, ${pack.color} 24%, transparent)`,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white"
                    style={{ backgroundColor: pack.color }}
                  >
                    <Beaker size={14} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-[14px] font-bold text-[var(--text-primary)] truncate">
                      {pack.title}
                    </h3>
                    <div className="text-[10px] font-bold uppercase tracking-wider" style={{ color: pack.color }}>
                      {pack.tag}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(`pk-${pack.title}`, `${pack.title}: ${pack.rule}`, pack.title)}
                  className="ss-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
                  aria-label="Copy series"
                >
                  {copiedKey === `pk-${pack.title}` ? (
                    <Check size={14} className="text-emerald-500" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
              <div className="font-math text-[11.5px] sm:text-[12px] font-semibold text-[var(--text-primary)] rounded-xl bg-[var(--surface-subtle)]/80 border border-[var(--border-hairline)] p-3 leading-relaxed">
                {pack.rule}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)]">
                <strong className="text-[var(--text-primary)]">Exam Note:</strong> {pack.note}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
