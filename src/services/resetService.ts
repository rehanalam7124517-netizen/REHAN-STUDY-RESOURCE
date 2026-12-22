import { collection, getDocs, deleteDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { StudentId } from '../types';
import { resetPlanDays } from './planService';

export async function resetStudentAllData(studentId: StudentId): Promise<void> {
  // Clear local storage entries for this student
  const keysToRemove = [
    `studysync_dates_${studentId}`,
    `studysync_notes_${studentId}`,
    `studysync_backlog_${studentId}`,
    `studysync_sessions_${studentId}`,
    `studysync_questions_${studentId}`,
  ];

  // Also remove all dailyProgress keys
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && (key.startsWith(`studysync_daily_${studentId}_`) || key === `studysync_plan_${studentId}`)) {
      keysToRemove.push(key);
    }
  }

  keysToRemove.forEach((k) => localStorage.removeItem(k));

  // Reset plan to clean default 0s
  await resetPlanDays(studentId);

  // If connected to Firestore, clean subcollections
  if (db && isFirebaseConfigured) {
    const subcollections = ['dailyProgress', 'notes', 'backlog', 'studySessions', 'questionLogs'];
    for (const subcol of subcollections) {
      try {
        const colRef = collection(db, 'students', studentId, subcol);
        const snap = await getDocs(colRef);
        for (const docSnap of snap.docs) {
          await deleteDoc(docSnap.ref);
        }
      } catch (err) {
        console.warn(`Error resetting ${subcol}:`, err);
      }
    }
  }

  // Dispatch reset event
  window.dispatchEvent(new CustomEvent('studysync:data_reset', { detail: { studentId } }));
}
