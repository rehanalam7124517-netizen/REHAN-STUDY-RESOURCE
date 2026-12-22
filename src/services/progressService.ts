import { doc, getDoc, setDoc, getDocs, collection } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { DailyProgress, StudentId, StudentStats } from '../types';
import { getStudentProfile } from './studentService';
import { getPlanDays } from './planService';
import { getQuestionLogs } from './questionsService';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createEmptyDailyProgress(date: string): DailyProgress {
  return {
    date,
    totalHours: 0,
    completed: false,
    blocks: {
      mainStudy: {
        subject: 'PHYSICS',
        chapter: '',
        hours: 0,
        isCompleted: false,
        notes: '',
      },
      revision: {
        subject: 'CHEMISTRY',
        chapter: '',
        hours: 0,
        isCompleted: false,
        notes: '',
      },
      questions: {
        subject: 'MATHEMATICS',
        chapter: '',
        hours: 0,
        isCompleted: false,
        notes: '',
      },
    },
    updatedAt: new Date().toISOString(),
  };
}

const LOCAL_DAILY_PREFIX = 'studysync_daily_';

export async function getDailyProgress(studentId: StudentId, date: string): Promise<DailyProgress> {
  const localKey = `${LOCAL_DAILY_PREFIX}${studentId}_${date}`;

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'dailyProgress', date);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data() as DailyProgress;
        localStorage.setItem(localKey, JSON.stringify(data));
        return data;
      }
    } catch (err) {
      console.warn('Firestore getDailyProgress error:', err);
    }
  }

  const stored = localStorage.getItem(localKey);
  if (stored) {
    try {
      return JSON.parse(stored) as DailyProgress;
    } catch {
      // parse error
    }
  }

  // Profile default subject for questions block
  const empty = createEmptyDailyProgress(date);
  if (studentId === 'rabsana') {
    empty.blocks.questions.subject = 'BIOLOGY';
  }
  return empty;
}

export async function saveDailyProgress(studentId: StudentId, date: string, progress: DailyProgress): Promise<void> {
  const profile = await getStudentProfile(studentId);
  const target = profile.dailyTarget || 8;

  const total = Number(
    (
      (progress.blocks.mainStudy?.hours || 0) +
      (progress.blocks.revision?.hours || 0) +
      (progress.blocks.questions?.hours || 0)
    ).toFixed(2)
  );

  const updatedProgress: DailyProgress = {
    ...progress,
    totalHours: total,
    completed: total >= target,
    updatedAt: new Date().toISOString(),
  };

  const localKey = `${LOCAL_DAILY_PREFIX}${studentId}_${date}`;
  localStorage.setItem(localKey, JSON.stringify(updatedProgress));

  // Maintain list of all dates logged
  const indexKey = `studysync_dates_${studentId}`;
  let dates: string[] = [];
  try {
    const raw = localStorage.getItem(indexKey);
    if (raw) dates = JSON.parse(raw);
  } catch {}
  if (!dates.includes(date)) {
    dates.push(date);
    localStorage.setItem(indexKey, JSON.stringify(dates));
  }

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'dailyProgress', date);
      await setDoc(docRef, updatedProgress);
    } catch (err) {
      console.warn('Firestore saveDailyProgress error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:progress_updated', { detail: { studentId, date } }));
}

export async function getAllDailyProgress(studentId: StudentId): Promise<DailyProgress[]> {
  const results: DailyProgress[] = [];

  if (db && isFirebaseConfigured) {
    try {
      const colRef = collection(db, 'students', studentId, 'dailyProgress');
      const snap = await getDocs(colRef);
      snap.forEach((doc) => {
        results.push(doc.data() as DailyProgress);
      });
      return results;
    } catch (err) {
      console.warn('Firestore getAllDailyProgress error:', err);
    }
  }

  const indexKey = `studysync_dates_${studentId}`;
  let dates: string[] = [];
  try {
    const raw = localStorage.getItem(indexKey);
    if (raw) dates = JSON.parse(raw);
  } catch {}

  for (const date of dates) {
    const raw = localStorage.getItem(`${LOCAL_DAILY_PREFIX}${studentId}_${date}`);
    if (raw) {
      try {
        results.push(JSON.parse(raw));
      } catch {}
    }
  }

  return results;
}

