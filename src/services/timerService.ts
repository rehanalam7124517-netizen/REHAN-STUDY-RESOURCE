import { doc, getDocs, setDoc, collection } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { StudySession, StudentId } from '../types';
import { getDailyProgress, saveDailyProgress, getTodayDateString } from './progressService';

const LOCAL_SESSIONS_PREFIX = 'studysync_sessions_';

export async function getStudySessions(studentId: StudentId): Promise<StudySession[]> {
  const localKey = `${LOCAL_SESSIONS_PREFIX}${studentId}`;

  if (db && isFirebaseConfigured) {
    try {
      const colRef = collection(db, 'students', studentId, 'studySessions');
      const snap = await getDocs(colRef);
      const sessions: StudySession[] = [];
      snap.forEach((d) => {
        sessions.push(d.data() as StudySession);
      });
      sessions.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());
      localStorage.setItem(localKey, JSON.stringify(sessions));
      return sessions;
    } catch (err) {
      console.warn('Firestore getStudySessions error:', err);
    }
  }

  const stored = localStorage.getItem(localKey);
  if (stored) {
    try {
      return JSON.parse(stored) as StudySession[];
    } catch {}
  }

  return [];
}

export async function recordStudySession(
  studentId: StudentId,
  sessionData: {
    durationMinutes: number;
    subject: string;
    chapter: string;
    blockType: 'MAIN STUDY' | 'REVISION' | 'QUESTIONS';
  }
): Promise<StudySession> {
  const id = `session_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const newSession: StudySession = {
    id,
    ...sessionData,
    completedAt: now,
  };

  // Add to sessions
  const current = await getStudySessions(studentId);
  const updated = [newSession, ...current];

  const localKey = `${LOCAL_SESSIONS_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'studySessions', id);
      await setDoc(docRef, newSession);
    } catch (err) {
      console.warn('Firestore recordStudySession error:', err);
    }
  }

  // Update today's progress by adding the hours (rounded to 1 decimal)
  const todayStr = getTodayDateString();
  const todayProgress = await getDailyProgress(studentId, todayStr);
  const hoursToAdd = Number((sessionData.durationMinutes / 60).toFixed(2));

  if (sessionData.blockType === 'MAIN STUDY') {
    todayProgress.blocks.mainStudy.hours = Number((todayProgress.blocks.mainStudy.hours + hoursToAdd).toFixed(2));
    if (sessionData.subject) todayProgress.blocks.mainStudy.subject = sessionData.subject;
    if (sessionData.chapter) todayProgress.blocks.mainStudy.chapter = sessionData.chapter;
  } else if (sessionData.blockType === 'REVISION') {
    todayProgress.blocks.revision.hours = Number((todayProgress.blocks.revision.hours + hoursToAdd).toFixed(2));
    if (sessionData.subject) todayProgress.blocks.revision.subject = sessionData.subject;
    if (sessionData.chapter) todayProgress.blocks.revision.chapter = sessionData.chapter;
  } else {
    todayProgress.blocks.questions.hours = Number((todayProgress.blocks.questions.hours + hoursToAdd).toFixed(2));
    if (sessionData.subject) todayProgress.blocks.questions.subject = sessionData.subject;
    if (sessionData.chapter) todayProgress.blocks.questions.chapter = sessionData.chapter;
  }

  await saveDailyProgress(studentId, todayStr, todayProgress);

  window.dispatchEvent(new CustomEvent('studysync:timer_session_saved', { detail: { studentId } }));
  return newSession;
}
