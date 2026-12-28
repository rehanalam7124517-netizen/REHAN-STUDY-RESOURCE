import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  Bookmark,
  Chapter,
  CollectionName,
  DailyProgressRecord,
  DailyTask,
  JeeNote,
  Lecture,
  MistakeLog,
  PdfDocument,
  PracticeSet,
  RevisionTask,
  ScheduleHistory,
  StudySession,
  Subject,
  SundayRelease,
  SyncQueueItem,
  UserSettings,
} from '../types/jee';

export interface PdfBlobRecord {
  id: string;
  blob: Blob;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storedAt: string;
}

export interface VideoBlobRecord {
  id: string;
  blob: Blob;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storedAt: string;
}

interface StudySyncJeeDB extends DBSchema {
  subjects: { key: string; value: Subject };
  chapters: { key: string; value: Chapter };
  lectures: { key: string; value: Lecture };
  practiceSets: { key: string; value: PracticeSet };
  pdfs: { key: string; value: PdfDocument };
  bookmarks: { key: string; value: Bookmark };
  notes: { key: string; value: JeeNote };
  dailyTasks: { key: string; value: DailyTask };
  dailyProgress: { key: string; value: DailyProgressRecord };
  studySessions: { key: string; value: StudySession };
  revisionTasks: { key: string; value: RevisionTask };
  sundayReleases: { key: string; value: SundayRelease };
  scheduleHistory: { key: string; value: ScheduleHistory };
  userSettings: { key: string; value: UserSettings };
  mistakeLogs: { key: string; value: MistakeLog };
  pdfBlobs: { key: string; value: PdfBlobRecord };
  videoBlobs: { key: string; value: VideoBlobRecord };
  syncQueue: { key: string; value: SyncQueueItem };
  meta: { key: string; value: { key: string; value: string } };
}

export const ALL_ENTITY_COLLECTIONS: CollectionName[] = [
  'subjects',
  'chapters',
  'lectures',
  'practiceSets',
  'pdfs',
  'bookmarks',
  'notes',
  'dailyTasks',
  'dailyProgress',
  'studySessions',
  'revisionTasks',
  'sundayReleases',
  'scheduleHistory',
  'userSettings',
  'mistakeLogs',
];

const DB_NAME = 'studysync_jee_2028_v1';
const DB_VERSION = 4;

let dbPromise: Promise<IDBPDatabase<StudySyncJeeDB>> | null = null;

export function getJeeDb(): Promise<IDBPDatabase<StudySyncJeeDB>> {
  if (!dbPromise) {
    dbPromise = openDB<StudySyncJeeDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        for (const storeName of ALL_ENTITY_COLLECTIONS) {
          if (!db.objectStoreNames.contains(storeName)) {
            db.createObjectStore(storeName, { keyPath: 'id' });
          }
        }
        if (!db.objectStoreNames.contains('pdfBlobs')) {
          db.createObjectStore('pdfBlobs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('videoBlobs')) {
          db.createObjectStore('videoBlobs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'key' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    }).catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

export async function idbGetAll<T>(store: CollectionName): Promise<T[]> {
  const db = await getJeeDb();
  return (await db.getAll(store)) as unknown as T[];
}

export async function idbGet<T>(store: CollectionName, id: string): Promise<T | undefined> {
  const db = await getJeeDb();
  return (await db.get(store, id)) as unknown as T | undefined;
}

export async function idbPut<T extends { id: string }>(store: CollectionName, value: T): Promise<void> {
  const db = await getJeeDb();
  await db.put(store, value as never);
}

export async function idbPutMany<T extends { id: string }>(store: CollectionName, values: T[]): Promise<void> {
  if (values.length === 0) return;
  const db = await getJeeDb();
  const tx = db.transaction(store, 'readwrite');
  for (const val of values) {
    await tx.store.put(val as never);
  }
  await tx.done;
}

export async function idbDelete(store: CollectionName, id: string): Promise<void> {
  const db = await getJeeDb();
  await db.delete(store, id);
}

export async function idbClearStore(store: CollectionName): Promise<void> {
  const db = await getJeeDb();
  await db.clear(store);
}

// PDF binary blob helpers
export async function idbSavePdfBlob(record: PdfBlobRecord): Promise<void> {
  const db = await getJeeDb();
  await db.put('pdfBlobs', record);
}

export async function idbGetPdfBlob(id: string): Promise<PdfBlobRecord | undefined> {
  const db = await getJeeDb();
  return db.get('pdfBlobs', id);
}

export async function idbDeletePdfBlob(id: string): Promise<void> {
  const db = await getJeeDb();
  await db.delete('pdfBlobs', id);
}

export async function idbClearPdfBlobs(): Promise<void> {
  const db = await getJeeDb();
  await db.clear('pdfBlobs');
}

// Offline video binary blob helpers (user-uploaded or CORS-enabled direct video downloads)
export async function idbSaveVideoBlob(record: VideoBlobRecord): Promise<void> {
  const db = await getJeeDb();
  await db.put('videoBlobs', record);
}

export async function idbGetVideoBlob(id: string): Promise<VideoBlobRecord | undefined> {
  const db = await getJeeDb();
  return db.get('videoBlobs', id);
}

export async function idbDeleteVideoBlob(id: string): Promise<void> {
  const db = await getJeeDb();
  await db.delete('videoBlobs', id);
}

export async function idbClearVideoBlobs(): Promise<void> {
  const db = await getJeeDb();
  await db.clear('videoBlobs');
}

// Sync queue helpers
export async function idbEnqueueSync(item: SyncQueueItem): Promise<void> {
  const db = await getJeeDb();
  await db.put('syncQueue', item);
}

export async function idbGetSyncQueue(): Promise<SyncQueueItem[]> {
  const db = await getJeeDb();
  return db.getAll('syncQueue');
}

export async function idbRemoveSyncKey(key: string): Promise<void> {
  const db = await getJeeDb();
  await db.delete('syncQueue', key);
}

export async function idbClearSyncQueue(): Promise<void> {
  const db = await getJeeDb();
  await db.clear('syncQueue');
}

// Metadata helpers
export async function idbGetMeta(key: string): Promise<string | null> {
  const db = await getJeeDb();
  const row = await db.get('meta', key);
  return row ? row.value : null;
}

export async function idbSetMeta(key: string, value: string): Promise<void> {
  const db = await getJeeDb();
  await db.put('meta', { key, value });
}
