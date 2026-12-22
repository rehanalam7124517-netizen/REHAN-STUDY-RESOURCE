import { doc, getDocs, setDoc, collection } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { QuestionLog, StudentId } from '../types';
import { getTodayDateString } from './progressService';

const LOCAL_QUESTIONS_PREFIX = 'studysync_questions_';

export async function getQuestionLogs(studentId: StudentId): Promise<QuestionLog[]> {
  const localKey = `${LOCAL_QUESTIONS_PREFIX}${studentId}`;

  if (db && isFirebaseConfigured) {
    try {
      const colRef = collection(db, 'students', studentId, 'questionLogs');
      const snap = await getDocs(colRef);
      const logs: QuestionLog[] = [];
      snap.forEach((d) => {
        logs.push(d.data() as QuestionLog);
      });
      logs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      localStorage.setItem(localKey, JSON.stringify(logs));
      return logs;
    } catch (err) {
      console.warn('Firestore getQuestionLogs error:', err);
    }
  }

  const stored = localStorage.getItem(localKey);
  if (stored) {
    try {
      return JSON.parse(stored) as QuestionLog[];
    } catch {}
  }

  return [];
}

export async function logQuestions(
  studentId: StudentId,
  data: {
    subject: string;
    chapter: string;
    attempted: number;
    correct: number;
    wrong: number;
    skipped: number;
  }
): Promise<QuestionLog> {
  const id = `qlog_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const attempted = Number(data.attempted) || 0;
  const correct = Number(data.correct) || 0;
  const wrong = Number(data.wrong) || 0;
  const skipped = Number(data.skipped) || 0;

  const accuracy = attempted > 0 ? Number(((correct / attempted) * 100).toFixed(1)) : 0;
  const now = new Date().toISOString();
  const date = getTodayDateString();

  const newLog: QuestionLog = {
    id,
    subject: data.subject,
    chapter: data.chapter,
    attempted,
    correct,
    wrong,
    skipped,
    accuracy,
    date,
    createdAt: now,
  };

  const current = await getQuestionLogs(studentId);
  const updated = [newLog, ...current];

  const localKey = `${LOCAL_QUESTIONS_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'questionLogs', id);
      await setDoc(docRef, newLog);
    } catch (err) {
      console.warn('Firestore logQuestions error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:questions_logged', { detail: { studentId } }));
  return newLog;
}
