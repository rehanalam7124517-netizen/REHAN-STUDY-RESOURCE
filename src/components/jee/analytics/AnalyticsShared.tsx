import React from 'react';
import { BarChart3 } from 'lucide-react';

export const ChartTooltipFrame: React.FC<{
  title?: string;
  subtitle?: string;
  rows: Array<{ label: string; value: string; color?: string }>;
}> = ({ title, subtitle, rows }) => (
  <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-card)] px-3 py-2.5 shadow-lg text-xs min-w-[160px]">
    {title && (
      <div className="font-semibold text-[var(--text-primary)] leading-snug">{title}</div>
    )}
    {subtitle && (
      <div className="text-[11px] text-[var(--text-muted)] mb-1.5">{subtitle}</div>
    )}
    <div className="space-y-1 mt-1">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            {r.color && (
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: r.color }}
              />
            )}
            {r.label}
          </span>
          <span className="font-semibold tabular-nums text-[var(--text-primary)]">
            {r.value}
          </span>
        </div>
      ))}
    </div>
  </div>
);

export const AnalyticsEmptyState: React.FC<{
  title: string;
  description: string;
  compact?: boolean;
}> = ({ title, description, compact = false }) => (
  <div
    className={`flex flex-col items-center justify-center text-center px-4 rounded-xl bg-[var(--surface-subtle)]/65 border border-dashed border-[var(--border-hairline)] ${
      compact ? 'py-8' : 'py-12'
    }`}
  >
    <div className="w-9 h-9 rounded-xl bg-[var(--surface-card)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--text-muted)] mb-2.5">
      <BarChart3 size={17} />
    </div>
    <p className="text-[13px] font-semibold text-[var(--text-primary)]">{title}</p>
    <p className="text-[11.5px] text-[var(--text-muted)] max-w-xs mt-1 leading-relaxed">
      {description}
    </p>
  </div>
);
