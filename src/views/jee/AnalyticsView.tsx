import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, BarChart3, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { addDays, formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import { computeBacklogTrend } from '../../services/backlogEngine';
import { logStudySession } from '../../services/jeeStore';
import type { StudySessionType } from '../../types/jee';

export const AnalyticsView: React.FC = () => {
  const { snapshot, subjectMetrics, modeSummary, toast } = useApp();
  const today = getTodayStr();
  const dailyTargetHours = snapshot.userSettings?.dailyStudyTargetHours || 8;

  const [sessionSubject, setSessionSubject] = useState(snapshot.subjects[0]?.id || 'sub_physics');
  const [sessionMinutes, setSessionMinutes] = useState(60);
  const [sessionType, setSessionType] = useState<StudySessionType>('SELF_STUDY');

  const subjectChartData = useMemo(
    () =>
      subjectMetrics.map((m) => ({
        name: m.subject.shortName,
        LecturesDone: m.completedLectures,
        LecturesPending: m.pendingLectures,
        PracticeDone: m.completedPracticeSets,
        PracticePending: m.pendingPracticeSets,
      })),
    [subjectMetrics]
  );

  const studyTime7Days = useMemo(() => {
    const rows = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDays(today, -i);
      const mins = snapshot.studySessions
        .filter((s) => s.date === date)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const [y, m, d] = date.split('-').map(Number);
      rows.push({
        label: new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(new Date(y, m - 1, d)),
        Hours: Math.round((mins / 60) * 10) / 10,
        Target: dailyTargetHours,
      });
    }
    return rows;
  }, [snapshot.studySessions, today, dailyTargetHours]);

  const backlogTrend = useMemo(
    () => computeBacklogTrend(snapshot.lectures, snapshot.practiceSets, 14, today),
    [snapshot.lectures, snapshot.practiceSets, today]
  );

  const handleLogSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(720, Number(sessionMinutes) || 0));
    await logStudySession({
      date: today,
      subjectId: sessionSubject,
      durationMinutes: mins,
      sessionType,
    });
    toast(`Logged ${mins} min study session.`, 'success');
  };

  const totalHoursAllTime = Math.round(
    (snapshot.studySessions.reduce((sum, s) => sum + (s.durationMinutes || 0), 0) / 60) * 10
  ) / 10;

  return (
    <div className="space-y-5">
      <PageBanner
        tone="sky"
        icon={BarChart3}
        title="Study Analytics"
        subtitle="Track backlog burn-down, daily focus hours, and subject mastery visually."
        statValue={`${totalHoursAllTime}h`}
        statLabel="Total logged"
        secondaryStatValue={`${modeSummary.completedLectures + modeSummary.completedPracticeSets}`}
        secondaryStatLabel="Completed"
      />
      {/* Quick Study Log */}
      <form onSubmit={(e) => void handleLogSession(e)} className="ss-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-[15px] font-semibold">Log Study Session</h3>
          <div className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
            {modeSummary.completedLectures}/{modeSummary.totalLectures} lectures ·{' '}
            {modeSummary.completedPracticeSets}/{modeSummary.totalPracticeSets} practice sets
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1.5 w-full">
          <select
            value={sessionSubject}
            onChange={(e) => setSessionSubject(e.target.value)}
            className="ss-input w-full px-2 h-9 text-[12px] min-w-0"
            aria-label="Subject"
          >
            {snapshot.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortName}
              </option>
            ))}
          </select>
          <select
            value={sessionType}
            onChange={(e) => setSessionType(e.target.value as StudySessionType)}
            className="ss-input w-full px-2 h-9 text-[12px] min-w-0"
            aria-label="Session type"
          >
            <option value="LECTURE">Lecture</option>
            <option value="PRACTICE">Practice</option>
            <option value="REVISION">Revision</option>
            <option value="SELF_STUDY">Self</option>
          </select>
          <input
            type="number"
            min={5}
            max={720}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            className="ss-input w-full px-2 h-9 text-[12px] tabular-nums min-w-0"
            aria-label="Minutes"
            placeholder="Min"
          />
          <button
            type="submit"
            className="ss-btn-primary w-full px-2 h-9 text-[12px] inline-flex items-center justify-center gap-1 whitespace-nowrap min-w-0"
          >
            <Plus size={14} className="shrink-0" /> <span>Log</span>
          </button>
        </div>
      </form>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="ss-card p-5 space-y-4">
          <h3 className="font-display text-[15px] font-semibold">Backlog Reduction (14 Days)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={backlogTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.22)',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area
                  type="monotone"
                  dataKey="pendingLectures"
                  name="Pending Lectures"
                  stroke="#1D4ED8"
                  fill="#1D4ED8"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="pendingPractice"
                  name="Pending Practice"
                  stroke="#0EA5E9"
                  fill="#0EA5E9"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ss-card p-5 space-y-4">
          <h3 className="font-display text-[15px] font-semibold">Daily Study Hours vs Target (7 Days)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studyTime7Days}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.22)',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Hours" name="Studied (hrs)" fill="#0D9488" radius={[8, 8, 0, 0]} />
                <Bar dataKey="Target" name="Target (hrs)" fill="#7C3AED" fillOpacity={0.28} radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ss-card p-5 space-y-4 lg:col-span-2">
          <h3 className="font-display text-[15px] font-semibold">Subject-Wise Completed vs Pending</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.22)',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="LecturesDone" name="Lectures Done" stackId="lec" fill="#2563EB" radius={[0, 0, 0, 0]} />
                <Bar dataKey="LecturesPending" name="Lectures Pending" stackId="lec" fill="#93C5FD" radius={[8, 8, 0, 0]} />
                <Bar dataKey="PracticeDone" name="Practice Done" stackId="ps" fill="#7C3AED" radius={[0, 0, 0, 0]} />
                <Bar dataKey="PracticePending" name="Practice Pending" stackId="ps" fill="#DDD6FE" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Study History + Backlog Zero Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="ss-card p-5 space-y-3">
          <h3 className="font-display text-[15px] font-semibold">Recent Study History</h3>
          {snapshot.studySessions.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              No sessions logged yet. Complete a lecture or log study hours above.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] max-h-64 overflow-y-auto">
              {[...snapshot.studySessions]
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 15)
                .map((s) => {
                  const sub = snapshot.subjects.find((x) => x.id === s.subjectId);
                  return (
                    <div
                      key={s.id}
                      className="py-2.5 flex items-center justify-between text-xs gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[var(--text-primary)]">{sub?.name || 'General'}</span>
                        <span className="text-[var(--text-muted)]"> · {s.sessionType.replace('_', ' ')}</span>
                        <div className="text-[11px] text-[var(--text-muted)]">{formatShortDate(s.date)}</div>
                      </div>
                      <span className="font-semibold tabular-nums text-[var(--accent-text)] shrink-0">
                        {s.durationMinutes} min
                      </span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <div className="ss-card p-5 space-y-3">
          <h3 className="font-display text-[15px] font-semibold flex items-center gap-2">
            <Award size={16} className="text-[var(--tone-success)]" /> Backlog Zero Milestones
          </h3>
          {(snapshot.userSettings?.backlogZeroHistory || []).length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              Clear all lectures and linked practice sets across all {snapshot.subjects.length} subjects to record your first Backlog Zero milestone.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {snapshot.userSettings?.backlogZeroHistory.map((item, idx) => (
                <div
                  key={idx}
                  className="py-3 text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-[var(--tone-success)]">{item.modeTransition}</span>
                  <span className="text-[var(--text-muted)] tabular-nums">
                    {new Date(item.achievedAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
