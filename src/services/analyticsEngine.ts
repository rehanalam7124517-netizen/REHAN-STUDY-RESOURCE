import { addDays, getTodayStr } from '../data/jeeDefaults';
import type {
  DailyProgressRecord,
  DailyTask,
  Lecture,
  PracticeSet,
  StudySession,
  StudySessionType,
  Subject,
} from '../types/jee';

export type AnalyticsRangeDays = 7 | 14 | 30 | 90;

export interface DailyFocusPoint {
  date: string;
  label: string;
  fullDate: string;
  minutes: number;
  hours: number;
  targetHours: number;
  score: number;
  movingAvgScore: number;
  sessions: number;
  tasksCompleted: number;
  tasksTotal: number;
  lecturesCompleted: number;
  practiceSetsCompleted: number;
  targetMet: boolean;
  source: 'firestore-rollup' | 'sessions' | 'combined' | 'none';
}

export interface ProductivityWindow {
  id: string;
  label: string;
  rangeLabel: string;
  shortLabel: string;
  hoursRange: string;
  minutes: number;
  hours: number;
  sessions: number;
  avgSessionMinutes: number;
  sharePct: number;
  accent: string;
}

export interface HourlyBucket {
  hour: number;
  label: string;
  minutes: number;
  hours: number;
  sessions: number;
  avgMinutes: number;
  isPeak: boolean;
}

export interface PeakProductivityResult {
  windows: ProductivityWindow[];
  hourly: HourlyBucket[];
  peakWindow: ProductivityWindow | null;
  peakHour: HourlyBucket | null;
  hasData: boolean;
  explicitTimestampCount: number;
  totalSessionsAnalyzed: number;
}

export interface SubjectDistributionItem {
  subjectId: string;
  name: string;
  shortName: string;
  color: string;
  minutes: number;
  hours: number;
  sessions: number;
  avgSessionMinutes: number;
  sharePct: number;
}

export interface SessionTypeItem {
  type: StudySessionType;
  label: string;
  color: string;
  minutes: number;
  hours: number;
  sessions: number;
  sharePct: number;
}

export interface AnalyticsSummary {
  rangeDays: AnalyticsRangeDays;
  dailySeries: DailyFocusPoint[];
  peak: PeakProductivityResult;
  subjects: SubjectDistributionItem[];
  sessionTypes: SessionTypeItem[];
  kpis: {
    avgConsistencyScore: number;
    todayScore: number;
    bestDayScore: number;
    bestDayDate: string | null;
    totalHours: number;
    totalMinutes: number;
    avgDailyHours: number;
    activeDays: number;
    targetHitDays: number;
    totalSessions: number;
    avgSessionMinutes: number;
    consistencyStreak: number;
    deltaScoreVsPrev: number | null;
    deltaHoursVsPrev: number | null;
    totalDailyProgressDocs: number;
    totalSessionDocs: number;
  };
  hasAnyData: boolean;
}

const SESSION_TYPE_META: Record<StudySessionType, { label: string; color: string }> = {
  LECTURE: { label: 'Lectures', color: '#2563EB' },
  PRACTICE: { label: 'Practice / DPP', color: '#7C3AED' },
  REVISION: { label: 'Revision', color: '#0D9488' },
  MOCK_TEST: { label: 'Mock Tests', color: '#D97706' },
  SELF_STUDY: { label: 'Self Study', color: '#DB2777' },
};

