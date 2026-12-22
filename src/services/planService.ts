import { doc, getDoc, setDoc, getDocs, collection } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { PlanDay, StudentId } from '../types';
import { REHAN_JEE_PLAN, RABSANA_NEET_PLAN } from '../data/defaultPlans';

const LOCAL_PLAN_PREFIX = 'studysync_plan_';

export async function getPlanDays(studentId: StudentId): Promise<PlanDay[]> {
  const localKey = `${LOCAL_PLAN_PREFIX}${studentId}`;

  // Try Firestore if available
  if (db && isFirebaseConfigured) {
    try {
      const colRef = collection(db, 'students', studentId, 'plan');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const days: PlanDay[] = [];
        snap.forEach((d) => {
          days.push(d.data() as PlanDay);
        });
        days.sort((a, b) => a.day - b.day);
        localStorage.setItem(localKey, JSON.stringify(days));
        return days;
      }
    } catch (err) {
      console.warn('Firestore getPlanDays error:', err);
    }
  }

  // Check localStorage
  const stored = localStorage.getItem(localKey);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as PlanDay[];
      if (Array.isArray(parsed) && parsed.length === 30) {
        return parsed.sort((a, b) => a.day - b.day);
      }
    } catch {}
  }

  // Initialize with clean default plan
  const defaultPlan = studentId === 'rehan' ? REHAN_JEE_PLAN : RABSANA_NEET_PLAN;
  // Ensure every day starts with 0 hours, 0 questions, NOT STARTED
  const cleanPlan: PlanDay[] = defaultPlan.map((d) => ({
    ...d,
    status: 'NOT STARTED',
    completionPercent: 0,
    hoursLogged: 0,
    questionsSolved: 0,
    notes: '',
  }));

  localStorage.setItem(localKey, JSON.stringify(cleanPlan));

  const firestore = db;
  if (firestore && isFirebaseConfigured) {
    // Save to Firestore in background
    cleanPlan.forEach((day) => {
      setDoc(doc(firestore, 'students', studentId, 'plan', `day_${day.day}`), day).catch(() => {});
    });
  }

  return cleanPlan;
}

export async function updatePlanDay(studentId: StudentId, updatedDay: PlanDay): Promise<void> {
  const currentPlan = await getPlanDays(studentId);
  const updatedPlan = currentPlan.map((d) => (d.day === updatedDay.day ? updatedDay : d));

  const localKey = `${LOCAL_PLAN_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updatedPlan));

  const firestore = db;
  if (firestore && isFirebaseConfigured) {
    try {
      const docRef = doc(firestore, 'students', studentId, 'plan', `day_${updatedDay.day}`);
      await setDoc(docRef, updatedDay);
    } catch (err) {
      console.warn('Firestore updatePlanDay error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:plan_updated', { detail: { studentId, day: updatedDay.day } }));
}

export async function resetPlanDays(studentId: StudentId): Promise<PlanDay[]> {
  const defaultPlan = studentId === 'rehan' ? REHAN_JEE_PLAN : RABSANA_NEET_PLAN;
  const cleanPlan: PlanDay[] = defaultPlan.map((d) => ({
    ...d,
    status: 'NOT STARTED',
    completionPercent: 0,
    hoursLogged: 0,
    questionsSolved: 0,
    notes: '',
  }));

  const localKey = `${LOCAL_PLAN_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(cleanPlan));

  const firestore = db;
  if (firestore && isFirebaseConfigured) {
    cleanPlan.forEach((day) => {
      setDoc(doc(firestore, 'students', studentId, 'plan', `day_${day.day}`), day).catch(() => {});
    });
  }

  window.dispatchEvent(new CustomEvent('studysync:plan_updated', { detail: { studentId } }));
  return cleanPlan;
}
