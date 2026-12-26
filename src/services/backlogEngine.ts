import { addDays, extractYouTubeVideoId, getTodayStr, isSunday, makeId } from '../data/jeeDefaults';
import type {
  DailyTask,
  Lecture,
  PracticeSet,
  PrepMode,
  ScheduleHistory,
  StudySession,
  Subject,
} from '../types/jee';

export interface SubjectQueueMetrics {
  subject: Subject;
  totalLectures: number;
  completedLectures: number;
  pendingLectures: number;
  inProgressLectures: number;
  totalPracticeSets: number;
  completedPracticeSets: number;
  pendingPracticeSets: number;
  estimatedPendingMinutes: number;
  isClear: boolean;
  nextLecture: Lecture | null;
  livePriorityLectures: Lecture[];
  lectureProgressPct: number;
  practiceProgressPct: number;
}

export interface GlobalModeSummary {
  mode: PrepMode;
  totalLectures: number;
  completedLectures: number;
  pendingLectures: number;
  totalPracticeSets: number;
  completedPracticeSets: number;
  pendingPracticeSets: number;
  estimatedBacklogHours: number;
  clearSubjectsCount: number;
  totalSubjectsCount: number;
}

export function sortLectureQueue(lectures: Lecture[]): Lecture[] {
  return [...lectures].sort((a, b) => {
    if (a.queueOrder !== b.queueOrder) return a.queueOrder - b.queueOrder;
    if (a.scheduledDate !== b.scheduledDate) return a.scheduledDate.localeCompare(b.scheduledDate);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function computeSubjectQueueMetrics(
  subject: Subject,
  allLectures: Lecture[],
  allPracticeSets: PracticeSet[]
): SubjectQueueMetrics {
  const subLectures = sortLectureQueue(allLectures.filter((l) => l.subjectId === subject.id));
  const subPractices = allPracticeSets.filter((p) => p.subjectId === subject.id);

  const completedLectures = subLectures.filter((l) => l.status === 'COMPLETED').length;
  const inProgressLectures = subLectures.filter((l) => l.status === 'IN_PROGRESS').length;
  const pendingList = subLectures.filter((l) => l.status !== 'COMPLETED');
  const pendingLectures = pendingList.length;

  const completedPracticeSets = subPractices.filter((p) => p.status === 'COMPLETED').length;
  const pendingPracticeSets = subPractices.filter((p) => p.status !== 'COMPLETED').length;

  const estimatedPendingMinutes = pendingList.reduce(
    (sum, l) => sum + Math.max(0, (l.durationMinutes || 0) - Math.floor((l.lastWatchedSeconds || 0) / 60)),
    0
  );

  const livePriorityLectures = pendingList.filter((l) => l.isLivePriority);
  const nextLecture = livePriorityLectures[0] || pendingList[0] || null;

  const isClear = pendingLectures === 0 && pendingPracticeSets === 0;

  return {
    subject,
    totalLectures: subLectures.length,
    completedLectures,
    pendingLectures,
    inProgressLectures,
    totalPracticeSets: subPractices.length,
    completedPracticeSets,
    pendingPracticeSets,
    estimatedPendingMinutes,
    isClear,
    nextLecture,
    livePriorityLectures,
    lectureProgressPct: subLectures.length ? Math.round((completedLectures / subLectures.length) * 100) : 100,
    practiceProgressPct: subPractices.length ? Math.round((completedPracticeSets / subPractices.length) * 100) : 100,
  };
}

export function computeAllSubjectMetrics(
  subjects: Subject[],
  lectures: Lecture[],
  practiceSets: PracticeSet[]
): SubjectQueueMetrics[] {
  return [...subjects]
    .sort((a, b) => a.order - b.order)
    .map((subject) => computeSubjectQueueMetrics(subject, lectures, practiceSets));
}

export function computePreparationMode(
  subjects: Subject[],
  lectures: Lecture[],
  practiceSets: PracticeSet[]
): GlobalModeSummary {
  const perSubject = computeAllSubjectMetrics(subjects, lectures, practiceSets);
  const totalLectures = perSubject.reduce((s, m) => s + m.totalLectures, 0);
  const completedLectures = perSubject.reduce((s, m) => s + m.completedLectures, 0);
  const pendingLectures = perSubject.reduce((s, m) => s + m.pendingLectures, 0);
  const totalPracticeSets = perSubject.reduce((s, m) => s + m.totalPracticeSets, 0);
  const completedPracticeSets = perSubject.reduce((s, m) => s + m.completedPracticeSets, 0);
  const pendingPracticeSets = perSubject.reduce((s, m) => s + m.pendingPracticeSets, 0);
  const estimatedBacklogHours =
    Math.round((perSubject.reduce((s, m) => s + m.estimatedPendingMinutes, 0) / 60) * 10) / 10;

  const mode: PrepMode = pendingLectures === 0 && pendingPracticeSets === 0 ? 'NORMAL' : 'BACKLOG';

  return {
    mode,
    totalLectures,
    completedLectures,
    pendingLectures,
    totalPracticeSets,
    completedPracticeSets,
    pendingPracticeSets,
    estimatedBacklogHours,
    clearSubjectsCount: perSubject.filter((m) => m.isClear).length,
    totalSubjectsCount: perSubject.length,
  };
}

/**
 * Normalized key for duplicate lecture detection.
 */
export function normalizeYouTubeKey(url: string): string | null {
  const videoId = extractYouTubeVideoId(url);
  return videoId ? videoId.toLowerCase() : null;
}

export function findDuplicateLecture(
  candidate: { subjectId: string; chapterId: string; title: string; youtubeUrl?: string; lectureNumber?: number },
  existingLectures: Lecture[]
): Lecture | null {
  const ytKey = candidate.youtubeUrl ? normalizeYouTubeKey(candidate.youtubeUrl) : null;
  const normTitle = candidate.title.trim().toLowerCase();

  for (const existing of existingLectures) {
    if (ytKey && existing.youtubeUrl) {
      const existingYt = normalizeYouTubeKey(existing.youtubeUrl);
      if (existingYt && existingYt === ytKey) return existing;
    }
    if (
      existing.subjectId === candidate.subjectId &&
      existing.chapterId === candidate.chapterId &&
      existing.title.trim().toLowerCase() === normTitle
    ) {
      return existing;
    }
  }
  return null;
}

export interface EnqueueLectureInput {
  id?: string;
  ownerId: string;
  subjectId: string;
  chapterId: string;
  lectureNumber?: number;
  title: string;
  youtubeUrl: string;
  scheduledDate: string;
  durationMinutes: number;
  playbackSpeed?: number;
  practiceSetId?: string;
  sundayReleaseId?: string;
  notes?: string;
  videoSourceType?: 'YOUTUBE' | 'DIRECT_URL' | 'LOCAL_VIDEO';
  videoFileName?: string;
  videoSizeBytes?: number;
}

export interface EnqueueLectureResult {
  lecture: Lecture;
  shiftedLectures: Lecture[];
  historyEvents: ScheduleHistory[];
  branch: 'LIVE_PRIORITY' | 'QUEUE_APPEND';
}

/**
 * Smart Backlog Engine Core Rule:
 * - Case A (subject has NO pending lectures):
 *   Treat new lecture as live-priority (`isLivePriority: true`).
 *   If scheduled on a Sunday, shift subsequent uncompleted lectures of THAT subject only
 *   forward by +1 day (without touching unrelated subjects or resetting progress).
 * - Case B (subject HAS pending lectures):
 *   Append to the END of that subject's existing lecture queue (`isLivePriority: false`).
 *   Do not interrupt the backlog sequence.
 */
export function enqueueNewLecture(
  input: EnqueueLectureInput,
  existingLectures: Lecture[],
  nowIso: string = new Date().toISOString()
): EnqueueLectureResult {
  const subjectLectures = sortLectureQueue(
    existingLectures.filter((l) => l.subjectId === input.subjectId)
  );
  const pendingInSubject = subjectLectures.filter((l) => l.status !== 'COMPLETED');
  const maxQueueOrder = subjectLectures.reduce((m, l) => Math.max(m, l.queueOrder || 0), 0);
  const maxLectureNumber = subjectLectures.reduce((m, l) => Math.max(m, l.lectureNumber || 0), 0);

  const lectureId = input.id || makeId('lec');
  const shiftedLectures: Lecture[] = [];
  const historyEvents: ScheduleHistory[] = [];

  if (pendingInSubject.length === 0) {
    // CASE A: Subject queue is clear -> live-priority lecture
    const newLecture: Lecture = {
      id: lectureId,
      ownerId: input.ownerId,
      subjectId: input.subjectId,
      chapterId: input.chapterId,
      lectureNumber: input.lectureNumber ?? maxLectureNumber + 1,
      title: input.title.trim(),
      youtubeUrl: input.youtubeUrl.trim(),
      scheduledDate: input.scheduledDate,
      originalScheduledDate: input.scheduledDate,
      durationMinutes: input.durationMinutes,
      status: 'PENDING',
      lastWatchedSeconds: 0,
      playbackSpeed: input.playbackSpeed ?? 1,
      queueOrder: maxQueueOrder + 1,
      isLivePriority: true,
      practiceSetId: input.practiceSetId,
      sundayReleaseId: input.sundayReleaseId,
      notes: input.notes,
      videoSourceType: input.videoSourceType,
      videoFileName: input.videoFileName,
      videoSizeBytes: input.videoSizeBytes,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    historyEvents.push({
      id: makeId('hist'),
      ownerId: input.ownerId,
      eventType: 'LIVE_PRIORITY_SET',
      subjectId: input.subjectId,
      lectureId: newLecture.id,
      newDate: newLecture.scheduledDate,
      summary: `Queued "${newLecture.title}" as live-priority (no pending lectures in subject).`,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    // If scheduled on Sunday, shift any existing future uncompleted lectures of THIS subject only by +1 day
    if (isSunday(input.scheduledDate)) {
      const toShift = existingLectures.filter(
        (l) =>
          l.subjectId === input.subjectId &&
          l.status !== 'COMPLETED' &&
          l.scheduledDate >= input.scheduledDate
      );
      for (const l of toShift) {
        const nextDate = addDays(l.scheduledDate, 1);
        shiftedLectures.push({
          ...l,
          scheduledDate: nextDate,
          updatedAt: nowIso,
        });
        historyEvents.push({
          id: makeId('hist'),
          ownerId: input.ownerId,
          eventType: 'SUNDAY_SHIFT',
          subjectId: l.subjectId,
          lectureId: l.id,
          previousDate: l.scheduledDate,
          newDate: nextDate,
          summary: `Shifted "${l.title}" forward by 1 day due to Sunday live lecture.`,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    }

    return {
      lecture: newLecture,
      shiftedLectures,
      historyEvents,
      branch: 'LIVE_PRIORITY',
    };
  }

  // CASE B: Subject has pending backlog -> append strictly to end of queue
  const newLecture: Lecture = {
    id: lectureId,
    ownerId: input.ownerId,
    subjectId: input.subjectId,
    chapterId: input.chapterId,
    lectureNumber: input.lectureNumber ?? maxLectureNumber + 1,
    title: input.title.trim(),
    youtubeUrl: input.youtubeUrl.trim(),
    scheduledDate: input.scheduledDate,
    originalScheduledDate: input.scheduledDate,
    durationMinutes: input.durationMinutes,
    status: 'PENDING',
    lastWatchedSeconds: 0,
    playbackSpeed: input.playbackSpeed ?? 1,
    queueOrder: maxQueueOrder + 1,
    isLivePriority: false,
    practiceSetId: input.practiceSetId,
    sundayReleaseId: input.sundayReleaseId,
    notes: input.notes,
    videoSourceType: input.videoSourceType,
    videoFileName: input.videoFileName,
    videoSizeBytes: input.videoSizeBytes,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  historyEvents.push({
    id: makeId('hist'),
    ownerId: input.ownerId,
    eventType: 'BACKLOG_QUEUE_APPEND',
    subjectId: input.subjectId,
    lectureId: newLecture.id,
    newDate: newLecture.scheduledDate,
    summary: `Appended "${newLecture.title}" to end of queue (#${newLecture.queueOrder}) behind ${pendingInSubject.length} pending lecture(s).`,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  return {
    lecture: newLecture,
    shiftedLectures: [],
    historyEvents,
    branch: 'QUEUE_APPEND',
  };
}

/**
 * Schedule Protection:
 * Changing scheduledDate NEVER resets lecture progress, originalScheduledDate,
 * actualStudyDate, status, lastWatchedSeconds, or practiceSetId.
 */
export function rescheduleLecture(
  lecture: Lecture,
  newDate: string,
  reason = 'Manual schedule adjustment',
  nowIso: string = new Date().toISOString()
): { updated: Lecture; historyEvent: ScheduleHistory } {
  const prevDate = lecture.scheduledDate;
  const updated: Lecture = {
    ...lecture,
    scheduledDate: newDate,
    originalScheduledDate: lecture.originalScheduledDate || prevDate,
    updatedAt: nowIso,
  };
  const historyEvent: ScheduleHistory = {
    id: makeId('hist'),
    ownerId: lecture.ownerId,
    eventType: 'MANUAL_RESCHEDULE',
    subjectId: lecture.subjectId,
    lectureId: lecture.id,
    previousDate: prevDate,
    newDate,
    summary: `${reason}: "${lecture.title}" moved from ${prevDate} to ${newDate}.`,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  return { updated, historyEvent };
}

/**
 * Shifts a subject's pending lectures forward by +N days starting from `fromDate`
 * (strictly isolated to that subject).
 */
export function shiftSubjectScheduleForward(
  subjectId: string,
  fromDate: string,
  daysToShift: number,
  allLectures: Lecture[],
  reason = 'Sunday live lecture shift',
  nowIso: string = new Date().toISOString()
): { shifted: Lecture[]; historyEvents: ScheduleHistory[] } {
  const shifted: Lecture[] = [];
  const historyEvents: ScheduleHistory[] = [];
  for (const lec of allLectures) {
    if (lec.subjectId !== subjectId || lec.status === 'COMPLETED' || lec.scheduledDate < fromDate) {
      continue;
    }
    const newDate = addDays(lec.scheduledDate, daysToShift);
    shifted.push({ ...lec, scheduledDate: newDate, updatedAt: nowIso });
    historyEvents.push({
      id: makeId('hist'),
      ownerId: lec.ownerId,
      eventType: 'SUNDAY_SHIFT',
      subjectId,
      lectureId: lec.id,
      previousDate: lec.scheduledDate,
      newDate,
      summary: `${reason}: "${lec.title}" shifted +${daysToShift}d (${lec.scheduledDate} → ${newDate}).`,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }
  return { shifted, historyEvents };
}

export interface DayStudyStats {
  date: string;
  loggedMinutes: number;
  effectiveMinutes: number;
  completedLectures: number;
  completedDpps: number;
  notesCount: number;
  completedTasks: number;
  targetHoursMet: boolean;
  qualified: boolean;
  reasons: string[];
}

export interface StreakOverview {
  currentStreak: number;
  longestStreak: number;
  activeLast84: number;
  consistency30: number;
  qualifiedToday: boolean;
  todayStats: DayStudyStats;
  dailyTargetMinutes: number;
  byDate: Map<string, DayStudyStats>;
}

export interface StreakInputData {
  studySessions: StudySession[];
  lectures: Lecture[];
  practiceSets?: PracticeSet[];
  notes?: { createdAt?: string; updatedAt?: string }[];
  dailyTasks?: DailyTask[];
  dailyTargetHours?: number;
  streakStartDate?: string;
}

export function computeStreakOverview(
  data: StreakInputData,
  today: string = getTodayStr()
): StreakOverview {
  const targetHours = Math.max(0.5, Number(data.dailyTargetHours) || 6);
  const dailyTargetMinutes = Math.round(targetHours * 60);
  const startFloor = data.streakStartDate && data.streakStartDate.length === 10 ? data.streakStartDate : '';
  const map = new Map<string, DayStudyStats>();

  const ensure = (rawDate: string | undefined): DayStudyStats | null => {
    if (!rawDate || rawDate.length < 10) return null;
    const date = rawDate.slice(0, 10);
    if (startFloor && date < startFloor) return null;
    let entry = map.get(date);
    if (!entry) {
      entry = {
        date,
        loggedMinutes: 0,
        effectiveMinutes: 0,
        completedLectures: 0,
        completedDpps: 0,
        notesCount: 0,
        completedTasks: 0,
        targetHoursMet: false,
        qualified: false,
        reasons: [],
      };
      map.set(date, entry);
    }
    return entry;
  };

  // Track which lectureIds already have a logged studySession on a date to avoid double counting hours
  const sessionLectureKeys = new Set<string>();
  for (const s of data.studySessions) {
    const entry = ensure(s.date);
    if (!entry) continue;
    const mins = Math.max(0, s.durationMinutes || 0);
    entry.loggedMinutes += mins;
    entry.effectiveMinutes += mins;
    if (s.lectureId) {
      sessionLectureKeys.add(`${entry.date}::${s.lectureId}`);
    }
  }

  for (const l of data.lectures) {
    if (l.status !== 'COMPLETED') continue;
    const doneDate = (l.actualStudyDate || l.updatedAt || '').slice(0, 10);
    const entry = ensure(doneDate);
    if (!entry) continue;
    entry.completedLectures += 1;
    if (!sessionLectureKeys.has(`${entry.date}::${l.id}`)) {
      entry.effectiveMinutes += Math.max(15, l.durationMinutes || 45);
    }
  }

  for (const ps of data.practiceSets || []) {
    if (ps.status !== 'COMPLETED') continue;
    const doneDate = (ps.completedAt || ps.updatedAt || '').slice(0, 10);
    const entry = ensure(doneDate);
    if (!entry) continue;
    entry.completedDpps += 1;
    entry.effectiveMinutes += 30;
  }

  for (const n of data.notes || []) {
    const noteDate = (n.updatedAt || n.createdAt || '').slice(0, 10);
    const entry = ensure(noteDate);
    if (!entry) continue;
    entry.notesCount += 1;
  }

  for (const t of data.dailyTasks || []) {
    if (!t.completed) continue;
    const entry = ensure(t.date);
    if (!entry) continue;
    entry.completedTasks += 1;
  }

  const qualifiedDates = new Set<string>();
  for (const entry of map.values()) {
    entry.targetHoursMet = entry.effectiveMinutes >= dailyTargetMinutes;
    const reasons: string[] = [];
    if (entry.targetHoursMet) reasons.push('Target hrs');
    if (entry.completedLectures > 0) reasons.push(`${entry.completedLectures} lec`);
    if (entry.completedDpps > 0) reasons.push(`${entry.completedDpps} DPP`);
    if (entry.notesCount > 0) reasons.push(`${entry.notesCount} note${entry.notesCount > 1 ? 's' : ''}`);
    entry.reasons = reasons;
    entry.qualified = reasons.length > 0;
    if (entry.qualified) qualifiedDates.add(entry.date);
  }

  // Current streak stays alive if yesterday qualified even before today finishes
  let cur = 0;
  let cursor = qualifiedDates.has(today) ? today : addDays(today, -1);
  while (qualifiedDates.has(cursor)) {
    cur++;
    cursor = addDays(cursor, -1);
    if (cur > 3650) break;
  }

  // Longest historical qualified streak
  const sortedDates = Array.from(qualifiedDates).sort();
  let best = cur;
  let run = 0;
  let prevDate: string | null = null;
  for (const d of sortedDates) {
    if (prevDate && addDays(prevDate, 1) === d) {
      run++;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prevDate = d;
  }

  let active84 = 0;
  let active30 = 0;
  for (let i = 0; i < 84; i++) {
    const d = addDays(today, -i);
    if (qualifiedDates.has(d)) {
      active84++;
      if (i < 30) active30++;
    }
  }

  const todayStats: DayStudyStats = map.get(today) || {
    date: today,
    loggedMinutes: 0,
    effectiveMinutes: 0,
    completedLectures: 0,
    completedDpps: 0,
    notesCount: 0,
    completedTasks: 0,
    targetHoursMet: false,
    qualified: false,
    reasons: [],
  };

  return {
    currentStreak: cur,
    longestStreak: best,
    activeLast84: active84,
    consistency30: Math.round((active30 / 30) * 100),
    qualifiedToday: todayStats.qualified,
    todayStats,
    dailyTargetMinutes,
    byDate: map,
  };
}

export function computeStudyStreak(
  sessions: StudySession[],
  dailyTasks: DailyTask[],
  lectures: Lecture[],
  today: string = getTodayStr(),
  extras?: {
    practiceSets?: PracticeSet[];
    notes?: { createdAt?: string; updatedAt?: string }[];
    dailyTargetHours?: number;
    streakStartDate?: string;
  }
): number {
  return computeStreakOverview(
    {
      studySessions: sessions,
      dailyTasks,
      lectures,
      practiceSets: extras?.practiceSets,
      notes: extras?.notes,
      dailyTargetHours: extras?.dailyTargetHours,
      streakStartDate: extras?.streakStartDate,
    },
    today
  ).currentStreak;
}

export interface BacklogTrendPoint {
  date: string;
  label: string;
  pendingLectures: number;
  pendingPractice: number;
  totalPending: number;
}

export function computeBacklogTrend(
  lectures: Lecture[],
  practiceSets: PracticeSet[],
  days = 14,
  today: string = getTodayStr()
): BacklogTrendPoint[] {
  const points: BacklogTrendPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const date = addDays(today, -i);
    const pendingLectures = lectures.filter((l) => {
      const createdDate = (l.createdAt || '').slice(0, 10) || l.originalScheduledDate;
      if (createdDate > date) return false;
      if (l.status !== 'COMPLETED') return true;
      const doneDate = l.actualStudyDate || l.updatedAt.slice(0, 10);
      return doneDate > date;
    }).length;

    const pendingPractice = practiceSets.filter((p) => {
      const createdDate = (p.createdAt || '').slice(0, 10) || (p.dueDate || date);
      if (createdDate > date) return false;
      if (p.status !== 'COMPLETED') return true;
      const doneDate = (p.completedAt || p.updatedAt).slice(0, 10);
      return doneDate > date;
    }).length;

    const [y, m, d] = date.split('-').map(Number);
    const label = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(
      new Date(y, m - 1, d)
    );

    points.push({
      date,
      label,
      pendingLectures,
      pendingPractice,
      totalPending: pendingLectures + pendingPractice,
    });
  }
  return points;
}