const WINDOW_DEFS: Array<{
  id: string;
  label: string;
  shortLabel: string;
  rangeLabel: string;
  hours: number[];
  accent: string;
}> = [
  {
    id: 'early_morning',
    label: 'Early Morning',
    shortLabel: '5–8a',
    rangeLabel: '05:00 – 08:00',
    hours: [5, 6, 7],
    accent: '#0EA5E9',
  },
  {
    id: 'morning',
    label: 'Morning',
    shortLabel: '8–11a',
    rangeLabel: '08:00 – 11:00',
    hours: [8, 9, 10],
    accent: '#2563EB',
  },
  {
    id: 'midday',
    label: 'Midday',
    shortLabel: '11–2p',
    rangeLabel: '11:00 – 14:00',
    hours: [11, 12, 13],
    accent: '#0D9488',
  },
  {
    id: 'afternoon',
    label: 'Afternoon',
    shortLabel: '2–5p',
    rangeLabel: '14:00 – 17:00',
    hours: [14, 15, 16],
    accent: '#D97706',
  },
  {
    id: 'evening',
    label: 'Evening',
    shortLabel: '5–8p',
    rangeLabel: '17:00 – 20:00',
    hours: [17, 18, 19],
    accent: '#7C3AED',
  },
  {
    id: 'night',
    label: 'Night',
    shortLabel: '8–11p',
    rangeLabel: '20:00 – 23:00',
    hours: [20, 21, 22],
    accent: '#DB2777',
  },
  {
    id: 'late_night',
    label: 'Late Night',
    shortLabel: '11p–5a',
    rangeLabel: '23:00 – 05:00',
    hours: [23, 0, 1, 2, 3, 4],
    accent: '#4F46E5',
  },
];

function formatHourShort(hour: number): string {
  if (hour === 0) return '12a';
  if (hour < 12) return `${hour}a`;
  if (hour === 12) return '12p';
  return `${hour - 12}p`;
}

function formatAxisDate(dateStr: string, rangeDays: AnalyticsRangeDays): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (rangeDays <= 7) {
    return new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(dt);
  }
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(dt);
}

function formatFullDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(y, m - 1, d));
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

/**
 * Transparent 0-100 Daily Focus Consistency Score computed strictly from real records.
 * - Study target attainment: 55 pts
 * - Deep-session structure (>=25m blocks or multiple sessions): 20 pts
 * - Daily tasks / lecture / DPP completion: 15 pts
 * - Day-over-day continuity: 10 pts
 */
export function computeDailyFocusScore(params: {
  totalMinutes: number;
  targetMinutes: number;
  completedSessions: number;
  deepSessions: number;
  tasksCompleted: number;
  tasksTotal: number;
  lecturesCompleted: number;
  practiceSetsCompleted: number;
  prevDayActive: boolean;
}): number {
  const hasActivity =
    params.totalMinutes > 0 ||
    params.completedSessions > 0 ||
    params.tasksCompleted > 0 ||
    params.lecturesCompleted > 0 ||
    params.practiceSetsCompleted > 0;
  if (!hasActivity) return 0;

  const target = Math.max(30, params.targetMinutes || 360);
  const attainmentPts = Math.min(1, params.totalMinutes / target) * 55;

  const sessionSignal =
    params.completedSessions === 0
      ? params.lecturesCompleted + params.practiceSetsCompleted > 0
        ? 0.5
        : 0
      : Math.min(1, (params.deepSessions + Math.min(2, params.completedSessions) * 0.5) / 2.5);
  const structurePts = sessionSignal * 20;

  let executionRatio = 0;
  if (params.tasksTotal > 0) {
    executionRatio = Math.min(1, params.tasksCompleted / params.tasksTotal);
  } else if (params.lecturesCompleted + params.practiceSetsCompleted > 0) {
    executionRatio = Math.min(1, (params.lecturesCompleted + params.practiceSetsCompleted) / 2);
  } else if (params.totalMinutes >= target * 0.5) {
    executionRatio = 0.5;
  }
  const executionPts = executionRatio * 15;

  const continuityPts = params.prevDayActive ? 10 : 0;

  return Math.max(0, Math.min(100, Math.round(attainmentPts + structurePts + executionPts + continuityPts)));
}

/**
 * Extracts local start hour (0-23) from explicit startHour, startedAt (HH:mm or ISO), or createdAt.
 */
