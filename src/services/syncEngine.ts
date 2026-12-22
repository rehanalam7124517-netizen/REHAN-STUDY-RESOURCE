import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  ALL_ENTITY_COLLECTIONS,
  idbDelete,
  idbEnqueueSync,
  idbGet,
  idbGetMeta,
  idbGetSyncQueue,
  idbPut,
  idbRemoveSyncKey,
  idbSetMeta,
} from '../db/indexedDb';
import type { CollectionName, JeeUser, SyncQueueItem, SyncState } from '../types/jee';

export const MAX_PDF_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB

type SyncListener = (state: SyncState) => void;
const listeners = new Set<SyncListener>();

let syncState: SyncState = {
  status: 'local-only',
  pendingCount: 0,
  lastSyncedAt: null,
  errorMessage: null,
};

let flushInFlight: Promise<void> | null = null;
let initialized = false;

function emitSyncState(patch: Partial<SyncState>) {
  syncState = { ...syncState, ...patch };
  for (const fn of listeners) fn(syncState);
}

export function getSyncState(): SyncState {
  return syncState;
}

export function subscribeSyncState(fn: SyncListener): () => void {
  listeners.add(fn);
  fn(syncState);
  return () => listeners.delete(fn);
}

/**
 * Strips `undefined` values recursively so Firestore writes never fail on optional TS fields.
 */
export function stripUndefined<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (input && typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return input;
}

function getActiveUid(): string | null {
  return auth?.currentUser?.uid ?? null;
}

export async function refreshPendingCount(): Promise<number> {
  const queue = await idbGetSyncQueue();
  const uid = getActiveUid();
  if (!uid) {
    emitSyncState({ pendingCount: queue.length, status: 'local-only' });
  } else if (!navigator.onLine) {
    emitSyncState({ pendingCount: queue.length, status: 'offline' });
  } else if (queue.length > 0 && syncState.status !== 'syncing') {
    emitSyncState({ pendingCount: queue.length, status: 'pending' });
  } else if (queue.length === 0 && syncState.status !== 'syncing') {
    emitSyncState({ pendingCount: 0, status: 'synced' });
  }
  return queue.length;
}

export async function queueSyncSet(
  col: CollectionName | 'users',
  docId: string,
  data: Record<string, unknown>
): Promise<void> {
  const key = `${col}::${docId}`;
  const item: SyncQueueItem = {
    key,
    collection: col,
    docId,
    op: 'set',
    data: stripUndefined(data),
    updatedAt: String(data.updatedAt || new Date().toISOString()),
    attempts: 0,
  };
  await idbEnqueueSync(item);
  await refreshPendingCount();
  if (navigator.onLine && getActiveUid()) {
    void flushSyncQueue();
  }
}

export async function queueSyncDelete(col: CollectionName, docId: string): Promise<void> {
  const key = `${col}::${docId}`;
  const item: SyncQueueItem = {
    key,
    collection: col,
    docId,
    op: 'delete',
    updatedAt: new Date().toISOString(),
    attempts: 0,
  };
  await idbEnqueueSync(item);
  await refreshPendingCount();
  if (navigator.onLine && getActiveUid()) {
    void flushSyncQueue();
  }
}

export async function upsertUserProfile(profile: JeeUser): Promise<void> {
  const cachedCreatedAt = await idbGetMeta(`user_created_at_${profile.uid}`);
  const createdAt = cachedCreatedAt || profile.createdAt;
  if (!cachedCreatedAt) {
    await idbSetMeta(`user_created_at_${profile.uid}`, createdAt);
  }
  // User profile doc schema in firestore.rules uses hasOnly without ownerId
  const payload = stripUndefined({
    id: profile.uid,
    uid: profile.uid,
    displayName: (profile.displayName || 'JEE Aspirant').slice(0, 100),
    email: profile.email ? profile.email.slice(0, 200) : undefined,
    photoURL: profile.photoURL ? profile.photoURL.slice(0, 500) : undefined,
    targetExamYear: profile.targetExamYear,
    examName: (profile.examName || 'JEE 2028').slice(0, 60),
    createdAt,
    updatedAt: profile.updatedAt,
  });
  await queueSyncSet('users', profile.uid, payload);
}

/**
 * Deduplicated queue flush — safe against overlapping triggers and offline reconnection bursts.
 */
