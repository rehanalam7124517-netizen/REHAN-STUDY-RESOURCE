import { doc, getDocs, setDoc, deleteDoc, collection } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { BacklogItem, StudentId } from '../types';

const LOCAL_BACKLOG_PREFIX = 'studysync_backlog_';

export async function getBacklogItems(studentId: StudentId): Promise<BacklogItem[]> {
  const localKey = `${LOCAL_BACKLOG_PREFIX}${studentId}`;

  if (db && isFirebaseConfigured) {
    try {
      const colRef = collection(db, 'students', studentId, 'backlog');
      const snap = await getDocs(colRef);
      const items: BacklogItem[] = [];
      snap.forEach((d) => {
        items.push(d.data() as BacklogItem);
      });
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      localStorage.setItem(localKey, JSON.stringify(items));
      return items;
    } catch (err) {
      console.warn('Firestore getBacklogItems error:', err);
    }
  }

  const stored = localStorage.getItem(localKey);
  if (stored) {
    try {
      return JSON.parse(stored) as BacklogItem[];
    } catch {}
  }

  return [];
}

export async function addBacklogItem(
  studentId: StudentId,
  itemData: Omit<BacklogItem, 'id' | 'createdAt' | 'remainingHours' | 'isCompleted'>
): Promise<BacklogItem> {
  const id = `backlog_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const total = Number(itemData.totalLectureHours) || 0;
  const completed = Number(itemData.completedHours) || 0;
  const remaining = Math.max(0, total - completed);

  const newItem: BacklogItem = {
    id,
    subject: itemData.subject,
    chapter: itemData.chapter,
    totalLectureHours: total,
    completedHours: completed,
    remainingHours: remaining,
    priority: itemData.priority,
    isCompleted: completed >= total && total > 0,
    createdAt: new Date().toISOString(),
  };

  const current = await getBacklogItems(studentId);
  const updated = [newItem, ...current];

  const localKey = `${LOCAL_BACKLOG_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'backlog', id);
      await setDoc(docRef, newItem);
    } catch (err) {
      console.warn('Firestore addBacklogItem error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:backlog_updated', { detail: { studentId } }));
  return newItem;
}

export async function updateBacklogItem(studentId: StudentId, item: BacklogItem): Promise<void> {
  const current = await getBacklogItems(studentId);
  const total = Number(item.totalLectureHours) || 0;
  const completed = Math.min(total, Math.max(0, Number(item.completedHours) || 0));
  const remaining = Math.max(0, total - completed);

  const updatedItem: BacklogItem = {
    ...item,
    totalLectureHours: total,
    completedHours: completed,
    remainingHours: remaining,
    isCompleted: completed >= total && total > 0,
  };

  const updated = current.map((i) => (i.id === item.id ? updatedItem : i));
  const localKey = `${LOCAL_BACKLOG_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'backlog', item.id);
      await setDoc(docRef, updatedItem);
    } catch (err) {
      console.warn('Firestore updateBacklogItem error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:backlog_updated', { detail: { studentId } }));
}

export async function incrementBacklogHours(studentId: StudentId, id: string, increment: number = 1): Promise<void> {
  const current = await getBacklogItems(studentId);
  const item = current.find((i) => i.id === id);
  if (!item) return;

  const newCompleted = item.completedHours + increment;
  await updateBacklogItem(studentId, {
    ...item,
    completedHours: newCompleted,
  });
}

export async function toggleCompleteBacklog(studentId: StudentId, id: string): Promise<void> {
  const current = await getBacklogItems(studentId);
  const item = current.find((i) => i.id === id);
  if (!item) return;

  if (item.isCompleted) {
    // Unmark: reset completed to 0 or total - 1
    await updateBacklogItem(studentId, {
      ...item,
      completedHours: 0,
      isCompleted: false,
    });
  } else {
    // Mark complete
    await updateBacklogItem(studentId, {
      ...item,
      completedHours: item.totalLectureHours,
      isCompleted: true,
    });
  }
}

export async function deleteBacklogItem(studentId: StudentId, id: string): Promise<void> {
  const current = await getBacklogItems(studentId);
  const updated = current.filter((i) => i.id !== id);

  const localKey = `${LOCAL_BACKLOG_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'backlog', id);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn('Firestore deleteBacklogItem error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:backlog_updated', { detail: { studentId } }));
}
