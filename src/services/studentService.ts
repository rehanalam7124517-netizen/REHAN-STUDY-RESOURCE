import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { StudentId, StudentProfile } from '../types';

export const DEFAULT_PROFILES: Record<StudentId, StudentProfile> = {
  rehan: {
    id: 'rehan',
    name: 'REHAN',
    exam: 'JEE',
    dailyTarget: 8,
    subjects: ['PHYSICS', 'CHEMISTRY', 'MATHEMATICS'],
    createdAt: new Date().toISOString(),
  },
  rabsana: {
    id: 'rabsana',
    name: 'RABSANA',
    exam: 'NEET',
    dailyTarget: 8,
    subjects: ['PHYSICS', 'CHEMISTRY', 'BIOLOGY'],
    createdAt: new Date().toISOString(),
  },
};

const LOCAL_STORAGE_KEY_PREFIX = 'studysync_profile_';

export async function getStudentProfile(studentId: StudentId): Promise<StudentProfile> {
  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${studentId}`;
  
  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId);
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data() as StudentProfile;
        localStorage.setItem(localKey, JSON.stringify(data));
        return data;
      } else {
        // Initial setup for profile
        const defaultProfile = DEFAULT_PROFILES[studentId];
        await setDoc(docRef, defaultProfile);
        localStorage.setItem(localKey, JSON.stringify(defaultProfile));
        return defaultProfile;
      }
    } catch (err) {
      console.warn('Firestore getStudentProfile fallback to local:', err);
    }
  }

  // Fallback to localStorage or default
  const stored = localStorage.getItem(localKey);
  if (stored) {
    try {
      return JSON.parse(stored) as StudentProfile;
    } catch {
      // parse error
    }
  }

  const defaultProfile = DEFAULT_PROFILES[studentId];
  localStorage.setItem(localKey, JSON.stringify(defaultProfile));
  return defaultProfile;
}

export async function updateStudentProfile(studentId: StudentId, updates: Partial<StudentProfile>): Promise<StudentProfile> {
  const current = await getStudentProfile(studentId);
  const updated: StudentProfile = {
    ...current,
    ...updates,
  };

  const localKey = `${LOCAL_STORAGE_KEY_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId);
      await setDoc(docRef, updated, { merge: true });
    } catch (err) {
      console.warn('Firestore updateStudentProfile error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:profile_updated', { detail: { studentId } }));
  return updated;
}
