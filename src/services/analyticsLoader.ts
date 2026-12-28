import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { idbGet, idbGetSyncQueue, idbPut } from '../db/indexedDb';
import type { DailyProgressRecord, StudySession } from '../types/jee';

export interface FirestoreAnalyticsFetchResult {
  studySessions: StudySession[];
  dailyProgress: DailyProgressRecord[];
  source: 'firestore' | 'local';
  fetchedAt: string;
}

const MAX_ANALYTICS_DOCS = 500;

/**
 * Performs bounded one-time Firestore reads on the authenticated user's
 * `/users/{uid}/studySessions` and `/users/{uid}/dailyProgress` collections.
 * Uses `handleFirestoreError` on permission/read failures and caches fresh results into IndexedDB.
 */
export async function fetchAnalyticsFromFirestore(): Promise<FirestoreAnalyticsFetchResult | null> {
  const uid = auth?.currentUser?.uid;
  if (!db || !uid || !navigator.onLine) {
    return null;
  }

  const sessionsPath = `users/${uid}/studySessions`;
  const progressPath = `users/${uid}/dailyProgress`;

  let studySessions: StudySession[] = [];
  let dailyProgress: DailyProgressRecord[] = [];

  try {
    const sessionsQuery = query(
      collection(db, sessionsPath),
      orderBy('date', 'desc'),
      limit(MAX_ANALYTICS_DOCS)
    );
    const sessionsSnap = await getDocs(sessionsQuery);
    studySessions = sessionsSnap.docs.map((d) => ({
      ...(d.data() as StudySession),
      id: d.id,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, sessionsPath);
  }

  try {
    const progressQuery = query(
      collection(db, progressPath),
      orderBy('date', 'desc'),
      limit(MAX_ANALYTICS_DOCS)
    );
    const progressSnap = await getDocs(progressQuery);
    dailyProgress = progressSnap.docs.map((d) => ({
      ...(d.data() as DailyProgressRecord),
      id: d.id,
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, progressPath);
  }

  // Safely warm IndexedDB cache without overwriting pending local edits
  const queue = await idbGetSyncQueue();
  const pendingKeys = new Set(queue.map((q) => q.key));

  for (const s of studySessions) {
    if (pendingKeys.has(`studySessions::${s.id}`)) continue;
    const local = await idbGet<StudySession>('studySessions', s.id);
    if (!local || (s.updatedAt || '') > (local.updatedAt || '')) {
      await idbPut('studySessions', s);
    }
  }
  for (const dp of dailyProgress) {
    if (pendingKeys.has(`dailyProgress::${dp.id}`)) continue;
    const local = await idbGet<DailyProgressRecord>('dailyProgress', dp.id);
    if (!local || (dp.updatedAt || '') > (local.updatedAt || '')) {
      await idbPut('dailyProgress', dp);
    }
  }

  return {
    studySessions,
    dailyProgress,
    source: 'firestore',
    fetchedAt: new Date().toISOString(),
  };
}
