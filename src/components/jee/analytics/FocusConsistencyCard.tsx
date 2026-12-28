import React from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Target } from 'lucide-react';
import { useApp } from '../../../context/AppContext';
import type { DailyFocusPoint } from '../../../services/analyticsEngine';
import { AnalyticsEmptyState, ChartTooltipFrame } from './AnalyticsShared';

function scoreColor(score: number): string {
  if (score >= 80) return '#0D9488'; // teal - strong consistency
  if (score >= 55) return '#2563EB'; // blue - solid
  if (score >= 30) return '#D97706'; // amber - partial
  if (score > 0) return '#7C3AED'; // violet - started
  return '#94A3B8';
}

interface FocusConsistencyCardProps {
  data: DailyFocusPoint[];
  avgScore: number;
  bestScore: number;
  bestDateLabel: string | null;
  targetHitDays: number;
  activeDays: number;
  rangeDays: number;
  dailyTargetHours: number;
  hasAnyData: boolean;
}

export const FocusConsistencyCard: React.FC<FocusConsistencyCardProps> = ({
  data,
  avgScore,
  bestScore,
  bestDateLabel,
  targetHitDays,
  activeDays,
  rangeDays,
  dailyTargetHours,
  hasAnyData,
}) => {
  const { theme } = useApp();
  const trendStroke = theme === 'dark' ? '#E2E8F0' : '#0F172A';
  return (
    <section className="ss-card p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h3 className="font-display text-[15px] sm:text-[16px] font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
              <Target size={15} />
            </span>
            Daily Focus Consistency Score
          </h3>
          <p className="text-[11.5px] text-[var(--text-muted)]">
            0–100 score from study target ({dailyTargetHours}h), deep blocks (≥25m), task execution, and day-to-day streak.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11.5px] shrink-0">
          <div className="flex flex-col sm:items-end">
            <span className="text-[10.5px] text-[var(--text-muted)]">Avg Score</span>
            <span className="font-display text-[15px] font-bold tabular-nums text-[var(--text-primary)]">
              {avgScore}
              <span className="text-[11px] font-medium text-[var(--text-muted)]">/100</span>
            </span>
          </div>
          <span className="h-6 w-px bg-[var(--border-hairline)] hidden sm:block" />
          <div className="flex flex-col sm:items-end">
            <span className="text-[10.5px] text-[var(--text-muted)]">Target Hit</span>
            <span className="font-display text-[15px] font-bold tabular-nums text-[var(--text-primary)]">
              {targetHitDays}/{rangeDays}d
            </span>
          </div>
          {bestScore > 0 && bestDateLabel && (
            <>
              <span className="h-6 w-px bg-[var(--border-hairline)] hidden sm:block" />
              <div className="flex flex-col sm:items-end">
                <span className="text-[10.5px] text-[var(--text-muted)]">Best ({bestDateLabel})</span>
                <span className="font-display text-[15px] font-bold tabular-nums text-teal-600 dark:text-teal-400">
                  {bestScore}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {!hasAnyData ? (
        <AnalyticsEmptyState
          title="No focus scores recorded in this window"
          description="Log a study session or complete daily tasks to calculate your daily focus consistency score from real activity."
        />
      ) : (
        <>
          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={rangeDays > 14 ? 18 : 6}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine
                  y={70}
                  stroke="#0D9488"
                  strokeDasharray="4 4"
                  strokeOpacity={0.45}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.08)' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0) return null;
                    const p = payload[0].payload as DailyFocusPoint;
                    return (
                      <ChartTooltipFrame
                        title={p.fullDate}
                        subtitle={
                          p.source === 'combined'
                            ? 'Synced dailyProgress + sessions'
                            : p.source === 'firestore-rollup'
                              ? 'From dailyProgress'
                              : p.source === 'sessions'
                                ? 'From studySessions'
                                : 'No activity logged'
                        }
                        rows={[
                          { label: 'Focus Score', value: `${p.score} / 100`, color: scoreColor(p.score) },
                          { label: '3d Trend', value: `${p.movingAvgScore}`, color: '#1E293B' },
                          { label: 'Study Time', value: `${p.hours}h / ${p.targetHours}h` },
                          { label: 'Sessions', value: `${p.sessions}` },
                          ...(p.tasksTotal > 0
                            ? [{ label: 'Tasks', value: `${p.tasksCompleted}/${p.tasksTotal}` }]
                            : []),
                        ]}
                      />
                    );
                  }}
                />
                <Bar dataKey="score" name="Focus Score" radius={[6, 6, 0, 0]} maxBarSize={32}>
                  {data.map((entry) => (
                    <Cell
                      key={entry.date}
                      fill={scoreColor(entry.score)}
                      fillOpacity={entry.score === 0 ? 0.14 : 0.88}
                    />
                  ))}
                </Bar>
                <Line
                  type="monotone"
                  dataKey="movingAvgScore"
                  name="3-Day Rolling Avg"
                  stroke={trendStroke}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0, fill: trendStroke }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0D9488]" /> Strong (80+)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#2563EB]" /> Solid (55–79)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#D97706]" /> Building (30–54)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-[2px] rounded-full bg-slate-800 dark:bg-slate-200" /> 3d Avg
              </span>
            </div>
            <span className="tabular-nums font-medium">
              {activeDays} active day{activeDays === 1 ? '' : 's'} in last {rangeDays}d
            </span>
          </div>
        </>
      )}
    </section>
  );
};