export function resolveSessionStartHour(session: StudySession): { hour: number | null; isExplicit: boolean } {
  if (
    typeof session.startHour === 'number' &&
    Number.isFinite(session.startHour) &&
    session.startHour >= 0 &&
    session.startHour <= 23
  ) {
    return { hour: Math.floor(session.startHour), isExplicit: true };
  }

  if (typeof session.startedAt === 'string' && session.startedAt.trim().length > 0) {
    const raw = session.startedAt.trim();
    const hhmm = raw.match(/^(\d{1,2}):(\d{2})$/);
    if (hhmm) {
      const h = Number(hhmm[1]);
      if (h >= 0 && h <= 23) return { hour: h, isExplicit: true };
    }
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      return { hour: parsed.getHours(), isExplicit: true };
    }
  }

  if (typeof session.createdAt === 'string' && session.createdAt.length > 0) {
    const parsed = new Date(session.createdAt);
    if (!Number.isNaN(parsed.getTime())) {
      return { hour: parsed.getHours(), isExplicit: false };
    }
  }

  return { hour: null, isExplicit: false };
}

export function buildDailyProgressRecord(params: {
  date: string;
  ownerId: string;
  dailyTargetHours: number;
  studySessions: StudySession[];
  dailyTasks: DailyTask[];
  lectures: Lecture[];
  practiceSets: PracticeSet[];
  prevDayActive: boolean;
  existingCreatedAt?: string;
}): DailyProgressRecord {
  const now = new Date().toISOString();
  const targetMinutes = Math.max(30, Math.min(1440, Math.round((params.dailyTargetHours || 6) * 60)));

  const daySessions = params.studySessions.filter((s) => s.date === params.date);
  const totalMinutes = Math.min(
    2880,
    Math.round(daySessions.reduce((sum, s) => sum + Math.max(0, s.durationMinutes || 0), 0))
  );
  const deepSessions = daySessions.filter((s) => (s.durationMinutes || 0) >= 25).length;

  const dayTasks = params.dailyTasks.filter((t) => t.date === params.date);
  const tasksCompleted = Math.min(200, dayTasks.filter((t) => t.completed).length);
  const tasksTotal = Math.min(200, dayTasks.length);

  const lecturesCompleted = Math.min(
    100,
    params.lectures.filter(
      (l) => l.status === 'COMPLETED' && (l.actualStudyDate || l.updatedAt || '').slice(0, 10) === params.date
    ).length
  );

  const practiceSetsCompleted = Math.min(
    100,
    params.practiceSets.filter(
      (p) => p.status === 'COMPLETED' && (p.completedAt || p.updatedAt || '').slice(0, 10) === params.date
    ).length
  );

  const subjectMinutes: Record<string, number> = {};
  for (const s of daySessions) {
    const key = s.subjectId || 'general';
    subjectMinutes[key] = Math.round((subjectMinutes[key] || 0) + Math.max(0, s.durationMinutes || 0));
  }

  // Enforce Firestore map bound (<= 16 keys)
  const boundedSubjects: Record<string, number> = {};
  Object.entries(subjectMinutes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 16)
    .forEach(([k, v]) => {
      boundedSubjects[k] = v;
    });

  const focusConsistencyScore = computeDailyFocusScore({
    totalMinutes,
    targetMinutes,
    completedSessions: daySessions.length,
    deepSessions,
    tasksCompleted,
    tasksTotal,
    lecturesCompleted,
    practiceSetsCompleted,
    prevDayActive: params.prevDayActive,
  });

  return {
    id: params.date,
    ownerId: params.ownerId,
    date: params.date,
    totalMinutes,
    targetMinutes,
    completedSessions: Math.min(200, daySessions.length),
    tasksCompleted,
    tasksTotal,
    lecturesCompleted,
    practiceSetsCompleted,
    focusConsistencyScore,
    targetMet: totalMinutes >= targetMinutes,
    subjectMinutes: boundedSubjects,
    createdAt: params.existingCreatedAt || now,
    updatedAt: now,
  };
}