export async function flushSyncQueue(): Promise<void> {
  if (flushInFlight) return flushInFlight;
  const uid = getActiveUid();
  if (!db || !uid) {
    emitSyncState({ status: 'local-only', errorMessage: null });
    return;
  }
  if (!navigator.onLine) {
    const queue = await idbGetSyncQueue();
    emitSyncState({ status: 'offline', pendingCount: queue.length });
    return;
  }

  flushInFlight = (async () => {
    try {
      const queue = await idbGetSyncQueue();
      if (queue.length === 0) {
        const last = await idbGetMeta('lastSyncedAt');
        emitSyncState({ status: 'synced', pendingCount: 0, lastSyncedAt: last, errorMessage: null });
        return;
      }

      emitSyncState({ status: 'syncing', pendingCount: queue.length, errorMessage: null });

      for (const item of queue) {
        // Re-check auth in case user signed out mid-flush
        if (auth?.currentUser?.uid !== uid) break;
        const path =
          item.collection === 'users'
            ? `users/${uid}`
            : `users/${uid}/${item.collection}/${item.docId}`;
        const docRef =
          item.collection === 'users'
            ? doc(db, 'users', uid)
            : doc(db, 'users', uid, item.collection, item.docId);

        try {
          if (item.op === 'set' && item.data) {
            if (item.collection === 'users') {
              const existingSnap = await getDoc(docRef);
              const existingData = existingSnap.exists() ? existingSnap.data() : null;
              const nowIso = new Date().toISOString();
              const safeCreatedAt =
                typeof existingData?.createdAt === 'string' && existingData.createdAt.length > 0
                  ? existingData.createdAt
                  : typeof item.data.createdAt === 'string' && item.data.createdAt.length > 0
                    ? item.data.createdAt
                    : nowIso;
              await idbSetMeta(`user_created_at_${uid}`, safeCreatedAt);

              const cleanUserPayload = stripUndefined({
                id: uid,
                uid,
                displayName: String(item.data.displayName || auth?.currentUser?.displayName || 'JEE Aspirant').slice(0, 100),
                email:
                  typeof item.data.email === 'string' && item.data.email.length > 0
                    ? item.data.email.slice(0, 200)
                    : undefined,
                photoURL:
                  typeof item.data.photoURL === 'string' && item.data.photoURL.length > 0
                    ? item.data.photoURL.slice(0, 500)
                    : undefined,
                targetExamYear:
                  typeof item.data.targetExamYear === 'number' &&
                  item.data.targetExamYear >= 2024 &&
                  item.data.targetExamYear <= 2040
                    ? item.data.targetExamYear
                    : 2028,
                examName: String(item.data.examName || 'JEE 2028').slice(0, 60),
                createdAt: safeCreatedAt,
                updatedAt: String(item.data.updatedAt || nowIso).slice(0, 40),
              });
              await setDoc(docRef, cleanUserPayload);
            } else {
              const payload = stripUndefined({ ...item.data, id: item.docId, ownerId: uid });
              try {
                await setDoc(docRef, payload, { merge: true });
              } catch (writeErr) {
                const writeMsg = writeErr instanceof Error ? writeErr.message : String(writeErr);
                if (!writeMsg.toLowerCase().includes('permission') && !writeMsg.toLowerCase().includes('insufficient')) {
                  throw writeErr;
                }
                // Reconcile immutable fields (createdAt, originalScheduledDate, ownerId) if remote doc already exists
                const remoteSnap = await getDoc(docRef);
                if (!remoteSnap.exists()) throw writeErr;
                const remoteData = remoteSnap.data();
                const reconciled: Record<string, unknown> = {
                  ...payload,
                  id: item.docId,
                  ownerId: typeof remoteData.ownerId === 'string' ? remoteData.ownerId : uid,
                  createdAt: typeof remoteData.createdAt === 'string' ? remoteData.createdAt : item.data.createdAt,
                };
                if (item.collection === 'lectures' && typeof remoteData.originalScheduledDate === 'string') {
                  reconciled.originalScheduledDate = remoteData.originalScheduledDate;
                }
                await setDoc(docRef, stripUndefined(reconciled), { merge: true });
              }
            }
          } else if (item.op === 'delete') {
            await deleteDoc(docRef);
          }
          await idbRemoveSyncKey(item.key);
        } catch (err) {
          // Record failure without discarding unsynced local changes
          await idbEnqueueSync({ ...item, attempts: item.attempts + 1 });
          const message = err instanceof Error ? err.message : String(err);
          console.warn(`Sync failed for ${path}:`, message);
          if (message.toLowerCase().includes('permission') || message.toLowerCase().includes('insufficient')) {
            try {
              handleFirestoreError(err, item.op === 'delete' ? OperationType.DELETE : OperationType.WRITE, path);
            } catch {
              // Logged cleanly; expose concise state to UI
            }
            emitSyncState({
              status: 'error',
              errorMessage: 'Firestore permission denied. Verify you are signed in with a verified Google account.',
            });
            return;
          }
          emitSyncState({
            status: 'error',
            errorMessage: 'Some changes could not sync right now. They are saved safely offline.',
          });
          return;
        }
      }

      const now = new Date().toISOString();
      await idbSetMeta('lastSyncedAt', now);
      const remaining = await idbGetSyncQueue();
      emitSyncState({
        status: remaining.length === 0 ? 'synced' : 'pending',
        pendingCount: remaining.length,
        lastSyncedAt: now,
        errorMessage: null,
      });
    } finally {
      flushInFlight = null;
    }
  })();

  return flushInFlight;
}

