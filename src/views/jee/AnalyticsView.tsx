import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Clock,
  Flame,
  Plus,
  RefreshCw,
  Target,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { FocusConsistencyCard } from '../../components/jee/analytics/FocusConsistencyCard';
import { PeakProductivityCard } from '../../components/jee/analytics/PeakProductivityCard';
import { SubjectDistributionCard } from '../../components/jee/analytics/SubjectDistributionCard';
import { ChartTooltipFrame } from '../../components/jee/analytics/AnalyticsShared';
import { formatShortDate, getTodayStr } from '../../data/jeeDefaults';
import { computeBacklogTrend } from '../../services/backlogEngine';
import {
  computeAdvancedAnalytics,
  resolveSessionStartHour,
  type AnalyticsRangeDays,
} from '../../services/analyticsEngine';
import { fetchAnalyticsFromFirestore } from '../../services/analyticsLoader';
import { deleteStudySession, logStudySession } from '../../services/jeeStore';
import type { StudySessionType } from '../../types/jee';

const RANGE_OPTIONS: AnalyticsRangeDays[] = [7, 14, 30, 90];

function getCurrentTimeInput(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export const AnalyticsView: React.FC = () => {
  const {
    user,
    snapshot,
    subjectMetrics,
    modeSummary,
    toast,
    refreshData,
    requestConfirm,
  } = useApp();
  const today = getTodayStr();
  const dailyTargetHours = snapshot.userSettings?.dailyStudyTargetHours || 8;

  const [rangeDays, setRangeDays] = useState<AnalyticsRangeDays>(14);
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const initialFetchRef = useRef<string | null>(null);

  const [sessionSubject, setSessionSubject] = useState(snapshot.subjects[0]?.id || 'sub_physics');
  const [sessionType, setSessionType] = useState<StudySessionType>('SELF_STUDY');
  const [sessionDate, setSessionDate] = useState(today);
  const [sessionStartTime, setSessionStartTime] = useState<string>(getCurrentTimeInput);
  const [sessionMinutes, setSessionMinutes] = useState(60);

  const loadFromFirestore = useCallback(
    async (manual = false) => {
      if (!user || !user.emailVerified) {
        if (manual) {
          toast('Sign in with a verified account to refresh from Firestore.', 'info');
        }
        return;
      }
      setSyncingCloud(true);
      setCloudError(null);
      try {
        const res = await fetchAnalyticsFromFirestore();
        if (res) {
          await refreshData();
          if (manual) {
            toast(
              `Synced ${res.studySessions.length} sessions & ${res.dailyProgress.length} daily rollups.`,
              'success'
            );
          }
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not fetch analytics from Firestore.';
        let display = 'Could not refresh analytics right now. Showing cached local data.';
        if (msg.includes('permission') || msg.includes('PERMISSION_DENIED')) {
          display = 'Firestore permission denied while reading studySessions or dailyProgress.';
        }
        setCloudError(display);
        if (manual) toast(display, 'error');
      } finally {
        setSyncingCloud(false);
      }
    },
    [refreshData, toast, user]
  );

  // One-time bounded Firestore read on view mount per authenticated user
  useEffect(() => {
    const uid = user?.emailVerified ? user.uid : null;
    if (!uid || initialFetchRef.current === uid) return;
    initialFetchRef.current = uid;
    void loadFromFirestore(false);
  }, [loadFromFirestore, user]);

  const analytics = useMemo(
    () =>
      computeAdvancedAnalytics({
        studySessions: snapshot.studySessions,
        dailyProgress: snapshot.dailyProgress,
        dailyTasks: snapshot.dailyTasks,
        lectures: snapshot.lectures,
        practiceSets: snapshot.practiceSets,
        subjects: snapshot.subjects,
        dailyTargetHours,
        rangeDays,
        subjectFilter,
        today,
      }),
    [
      snapshot.studySessions,
      snapshot.dailyProgress,
      snapshot.dailyTasks,
      snapshot.lectures,
      snapshot.practiceSets,
      snapshot.subjects,
      dailyTargetHours,
      rangeDays,
      subjectFilter,
      today,
    ]
  );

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

  const backlogTrend = useMemo(
    () => computeBacklogTrend(snapshot.lectures, snapshot.practiceSets, 14, today),
    [snapshot.lectures, snapshot.practiceSets, today]
  );

  const bestDateLabel = useMemo(() => {
    if (!analytics.kpis.bestDayDate) return null;
    return formatShortDate(analytics.kpis.bestDayDate);
  }, [analytics.kpis.bestDayDate]);

  const filteredHistory = useMemo(() => {
    const base =
      subjectFilter === 'ALL'
        ? snapshot.studySessions
        : snapshot.studySessions.filter((s) => s.subjectId === subjectFilter);
    return [...base]
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      })
      .slice(0, 20);
  }, [snapshot.studySessions, subjectFilter]);

  const handleLogSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(720, Number(sessionMinutes) || 0));
    const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(sessionDate) ? sessionDate : today;
    const match = sessionStartTime.trim().match(/^(\d{1,2}):(\d{2})$/);
    const startHour = match ? Math.min(23, Math.max(0, Number(match[1]))) : undefined;

    await logStudySession({
      date: safeDate,
      subjectId: sessionSubject,
      durationMinutes: mins,
      sessionType,
      startedAt: match ? sessionStartTime.trim() : undefined,
      startHour,
    });
    toast(`Logged ${mins} min study session.`, 'success');
  };

  const handleDeleteSession = (id: string, label: string) => {
    requestConfirm({
      title: 'Delete study session?',
      message: `Remove "${label}" and recalculate that day's focus consistency score?`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await deleteStudySession(id);
        toast('Study session deleted.', 'info');
      },
    });
  };

  const { kpis, peak } = analytics;

  return (
    <div className="space-y-5">
      <PageBanner
        tone="sky"
        icon={BarChart3}
        title="Study Analytics"
        subtitle="Daily focus consistency scores, peak productivity windows, and subject balance from real study logs."
        statValue={`${kpis.avgConsistencyScore}`}
        statLabel={`Avg score (${rangeDays}d)`}
        secondaryStatValue={`${kpis.totalHours}h`}
        secondaryStatLabel={`Logged (${rangeDays}d)`}
      />

      {/* Filter & Cloud Refresh Bar */}
      <div className="ss-card p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="inline-flex rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setRangeDays(opt)}
              className={`px-3 h-8 rounded-lg text-xs font-semibold tabular-nums transition ${
                rangeDays === opt
                  ? 'bg-[var(--surface-card)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt}D
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="min-w-[160px] flex-1 sm:flex-initial">
            <ProSelect
              value={subjectFilter}
              onChange={setSubjectFilter}
              ariaLabel="Filter subject"
              options={[
                { value: 'ALL', label: 'All Subjects' },
                ...snapshot.subjects.map((s) => ({
                  value: s.id,
                  label: s.shortName,
                  color: s.color,
                })),
              ]}
            />
          </div>

          <button
            type="button"
            onClick={() => void loadFromFirestore(true)}
            disabled={syncingCloud}
            className="ss-btn-secondary h-9 px-3 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw size={13} className={syncingCloud ? 'animate-spin' : ''} />
            <span>{syncingCloud ? 'Refreshing…' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {cloudError && (
        <div className="ss-card p-3.5 flex items-center gap-2.5 text-xs text-rose-600 dark:text-rose-300 border-rose-500/30 bg-rose-500/5">
          <AlertCircle size={15} className="shrink-0" />
          <span>{cloudError}</span>
        </div>
      )}

      {/* 4 Crisp KPI Summary Tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="ss-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Focus Score</span>
            <Target size={14} className="text-teal-600 dark:text-teal-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {kpis.avgConsistencyScore}
            </span>
            <span className="text-xs font-medium text-[var(--text-muted)]">/100</span>
          </div>
          <div className="text-[11px] flex items-center gap-1 tabular-nums">
            {kpis.deltaScoreVsPrev === null ? (
              <span className="text-[var(--text-muted)]">Today: {kpis.todayScore}/100</span>
            ) : (
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  kpis.deltaScoreVsPrev >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {kpis.deltaScoreVsPrev >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {kpis.deltaScoreVsPrev >= 0 ? '+' : ''}
                {kpis.deltaScoreVsPrev} pts vs prev {rangeDays}d
              </span>
            )}
          </div>
        </div>

        <div className="ss-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Study Volume</span>
            <TrendingUp size={14} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {kpis.totalHours}h
            </span>
            <span className="text-xs font-medium text-[var(--text-muted)] tabular-nums">
              {kpis.avgDailyHours}h/d
            </span>
          </div>
          <div className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {kpis.deltaHoursVsPrev === null ? (
              `${kpis.totalSessions} session${kpis.totalSessions === 1 ? '' : 's'} · avg ${kpis.avgSessionMinutes}m`
            ) : (
              <span
                className={`inline-flex items-center gap-0.5 font-semibold ${
                  kpis.deltaHoursVsPrev >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {kpis.deltaHoursVsPrev >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {kpis.deltaHoursVsPrev >= 0 ? '+' : ''}
                {kpis.deltaHoursVsPrev}h vs prev {rangeDays}d
              </span>
            )}
          </div>
        </div>

        <div className="ss-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Focus Streak</span>
            <Flame size={14} className="text-amber-600 dark:text-amber-400" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {kpis.consistencyStreak}d
            </span>
            <span className="text-xs font-medium text-[var(--text-muted)]">≥40 score</span>
          </div>
          <div className="text-[11px] tabular-nums text-[var(--text-muted)]">
            {kpis.activeDays}/{rangeDays} active · {kpis.targetHitDays} target hit
          </div>
        </div>

        <div className="ss-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-muted)]">
            <span>Peak Window</span>
            <Clock size={14} className="text-violet-600 dark:text-violet-400" />
          </div>
          <div className="font-display text-xl sm:text-[22px] font-bold text-[var(--text-primary)] leading-tight truncate">
            {peak.peakWindow ? peak.peakWindow.label : '—'}
          </div>
          <div className="text-[11px] tabular-nums text-[var(--text-muted)] truncate">
            {peak.peakWindow
              ? `${peak.peakWindow.rangeLabel} · ${peak.peakWindow.sharePct}% share`
              : 'Log a session to detect'}
          </div>
        </div>
      </div>

      {/* Primary Focus Consistency Chart */}
      <FocusConsistencyCard
        data={analytics.dailySeries}
        avgScore={kpis.avgConsistencyScore}
        bestScore={kpis.bestDayScore}
        bestDateLabel={bestDateLabel}
        targetHitDays={kpis.targetHitDays}
        activeDays={kpis.activeDays}
        rangeDays={rangeDays}
        dailyTargetHours={dailyTargetHours}
        hasAnyData={analytics.hasAnyData}
      />

      {/* Peak Productivity + Subject Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <PeakProductivityCard peak={peak} />
        <SubjectDistributionCard
          subjects={analytics.subjects}
          sessionTypes={analytics.sessionTypes}
          totalHours={kpis.totalHours}
        />
      </div>

      {/* Enhanced Quick Study Log */}
      <form onSubmit={(e) => void handleLogSession(e)} className="ss-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-[15px] font-semibold">Log Study Session</h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Saves to studySessions and updates that day&apos;s dailyProgress consistency rollup.
            </p>
          </div>
          <div className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
            {modeSummary.completedLectures}/{modeSummary.totalLectures} lectures ·{' '}
            {modeSummary.completedPracticeSets}/{modeSummary.totalPracticeSets} practice sets
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[1.2fr_1fr_0.95fr_0.75fr_0.7fr_auto] gap-2 w-full">
          <ProSelect
            value={sessionSubject}
            onChange={setSessionSubject}
            ariaLabel="Subject"
            options={snapshot.subjects.map((s) => ({
              value: s.id,
              label: s.shortName,
              color: s.color,
            }))}
          />
          <ProSelect
            value={sessionType}
            onChange={(v) => setSessionType(v as StudySessionType)}
            ariaLabel="Session type"
            options={[
              { value: 'LECTURE', label: 'Lecture' },
              { value: 'PRACTICE', label: 'Practice' },
              { value: 'REVISION', label: 'Revision' },
              { value: 'MOCK_TEST', label: 'Mock Test' },
              { value: 'SELF_STUDY', label: 'Self Study' },
            ]}
          />
          <input
            type="date"
            value={sessionDate}
            max={today}
            onChange={(e) => setSessionDate(e.target.value)}
            className="ss-input w-full px-2.5 h-9 text-[12px] tabular-nums min-w-0"
            aria-label="Session date"
          />
          <input
            type="time"
            value={sessionStartTime}
            onChange={(e) => setSessionStartTime(e.target.value)}
            className="ss-input w-full px-2.5 h-9 text-[12px] tabular-nums min-w-0"
            aria-label="Start time"
          />
          <input
            type="number"
            min={5}
            max={720}
            value={sessionMinutes}
            onChange={(e) => setSessionMinutes(Number(e.target.value))}
            className="ss-input w-full px-2.5 h-9 text-[12px] tabular-nums min-w-0"
            aria-label="Minutes"
            placeholder="Min"
          />
          <button
            type="submit"
            className="ss-btn-primary w-full px-3.5 h-9 text-[12px] inline-flex items-center justify-center gap-1 whitespace-nowrap min-w-0"
          >
            <Plus size={14} className="shrink-0" /> <span>Log</span>
          </button>
        </div>
      </form>

      {/* Secondary Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="ss-card p-4 sm:p-5 space-y-4">
          <h3 className="font-display text-[15px] font-semibold">Backlog Reduction (14 Days)</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={backlogTrend} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <ChartTooltipFrame
                        title={String(label)}
                        rows={payload.map((entry) => ({
                          label: String(entry.name),
                          value: String(entry.value ?? 0),
                          color: String(entry.color || '#2563EB'),
                        }))}
                      />
                    );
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

        <div className="ss-card p-4 sm:p-5 space-y-4">
          <h3 className="font-display text-[15px] font-semibold">
            Daily Study Hours vs Target ({rangeDays} Days)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.dailySeries} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  minTickGap={rangeDays > 14 ? 18 : 6}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const row = payload[0].payload as (typeof analytics.dailySeries)[number];
                    return (
                      <ChartTooltipFrame
                        title={row.fullDate}
                        rows={[
                          { label: 'Studied', value: `${row.hours}h`, color: '#0D9488' },
                          { label: 'Target', value: `${row.targetHours}h`, color: '#7C3AED' },
                        ]}
                      />
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="hours" name="Studied (hrs)" fill="#0D9488" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="targetHours"
                  name="Target (hrs)"
                  fill="#7C3AED"
                  fillOpacity={0.25}
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="ss-card p-4 sm:p-5 space-y-4 lg:col-span-2">
          <h3 className="font-display text-[15px] font-semibold">Subject-Wise Completed vs Pending</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={subjectChartData} margin={{ top: 6, right: 6, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <ChartTooltipFrame
                        title={String(label)}
                        rows={payload.map((entry) => ({
                          label: String(entry.name),
                          value: String(entry.value ?? 0),
                          color: String(entry.color || '#2563EB'),
                        }))}
                      />
                    );
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="LecturesDone" name="Lectures Done" stackId="lec" fill="#2563EB" />
                <Bar dataKey="LecturesPending" name="Lectures Pending" stackId="lec" fill="#93C5FD" radius={[6, 6, 0, 0]} />
                <Bar dataKey="PracticeDone" name="Practice Done" stackId="ps" fill="#7C3AED" />
                <Bar dataKey="PracticePending" name="Practice Pending" stackId="ps" fill="#DDD6FE" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Study History + Backlog Zero Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="ss-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-[15px] font-semibold">Recent Study History</h3>
            <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
              {snapshot.studySessions.length} total
            </span>
          </div>
          {filteredHistory.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-8 text-center">
              No sessions logged yet. Complete a lecture or log study hours above.
            </p>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)] max-h-72 overflow-y-auto">
              {filteredHistory.map((s) => {
                const sub = snapshot.subjects.find((x) => x.id === s.subjectId);
                const timeMeta = resolveSessionStartHour(s);
                const timeTag = s.startedAt
                  ? s.startedAt.length === 5
                    ? s.startedAt
                    : timeMeta.hour !== null
                      ? `${String(timeMeta.hour).padStart(2, '0')}:00`
                      : null
                  : timeMeta.hour !== null
                    ? `~${String(timeMeta.hour).padStart(2, '0')}:00`
                    : null;
                return (
                  <div
                    key={s.id}
                    className="py-2.5 flex items-center justify-between text-xs gap-2"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: sub?.color || '#64748B' }}
                      />
                      <div className="min-w-0">
                        <div className="truncate">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {sub?.name || 'General'}
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {' '}· {s.sessionType.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {formatShortDate(s.date)}
                          {timeTag ? ` · ${timeTag}` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-semibold tabular-nums text-[var(--accent-text)]">
                        {s.durationMinutes} min
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteSession(s.id, `${sub?.shortName || 'Study'} · ${s.durationMinutes}m`)
                        }
                        aria-label="Delete session"
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-500/10 transition"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="ss-card p-4 sm:p-5 space-y-3">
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
                <div key={idx} className="py-3 text-xs flex items-center justify-between">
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