export function computePeakProductivityWindows(sessions: StudySession[]): PeakProductivityResult {
  const hourMinutes = new Array<number>(24).fill(0);
  const hourSessions = new Array<number>(24).fill(0);
  let explicitTimestampCount = 0;
  let analyzedCount = 0;

  for (const s of sessions) {
    const mins = Math.max(0, Number(s.durationMinutes) || 0);
    if (mins <= 0) continue;
    const { hour, isExplicit } = resolveSessionStartHour(s);
    if (hour === null) continue;
    hourMinutes[hour] += mins;
    hourSessions[hour] += 1;
    analyzedCount += 1;
    if (isExplicit) explicitTimestampCount += 1;
  }

  const totalMinutes = hourMinutes.reduce((a, b) => a + b, 0);
  const maxHourMins = Math.max(0, ...hourMinutes);

  const hourly: HourlyBucket[] = hourMinutes.map((mins, hour) => ({
    hour,
    label: formatHourShort(hour),
    minutes: Math.round(mins),
    hours: round1(mins / 60),
    sessions: hourSessions[hour],
    avgMinutes: hourSessions[hour] > 0 ? Math.round(mins / hourSessions[hour]) : 0,
    isPeak: maxHourMins > 0 && mins === maxHourMins,
  }));

  const windows: ProductivityWindow[] = WINDOW_DEFS.map((def) => {
    const mins = def.hours.reduce((sum, h) => sum + hourMinutes[h], 0);
    const sess = def.hours.reduce((sum, h) => sum + hourSessions[h], 0);
    return {
      id: def.id,
      label: def.label,
      shortLabel: def.shortLabel,
      rangeLabel: def.rangeLabel,
      hoursRange: def.rangeLabel,
      minutes: Math.round(mins),
      hours: round1(mins / 60),
      sessions: sess,
      avgSessionMinutes: sess > 0 ? Math.round(mins / sess) : 0,
      sharePct: totalMinutes > 0 ? Math.round((mins / totalMinutes) * 100) : 0,
      accent: def.accent,
    };
  });

  const sortedWindows = [...windows].filter((w) => w.minutes > 0).sort((a, b) => b.minutes - a.minutes);
  const peakWindow = sortedWindows[0] || null;
  const peakHour = maxHourMins > 0 ? hourly.find((h) => h.minutes === maxHourMins) || null : null;

  return {
    windows,
    hourly,
    peakWindow,
    peakHour,
    hasData: totalMinutes > 0,
    explicitTimestampCount,
    totalSessionsAnalyzed: analyzedCount,
  };
}

export function computeSubjectDistribution(
  sessions: StudySession[],
  dailyProgress: DailyProgressRecord[],
  subjects: Subject[],
  allowedDates: Set<string>
): SubjectDistributionItem[] {
  const byId = new Map(subjects.map((s) => [s.id, s]));
  const minutesBySub = new Map<string, number>();
  const sessionsBySub = new Map<string, number>();
  const datesCoveredBySessions = new Set<string>();

  for (const s of sessions) {
    if (!allowedDates.has(s.date)) continue;
    const mins = Math.max(0, Number(s.durationMinutes) || 0);
    if (mins <= 0) continue;
    const key = s.subjectId && byId.has(s.subjectId) ? s.subjectId : 'general';
    minutesBySub.set(key, (minutesBySub.get(key) || 0) + mins);
    sessionsBySub.set(key, (sessionsBySub.get(key) || 0) + 1);
    datesCoveredBySessions.add(s.date);
  }

  // Merge any dailyProgress rollup subject minutes for dates without granular studySession docs
  for (const dp of dailyProgress) {
    if (!allowedDates.has(dp.date) || datesCoveredBySessions.has(dp.date)) continue;
    if (!dp.subjectMinutes) continue;
    for (const [rawKey, rawMins] of Object.entries(dp.subjectMinutes)) {
      const mins = Math.max(0, Number(rawMins) || 0);
      if (mins <= 0) continue;
      const key = byId.has(rawKey) ? rawKey : 'general';
      minutesBySub.set(key, (minutesBySub.get(key) || 0) + mins);
      sessionsBySub.set(key, (sessionsBySub.get(key) || 0) + (dp.completedSessions > 0 ? 1 : 0));
    }
  }

  const totalMinutes = Array.from(minutesBySub.values()).reduce((sum, v) => sum + v, 0);

  const items: SubjectDistributionItem[] = [];
  for (const [id, mins] of minutesBySub.entries()) {
    const sub = byId.get(id);
    const sessCount = sessionsBySub.get(id) || 0;
    items.push({
      subjectId: id,
      name: sub?.name || 'General Study',
      shortName: sub?.shortName || 'General',
      color: sub?.color || '#64748B',
      minutes: Math.round(mins),
      hours: round1(mins / 60),
      sessions: sessCount,
      avgSessionMinutes: sessCount > 0 ? Math.round(mins / sessCount) : 0,
      sharePct: totalMinutes > 0 ? Math.round((mins / totalMinutes) * 100) : 0,
    });
  }

  return items.sort((a, b) => b.minutes - a.minutes);
}