export async function getStudentStats(studentId: StudentId): Promise<StudentStats> {
  const profile = await getStudentProfile(studentId);
  const target = profile.dailyTarget || 8;
  const todayStr = getTodayDateString();

  const allProgress = await getAllDailyProgress(studentId);
  const planDays = await getPlanDays(studentId);
  const questionLogs = await getQuestionLogs(studentId);

  // Today's progress
  const todayProgress = allProgress.find((p) => p.date === todayStr) || await getDailyProgress(studentId, todayStr);
  const todayHours = todayProgress?.totalHours || 0;

  // Week calculation (Monday to Sunday of current week)
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7; // Monday = 0, Sunday = 6
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek);
  monday.setHours(0, 0, 0, 0);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let weekHours = 0;
  let monthHours = 0;
  let totalHours = 0;
  let completedDays = 0;

  const completedDatesSet = new Set<string>();

  for (const p of allProgress) {
    totalHours += p.totalHours || 0;
    const pDate = new Date(p.date + 'T00:00:00');

    if (pDate >= monday) {
      weekHours += p.totalHours || 0;
    }
    if (pDate >= startOfMonth) {
      monthHours += p.totalHours || 0;
    }
    if ((p.totalHours || 0) >= target) {
      completedDays++;
      completedDatesSet.add(p.date);
    }
  }

  // Calculate Streaks
  let currentStreak = 0;
  let longestStreak = 0;

  // Check today first, then step back day by day
  let checkDate = new Date(now);
  let checkStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;

  // If today is completed, streak includes today. Otherwise if yesterday was completed, streak starts from yesterday
  if (completedDatesSet.has(checkStr)) {
    while (completedDatesSet.has(checkStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
    }
  } else {
    // Check yesterday
    checkDate.setDate(checkDate.getDate() - 1);
    checkStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
    while (completedDatesSet.has(checkStr)) {
      currentStreak++;
      checkDate.setDate(checkDate.getDate() - 1);
      checkStr = `${checkDate.getFullYear()}-${String(checkDate.getMonth() + 1).padStart(2, '0')}-${String(checkDate.getDate()).padStart(2, '0')}`;
    }
  }

  // Longest streak
  const sortedDates = Array.from(completedDatesSet).sort();
  let tempStreak = 0;
  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prev = new Date(sortedDates[i - 1]);
      const curr = new Date(sortedDates[i]);
      const diffTime = curr.getTime() - prev.getTime();
      const diffDays = Math.round(diffTime / (1000 * 3600 * 24));
      if (diffDays === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    if (tempStreak > longestStreak) {
      longestStreak = tempStreak;
    }
  }

  // Chapters done
  const chaptersDone = planDays.filter((d) => d.status === 'COMPLETED').length;

  // Questions solved
  const questionsSolved = questionLogs.reduce((acc, log) => acc + (log.attempted || 0), 0);

  // Missed days: days recorded with totalHours < target
  const missedDays = allProgress.filter((p) => p.date !== todayStr && (p.totalHours || 0) < target).length;

  return {
    todayHours: Number(todayHours.toFixed(1)),
    weekHours: Number(weekHours.toFixed(1)),
    monthHours: Number(monthHours.toFixed(1)),
    totalHours: Number(totalHours.toFixed(1)),
    currentStreak,
    longestStreak,
    completedDays,
    missedDays,
    chaptersDone,
    questionsSolved,
  };
}

export async function getWeeklyChartData(studentId: StudentId): Promise<{ dayLabel: string; date: string; hours: number; isToday: boolean }[]> {
  const daysLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const now = new Date();
  const dayOfWeek = (now.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek);

  const todayStr = getTodayDateString();
  const result = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    
    // fetch progress
    const progress = await getDailyProgress(studentId, dateStr);
    result.push({
      dayLabel: daysLabels[i],
      date: dateStr,
      hours: progress.totalHours || 0,
      isToday: dateStr === todayStr,
    });
  }

  return result;
}
