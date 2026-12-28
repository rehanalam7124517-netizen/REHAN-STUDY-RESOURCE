import React from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { PieChart as PieChartIcon } from 'lucide-react';
import type {
  SessionTypeItem,
  SubjectDistributionItem,
} from '../../../services/analyticsEngine';
import { AnalyticsEmptyState, ChartTooltipFrame } from './AnalyticsShared';

interface SubjectDistributionCardProps {
  subjects: SubjectDistributionItem[];
  sessionTypes: SessionTypeItem[];
  totalHours: number;
}

export const SubjectDistributionCard: React.FC<SubjectDistributionCardProps> = ({
  subjects,
  sessionTypes,
  totalHours,
}) => {
  const hasSubjects = subjects.length > 0;
  const topSubject = subjects[0] || null;

  return (
    <section className="ss-card p-4 sm:p-5 space-y-4 flex flex-col">
      <div className="space-y-0.5">
        <h3 className="font-display text-[15px] font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-blue-500/12 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <PieChartIcon size={15} />
          </span>
          Subject-Wise Distribution
        </h3>
        <p className="text-[11.5px] text-[var(--text-muted)]">
          {topSubject
            ? `Top focus: ${topSubject.name} (${topSubject.sharePct}% of logged time)`
            : 'Real logged study share across Physics, Chemistry branches, and Maths.'}
        </p>
      </div>

      {!hasSubjects ? (
        <div className="flex-1 flex flex-col justify-center">
          <AnalyticsEmptyState
            compact
            title="No subject hours logged yet"
            description="Log study sessions by subject to inspect your balance across Physics, Chemistry, and Maths."
          />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-4 items-center">
            <div className="relative h-44 w-full max-w-[200px] mx-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={subjects}
                    dataKey="minutes"
                    nameKey="shortName"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {subjects.map((entry) => (
                      <Cell key={entry.subjectId} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const s = payload[0].payload as SubjectDistributionItem;
                      return (
                        <ChartTooltipFrame
                          title={s.name}
                          rows={[
                            { label: 'Time Logged', value: `${s.hours}h (${s.minutes}m)`, color: s.color },
                            { label: 'Share', value: `${s.sharePct}%` },
                            { label: 'Sessions', value: `${s.sessions}` },
                            { label: 'Avg Session', value: `${s.avgSessionMinutes}m` },
                          ]}
                        />
                      );
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-lg font-bold tabular-nums leading-none text-[var(--text-primary)]">
                  {totalHours}h
                </span>
                <span className="text-[10px] font-medium text-[var(--text-muted)] mt-1">
                  Logged
                </span>
              </div>
            </div>

            <div className="space-y-2.5 min-w-0">
              {subjects.map((s) => (
                <div key={s.subjectId} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="font-semibold text-[var(--text-primary)] truncate">
                        {s.shortName}
                      </span>
                    </span>
                    <span className="tabular-nums text-[var(--text-secondary)] shrink-0">
                      <strong className="text-[var(--text-primary)]">{s.hours}h</strong>{' '}
                      <span className="text-[var(--text-muted)]">· {s.sharePct}%</span>
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, s.sharePct)}%`,
                        backgroundColor: s.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {sessionTypes.length > 0 && (
            <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
              <div className="text-[11px] font-semibold text-[var(--text-secondary)]">
                Session Type Mix
              </div>
              <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-[var(--surface-subtle)] gap-[2px]">
                {sessionTypes.map((st) => (
                  <div
                    key={st.type}
                    title={`${st.label}: ${st.hours}h (${st.sharePct}%)`}
                    style={{
                      width: `${Math.max(3, st.sharePct)}%`,
                      backgroundColor: st.color,
                    }}
                  />
                ))}
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
                {sessionTypes.map((st) => (
                  <span key={st.type} className="inline-flex items-center gap-1.5 tabular-nums">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: st.color }}
                    />
                    {st.label} {st.sharePct}%
                  </span>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
};