export function computeSessionTypeBreakdown(sessions: StudySession[]): SessionTypeItem[] {
  const totals = new Map<StudySessionType, { mins: number; count: number }>();
  let grandTotal = 0;

  for (const s of sessions) {
    const mins = Math.max(0, Number(s.durationMinutes) || 0);
    if (mins <= 0) continue;
    const prev = totals.get(s.sessionType) || { mins: 0, count: 0 };
    totals.set(s.sessionType, { mins: prev.mins + mins, count: prev.count + 1 });
    grandTotal += mins;
  }

  return (Object.keys(SESSION_TYPE_META) as StudySessionType[])
    .map((type) => {
      const entry = totals.get(type) || { mins: 0, count: 0 };
      const meta = SESSION_TYPE_META[type];
      return {
        type,
        label: meta.label,
        color: meta.color,
        minutes: Math.round(entry.mins),
        hours: round1(entry.mins / 60),
        sessions: entry.count,
        sharePct: grandTotal > 0 ? Math.round((entry.mins / grandTotal) * 100) : 0,
      };
    })
    .filter((item) => item.minutes > 0)
    .sort((a, b) => b.minutes - a.minutes);
}

export function computeAdvancedAnalytics(params: {
  studySessions: StudySession[];
  dailyProgress: DailyProgressRecord[];
  dailyTasks: DailyTask[];
  lectures: Lecture[];
  practiceSets: PracticeSet[];
  subjects: Subject[];
  dailyTargetHours: number;
  rangeDays: AnalyticsRangeDays;
  subjectFilter?: string;
  today?: string;
}): AnalyticsSummary {
  const today = params.today || getTodayStr();
  const targetMinutes = Math.max(30, Math.round((params.dailyTargetHours || 6) * 60));
  const targetHours = round1(targetMinutes / 60);
  const subFilter = params.subjectFilter && params.subjectFilter !== 'ALL' ? params.subjectFilter : null;

  const filteredSessions = subFilter
    ? params.studySessions.filter((s) => s.subjectId === subFilter)
    : params.studySessions;

  const sessionsByDate = new Map<string, StudySession[]>();
  for (const s of filteredSessions) {
    if (!s.date) continue;
    const list = sessionsByDate.get(s.date) || [];
    list.push(s);
    sessionsByDate.set(s.date, list);
  }

  const rollupByDate = new Map<string, DailyProgressRecord>();
  for (const dp of params.dailyProgress) {
    if (dp.date) rollupByDate.set(dp.date, dp);
  }

  const tasksByDate = new Map<string, DailyTask[]>();
  for (const t of params.dailyTasks) {
    if (subFilter && t.subjectId !== subFilter) continue;
    const list = tasksByDate.get(t.date) || [];
    list.push(t);
    tasksByDate.set(t.date, list);
  }

  const lecturesByDate = new Map<string, number>();
  for (const l of params.lectures) {
    if (l.status !== 'COMPLETED') continue;
    if (subFilter && l.subjectId !== subFilter) continue;
    const d = (l.actualStudyDate || l.updatedAt || '').slice(0, 10);
    if (d.length === 10) lecturesByDate.set(d, (lecturesByDate.get(d) || 0) + 1);
  }

  const practiceByDate = new Map<string, number>();
  for (const p of params.practiceSets) {
    if (p.status !== 'COMPLETED') continue;
    if (subFilter && p.subjectId !== subFilter) continue;
    const d = (p.completedAt || p.updatedAt || '').slice(0, 10);
    if (d.length === 10) practiceByDate.set(d, (practiceByDate.get(d) || 0) + 1);
  }

  const buildPointForDate = (date: string, prevDayActive: boolean): DailyFocusPoint => {
    const daySessions = sessionsByDate.get(date) || [];
    const rollup = !subFilter ? rollupByDate.get(date) : undefined;
    const rollupSubMins =
      subFilter && rollupByDate.get(date)?.subjectMinutes
        ? rollupByDate.get(date)!.subjectMinutes![subFilter] || 0
        : 0;

    const sessionMinutes = daySessions.reduce((sum, s) => sum + Math.max(0, s.durationMinutes || 0), 0);
    const deepSessions = daySessions.filter((s) => (s.durationMinutes || 0) >= 25).length;

    const effectiveMinutes = Math.max(
      sessionMinutes,
      subFilter ? rollupSubMins : rollup?.totalMinutes || 0
    );
    const effectiveSessions = Math.max(
      daySessions.length,
      !subFilter && rollup ? rollup.completedSessions : daySessions.length
    );

    const dayTasks = tasksByDate.get(date) || [];
    const tasksCompleted = Math.max(
      dayTasks.filter((t) => t.completed).length,
      !subFilter && rollup ? rollup.tasksCompleted : 0
    );
    const tasksTotal = Math.max(
      dayTasks.length,
      !subFilter && rollup ? rollup.tasksTotal : 0
    );

    const lecturesCompleted = Math.max(
      lecturesByDate.get(date) || 0,
      !subFilter && rollup ? rollup.lecturesCompleted : 0
    );
    const practiceSetsCompleted = Math.max(
      practiceByDate.get(date) || 0,
      !subFilter && rollup ? rollup.practiceSetsCompleted : 0
    );

    const computedScore = computeDailyFocusScore({
      totalMinutes: effectiveMinutes,
      targetMinutes,
      completedSessions: effectiveSessions,
      deepSessions,
      tasksCompleted,
      tasksTotal,
      lecturesCompleted,
      practiceSetsCompleted,
      prevDayActive,
    });

    // When a Firestore dailyProgress rollup exists and matches our unfiltered minutes, respect its stored score
    const score =
      !subFilter && rollup && rollup.totalMinutes >= sessionMinutes && rollup.focusConsistencyScore > 0
        ? Math.max(0, Math.min(100, Math.round(rollup.focusConsistencyScore)))
        : computedScore;

    let source: DailyFocusPoint['source'] = 'none';
    if (rollup && daySessions.length > 0) source = 'combined';
    else if (rollup && effectiveMinutes > 0) source = 'firestore-rollup';
    else if (daySessions.length > 0 || lecturesCompleted > 0 || practiceSetsCompleted > 0) source = 'sessions';

    return {
      date,
      label: formatAxisDate(date, params.rangeDays),
      fullDate: formatFullDate(date),
      minutes: Math.round(effectiveMinutes),
      hours: round1(effectiveMinutes / 60),
      targetHours,
      score,
      movingAvgScore: score,
      sessions: effectiveSessions,
      tasksCompleted,
      tasksTotal,
      lecturesCompleted,
      practiceSetsCompleted,
      targetMet: effectiveMinutes >= targetMinutes,
      source,
    };
  };

  // Build previous-period + current-period series so deltas & continuity are accurate
  const totalWindow = params.rangeDays * 2;
  const fullSeries: DailyFocusPoint[] = [];
  let prevActive = false;

  for (let i = totalWindow - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const point = buildPointForDate(date, prevActive);
    prevActive = point.minutes > 0 || point.lecturesCompleted > 0 || point.practiceSetsCompleted > 0;
    fullSeries.push(point);
  }

  const prevSeries = fullSeries.slice(0, params.rangeDays);
  const dailySeries = fullSeries.slice(params.rangeDays);

  // Rolling 3-day moving average on focus consistency score
  for (let i = 0; i < dailySeries.length; i++) {
    const slice = dailySeries.slice(Math.max(0, i - 2), i + 1);
    const avg = slice.reduce((sum, p) => sum + p.score, 0) / slice.length;
    dailySeries[i].movingAvgScore = Math.round(avg);
  }

  const allowedDates = new Set(dailySeries.map((d) => d.date));
  const rangeSessions = filteredSessions.filter((s) => allowedDates.has(s.date));
  const rangeAllSubjectSessions = params.studySessions.filter((s) => allowedDates.has(s.date));

  const peak = computePeakProductivityWindows(rangeSessions);
  const subjects = computeSubjectDistribution(
    rangeAllSubjectSessions,
    params.dailyProgress,
    params.subjects,
    allowedDates
  );
  const sessionTypes = computeSessionTypeBreakdown(rangeSessions);

  const totalMinutes = dailySeries.reduce((sum, d) => sum + d.minutes, 0);
  const prevMinutes = prevSeries.reduce((sum, d) => sum + d.minutes, 0);
  const totalSessions = dailySeries.reduce((sum, d) => sum + d.sessions, 0);
  const activeDays = dailySeries.filter((d) => d.score > 0).length;
  const targetHitDays = dailySeries.filter((d) => d.targetMet).length;

  const avgConsistencyScore = Math.round(
    dailySeries.reduce((sum, d) => sum + d.score, 0) / Math.max(1, dailySeries.length)
  );
  const prevAvgScore = Math.round(
    prevSeries.reduce((sum, d) => sum + d.score, 0) / Math.max(1, prevSeries.length)
  );
  const prevHasAny = prevSeries.some((d) => d.score > 0);

  let bestDayScore = 0;
  let bestDayDate: string | null = null;
  for (const d of dailySeries) {
    if (d.score > bestDayScore) {
      bestDayScore = d.score;
      bestDayDate = d.date;
    }
  }

  // Consistency streak ending today or yesterday (score >= 40 counts as consistent focus day)
  let consistencyStreak = 0;
  const startIdx =
    dailySeries.length > 0 && dailySeries[dailySeries.length - 1].score >= 40
      ? dailySeries.length - 1
      : dailySeries.length - 2;
  for (let i = startIdx; i >= 0; i--) {
    if (dailySeries[i].score >= 40) {
      consistencyStreak += 1;
    } else {
      break;
    }
  }

  const todayPoint = dailySeries[dailySeries.length - 1];

  return {
    rangeDays: params.rangeDays,
    dailySeries,
    peak,
    subjects,
    sessionTypes,
    kpis: {
      avgConsistencyScore,
      todayScore: todayPoint?.score || 0,
      bestDayScore,
      bestDayDate,
      totalHours: round1(totalMinutes / 60),
      totalMinutes,
      avgDailyHours: round1(totalMinutes / 60 / Math.max(1, params.rangeDays)),
      activeDays,
      targetHitDays,
      totalSessions,
      avgSessionMinutes: totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0,
      consistencyStreak,
      deltaScoreVsPrev: prevHasAny ? avgConsistencyScore - prevAvgScore : null,
      deltaHoursVsPrev: prevHasAny ? round1((totalMinutes - prevMinutes) / 60) : null,
      totalDailyProgressDocs: params.dailyProgress.length,
      totalSessionDocs: params.studySessions.length,
    },
    hasAnyData: totalMinutes > 0 || activeDays > 0 || rangeSessions.length > 0,
  };
}
