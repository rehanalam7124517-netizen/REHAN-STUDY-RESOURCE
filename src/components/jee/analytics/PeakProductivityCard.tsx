import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock } from 'lucide-react';
import type {
  HourlyBucket,
  PeakProductivityResult,
  ProductivityWindow,
} from '../../../services/analyticsEngine';
import { AnalyticsEmptyState, ChartTooltipFrame } from './AnalyticsShared';

interface PeakProductivityCardProps {
  peak: PeakProductivityResult;
}

export const PeakProductivityCard: React.FC<PeakProductivityCardProps> = ({ peak }) => {
  const [mode, setMode] = useState<'windows' | 'hourly'>('windows');

  return (
    <section className="ss-card p-4 sm:p-5 space-y-4 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="space-y-0.5 min-w-0">
          <h3 className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <Clock size={15} />
            </span>
            Peak Productivity Windows
          </h3>
          <p className="text-[11.5px] text-[var(--text-muted)]">
            {peak.hasData && peak.peakWindow
              ? `Most effective block: ${peak.peakWindow.label} (${peak.peakWindow.rangeLabel})`
              : 'Time-of-day output from logged study sessions.'}
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 shrink-0">
          {(['windows', 'hourly'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMode(tab)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                mode === tab
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab === 'windows' ? 'Windows' : '24h'}
            </button>
          ))}
        </div>
      </div>

      {!peak.hasData ? (
        <div className="flex-1 flex flex-col justify-center">
          <AnalyticsEmptyState
            compact
            title="No time-window data yet"
            description="Log a study session with an optional start time to discover your highest-output hours."
          />
        </div>
      ) : (
        <>
          {peak.peakWindow && (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[var(--surface-subtle)] px-3 py-2 border border-[var(--border-hairline)]">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">Peak Window</div>
                <div className="text-[12.5px] font-bold text-[var(--text-primary)] truncate mt-0.5">
                  {peak.peakWindow.label}
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] px-3 py-2 border border-[var(--border-hairline)]">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">Share</div>
                <div className="text-[12.5px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                  {peak.peakWindow.sharePct}% ({peak.peakWindow.hours}h)
                </div>
              </div>
              <div className="rounded-xl bg-[var(--surface-subtle)] px-3 py-2 border border-[var(--border-hairline)]">
                <div className="text-[10px] font-medium text-[var(--text-muted)]">Peak Hour</div>
                <div className="text-[12.5px] font-bold tabular-nums text-[var(--text-primary)] mt-0.5">
                  {peak.peakHour ? `${peak.peakHour.label} (${peak.peakHour.minutes}m)` : '—'}
                </div>
              </div>
            </div>
          )}

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {mode === 'windows' ? (
                <BarChart
                  data={peak.windows}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" horizontal={false} />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    unit="m"
                  />
                  <YAxis
                    type="category"
                    dataKey="label"
                    width={92}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const w = payload[0].payload as ProductivityWindow;
                      return (
                        <ChartTooltipFrame
                          title={w.label}
                          subtitle={w.rangeLabel}
                          rows={[
                            { label: 'Total Time', value: `${w.minutes}m (${w.hours}h)`, color: w.accent },
                            { label: 'Share', value: `${w.sharePct}%` },
                            { label: 'Sessions', value: `${w.sessions}` },
                            { label: 'Avg Block', value: `${w.avgSessionMinutes}m` },
                          ]}
                        />
                      );
                    }}
                  />
                  <Bar dataKey="minutes" name="Minutes" radius={[0, 6, 6, 0]} maxBarSize={20}>
                    {peak.windows.map((w) => (
                      <Cell
                        key={w.id}
                        fill={w.accent}
                        fillOpacity={peak.peakWindow?.id === w.id ? 0.95 : w.minutes > 0 ? 0.55 : 0.14}
                      />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <BarChart data={peak.hourly} margin={{ top: 4, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const h = payload[0].payload as HourlyBucket;
                      return (
                        <ChartTooltipFrame
                          title={`${String(h.hour).padStart(2, '0')}:00 – ${String((h.hour + 1) % 24).padStart(2, '0')}:00`}
                          rows={[
                            {
                              label: 'Logged',
                              value: `${h.minutes}m (${h.hours}h)`,
                              color: h.isPeak ? '#7C3AED' : '#2563EB',
                            },
                            { label: 'Sessions', value: `${h.sessions}` },
                            { label: 'Avg Block', value: `${h.avgMinutes}m` },
                          ]}
                        />
                      );
                    }}
                  />
                  <Bar dataKey="minutes" name="Minutes" radius={[4, 4, 0, 0]} maxBarSize={16}>
                    {peak.hourly.map((h) => (
                      <Cell
                        key={h.hour}
                        fill={h.isPeak ? '#7C3AED' : '#2563EB'}
                        fillOpacity={h.isPeak ? 0.96 : h.minutes > 0 ? 0.62 : 0.14}
                      />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          </div>

          <p className="text-[11px] text-[var(--text-muted)] pt-1 border-t border-[var(--border-hairline)]">
            {peak.explicitTimestampCount === peak.totalSessionsAnalyzed
              ? `All ${peak.totalSessionsAnalyzed} analyzed sessions use exact start times.`
              : `${peak.explicitTimestampCount}/${peak.totalSessionsAnalyzed} sessions have exact start times; remaining use session log timestamps.`}
          </p>
        </>
      )}
    </section>
  );
};
