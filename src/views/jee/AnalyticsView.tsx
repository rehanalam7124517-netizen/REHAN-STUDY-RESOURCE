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
import { Award, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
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

  return (
    <div className="space-y-5">
      {/* Quick Study Log */}
      <form onSubmit={(e) => void handleLogSession(e)} className="ss-card p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
            Log Today&apos;s Study Session
          </label>
          <select
            value={sessionSubject}
            onChange={(e) => setSessionSubject(e.target.value)}
            className="ss-input px-3 h-10 text-xs"
          >
            {snapshot.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
            Type
          </label>
          <select
            value={sessionType}
            onChange={(e) => setSessionType(e.target.value as StudySessionType)}
            className="ss-input px-3 h-10 text-xs"
          >
            <option value="LECTURE">Lecture</option>
            <option value="PRACTICE">Practice</option>
            <option value="REVISION">Revision</option>
            <option value="MOCK_TEST">Mock Test</option>
            <option value="SELF_STUDY">Self Study</option>
          </select>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-[var(--text-muted)] mb-1">
            Minutes
          </label>
          <input
            type="number"
            min={5}
            max={720}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            className="ss-input px-3 h-10 text-xs w-24 tabular-nums"
          />
        </div>
        <button type="submit" className="ss-btn-primary px-4 h-10 text-xs inline-flex items-center gap-1.5">
          <Plus size={15} /> Log Session
        </button>

        <div className="ml-auto text-right">
          <div className="text-[11px] text-[var(--text-muted)]">Overall Completion</div>
          <div className="text-sm font-bold tabular-nums">
            {modeSummary.completedLectures}/{modeSummary.totalLectures} lec ·{' '}
            {modeSummary.completedPracticeSets}/{modeSummary.totalPracticeSets} DPP
          </div>
        </div>
      </form>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Backlog Reduction Chart */}
        <div className="ss-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Backlog Reduction (14 Days)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={backlogTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="pendingLectures"
                  name="Pending Lectures"
                  stroke="#3B82F6"
                  fill="#3B82F6"
                  fillOpacity={0.18}
                />
                <Area
                  type="monotone"
                  dataKey="pendingPractice"
                  name="Pending Practice"
                  stroke="#8B5CF6"
                  fill="#8B5CF6"
                  fillOpacity={0.18}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Target vs Achievement Study Hours */}
        <div className="ss-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Daily Study Hours vs Target (7 Days)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={studyTime7Days}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="Hours" name="Studied (hrs)" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Target" name="Target (hrs)" fill="#64748B" fillOpacity={0.35} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Subject-wise Completion */}
        <div className="ss-card p-5 space-y-3 lg:col-span-2">
          <h3 className="text-sm font-bold">Subject-Wise Completed vs Pending</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="LecturesDone" name="Lectures Done" stackId="lec" fill="#2563EB" />
                <Bar dataKey="LecturesPending" name="Lectures Pending" stackId="lec" fill="#93C5FD" />
                <Bar dataKey="PracticeDone" name="Practice Done" stackId="ps" fill="#7C3AED" />
                <Bar dataKey="PracticePending" name="Practice Pending" stackId="ps" fill="#C4B5FD" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Study History + Backlog Zero Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="ss-card p-5 space-y-3">
          <h3 className="text-sm font-bold">Recent Study History</h3>
          {snapshot.studySessions.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              No sessions logged yet. Complete a lecture or log study hours above.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[...snapshot.studySessions]
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .slice(0, 15)
                .map((s) => {
                  const sub = snapshot.subjects.find((x) => x.id === s.subjectId);
                  return (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] flex items-center justify-between text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold">{sub?.name || 'General'}</span>
                        <span className="text-[var(--text-muted)]"> · {s.sessionType}</span>
                        <div className="text-[11px] text-[var(--text-muted)]">{formatShortDate(s.date)}</div>
                      </div>
                      <span className="font-bold tabular-nums text-blue-500">{s.durationMinutes} min</span>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

        <div className="ss-card p-5 space-y-3">
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Award size={16} className="text-emerald-500" /> Backlog Zero History
          </h3>
          {(snapshot.userSettings?.backlogZeroHistory || []).length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-6 text-center">
              Clear all lectures and linked practice sets across all 5 subjects to log your Backlog Zero milestone.
            </p>
          ) : (
            <div className="space-y-2">
              {snapshot.userSettings?.backlogZeroHistory.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-emerald-500">{item.modeTransition}</span>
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