/**
 * Pulls user's Firestore collections into IndexedDB without clobbering
 * any document that currently has an unsynced local change in `syncQueue`.
 */
export async function pullFromCloud(onDataUpdated: () => void): Promise<void> {
  const uid = getActiveUid();
  if (!db || !uid || !navigator.onLine) return;

  try {
    const queue = await idbGetSyncQueue();
    const pendingKeys = new Set(queue.map((q) => q.key));
    let changed = false;

    for (const col of ALL_ENTITY_COLLECTIONS) {
      const colRef = collection(db, 'users', uid, col);
      const snap = await getDocs(query(colRef, limit(500)));
      for (const d of snap.docs) {
        const key = `${col}::${d.id}`;
        if (pendingKeys.has(key)) continue; // Never overwrite unsynced local edit
        const remote = d.data() as Record<string, unknown> & { id: string; updatedAt?: string };
        const local = await idbGet<{ id: string; updatedAt?: string }>(col, d.id);
        if (!local || (remote.updatedAt || '') > (local.updatedAt || '')) {
          await idbPut(col, { ...remote, id: d.id });
          changed = true;
        }
      }
    }

    const now = new Date().toISOString();
    await idbSetMeta('lastSyncedAt', now);
    const remaining = await idbGetSyncQueue();
    emitSyncState({
      status: remaining.length === 0 ? 'synced' : 'pending',
      pendingCount: remaining.length,
      lastSyncedAt: now,
      errorMessage: null,
    });
    if (changed) onDataUpdated();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn('Cloud pull failed:', msg);
    if (msg.toLowerCase().includes('permission')) {
      emitSyncState({
        status: 'error',
        errorMessage: 'Cloud sync paused: check Google sign-in verification and Firestore rules.',
      });
    } else {
      emitSyncState({
        status: navigator.onLine ? 'error' : 'offline',
        errorMessage: 'Could not reach cloud. Working from local offline cache.',
      });
    }
  }
}

export async function clearLocalDeletedIfRemoteGone(col: CollectionName, id: string): Promise<void> {
  await idbDelete(col, id);
  await queueSyncDelete(col, id);
}

/**
 * Upload a PDF to Firebase Storage with strict type/size validation.
 * Falls back honestly to caller's IndexedDB local storage if unauthenticated, offline, or Storage rejects.
 */
export async function uploadPdfToStorage(
  file: File,
  pdfId: string
): Promise<{ url: string; storagePath: string } | null> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only PDF files (.pdf) are supported.');
  }
  if (file.size > MAX_PDF_UPLOAD_BYTES) {
    throw new Error('PDF exceeds the 25 MB upload limit. Please compress the file or use an external link.');
  }
  const uid = getActiveUid();
  if (!storage || !uid || !navigator.onLine) return null;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
  const storagePath = `users/${uid}/pdfs/${pdfId}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, { contentType: 'application/pdf' });
  const url = await getDownloadURL(storageRef);
  return { url, storagePath };
}

export function initSyncListeners(onOnlineFlush?: () => void): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;
  window.addEventListener('online', () => {
    void refreshPendingCount();
    if (getActiveUid()) {
      void flushSyncQueue().then(() => onOnlineFlush?.());
    }
  });
  window.addEventListener('offline', () => {
    void refreshPendingCount();
  });
  void idbGetMeta('lastSyncedAt').then((last) => {
    if (last) emitSyncState({ lastSyncedAt: last });
  });
  void refreshPendingCount();
}
