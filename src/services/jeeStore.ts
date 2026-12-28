import { auth } from '../firebase';
import {
  addDays,
  buildDefaultSettings,
  buildDefaultSubjects,
  buildInitialBacklogBundle,
  getTodayStr,
  makeId,
} from '../data/jeeDefaults';
import {
  ALL_ENTITY_COLLECTIONS,
  idbClearPdfBlobs,
  idbClearStore,
  idbClearSyncQueue,
  idbClearVideoBlobs,
  idbDelete,
  idbDeletePdfBlob,
  idbDeleteVideoBlob,
  idbGetAll,
  idbPut,
  idbPutMany,
  idbSavePdfBlob,
} from '../db/indexedDb';
import {
  computePreparationMode,
  enqueueNewLecture,
  findDuplicateLecture,
  rescheduleLecture,
  shiftSubjectScheduleForward,
  type EnqueueLectureInput,
} from './backlogEngine';
import {
  MAX_PDF_UPLOAD_BYTES,
  queueSyncDelete,
  queueSyncSet,
  uploadPdfToStorage,
} from './syncEngine';
import { buildDailyProgressRecord } from './analyticsEngine';
import type {
  Bookmark,
  Chapter,
  ChapterHeatStatus,
  CollectionName,
  DailyProgressRecord,
  DailyTask,
  JeeNote,
  Lecture,
  MistakeEntryType,
  MistakeLog,
  PdfCategory,
  PdfDocument,
  PdfReaderPreferences,
  PracticeSet,
  PriorityLevel,
  RevisionTask,
  ScheduleHistory,
  StudySession,
  Subject,
  SundayRelease,
  UserSettings,
  WorkspaceSnapshot,
} from '../types/jee';

export const JEE_UPDATED_EVENT = 'studysync:jee_updated';

function emitUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(JEE_UPDATED_EVENT));
  }
}

export function getOwnerId(): string {
  return auth?.currentUser?.uid || 'local_user';
}

async function saveEntity<T extends { id: string }>(col: CollectionName, entity: T): Promise<T> {
  await idbPut(col, entity);
  await queueSyncSet(col, entity.id, entity as unknown as Record<string, unknown>);
  emitUpdated();
  return entity;
}

async function saveEntitiesBatch<T extends { id: string }>(col: CollectionName, entities: T[]): Promise<void> {
  if (entities.length === 0) return;
  await idbPutMany(col, entities);
  for (const e of entities) {
    await queueSyncSet(col, e.id, e as unknown as Record<string, unknown>);
  }
  emitUpdated();
}

async function deleteEntity(col: CollectionName, id: string): Promise<void> {
  await idbDelete(col, id);
  await queueSyncDelete(col, id);
  emitUpdated();
}

export async function loadWorkspaceSnapshot(): Promise<WorkspaceSnapshot> {
  const [
    subjects,
    chapters,
    lectures,
    practiceSets,
    pdfs,
    bookmarks,
    notes,
    dailyTasks,
    dailyProgress,
    studySessions,
    revisionTasks,
    sundayReleases,
    scheduleHistory,
    settingsList,
    mistakeLogs,
  ] = await Promise.all([
    idbGetAll<Subject>('subjects'),
    idbGetAll<Chapter>('chapters'),
    idbGetAll<Lecture>('lectures'),
    idbGetAll<PracticeSet>('practiceSets'),
    idbGetAll<PdfDocument>('pdfs'),
    idbGetAll<Bookmark>('bookmarks'),
    idbGetAll<JeeNote>('notes'),
    idbGetAll<DailyTask>('dailyTasks'),
    idbGetAll<DailyProgressRecord>('dailyProgress'),
    idbGetAll<StudySession>('studySessions'),
    idbGetAll<RevisionTask>('revisionTasks'),
    idbGetAll<SundayRelease>('sundayReleases'),
    idbGetAll<ScheduleHistory>('scheduleHistory'),
    idbGetAll<UserSettings>('userSettings'),
    idbGetAll<MistakeLog>('mistakeLogs'),
  ]);

  let finalSubjects = subjects;
  let finalChapters = chapters;
  let finalLectures = lectures;
  let finalPracticeSets = practiceSets;
  let finalPdfs = pdfs;
  let finalBookmarks = bookmarks;
  let finalNotes = notes;
  let finalDailyTasks = dailyTasks;
  let finalStudySessions = studySessions;
  let finalRevisionTasks = revisionTasks;
  let finalScheduleHistory = scheduleHistory;
  let finalSettings = settingsList.find((s) => s.id === 'default') || settingsList[0] || null;

  // Bootstrap structural defaults (5 JEE subjects: Physics, Physical/Inorganic/Organic Chem, Maths)
  if (finalSubjects.length === 0) {
    const ownerId = getOwnerId();
    finalSubjects = buildDefaultSubjects(ownerId);
    await idbPutMany('subjects', finalSubjects);
  } else {
    // Non-destructively ensure Physical, Inorganic & Organic Chemistry are 3 separate subjects
    const ownerId = getOwnerId();
    const now = new Date().toISOString();
    const defaults = buildDefaultSubjects(ownerId);
    const defaultById = new Map(defaults.map((d) => [d.id, d]));
    const chemBranchIds = ['sub_physical_chem', 'sub_inorganic_chem', 'sub_organic_chem'] as const;
    const missingChemBranches = chemBranchIds.filter((id) => !finalSubjects.some((s) => s.id === id));
    const unifiedChem = finalSubjects.find((s) => s.id === 'sub_chemistry');

    if (missingChemBranches.length > 0 || unifiedChem) {
      const nextSubjects: Subject[] = finalSubjects
        .filter((s) => s.id !== 'sub_chemistry')
        .map((s) => {
          const def = defaultById.get(s.id);
          if (s.id === 'sub_maths' && s.order !== 5) {
            return { ...s, order: 5, updatedAt: now };
          }
          if (def && (s.id === 'sub_physical_chem' || s.id === 'sub_inorganic_chem' || s.id === 'sub_organic_chem')) {
            return { ...s, order: def.order, updatedAt: now };
          }
          return s;
        });

      for (const id of missingChemBranches) {
        const created = defaultById.get(id)!;
        nextSubjects.push(created);
        await idbPut('subjects', created);
        await queueSyncSet('subjects', created.id, created as unknown as Record<string, unknown>);
      }

      if (unifiedChem) {
        await idbDelete('subjects', 'sub_chemistry');
        await queueSyncDelete('subjects', 'sub_chemistry');
      }

      const changedOrderSubs = nextSubjects.filter(
        (s) => s.updatedAt === now && !missingChemBranches.includes(s.id as (typeof chemBranchIds)[number])
      );
      if (changedOrderSubs.length > 0) {
        await idbPutMany('subjects', changedOrderSubs);
        for (const s of changedOrderSubs) {
          await queueSyncSet('subjects', s.id, s as unknown as Record<string, unknown>);
        }
      }
      finalSubjects = nextSubjects.sort((a, b) => a.order - b.order);

      const inferChemBranch = (text = ''): string => {
        const t = text.toLowerCase();
        if (/(iupac|isomer|organic|goc|hydrocarbon|alkane|alkene|alkyne|alcohol|phenol|ether|aldehyde|ketone|acid|amine|haloalkane|biomolecule|polymer|sn1|sn2|benzene|aromatic)/.test(t)) {
          return 'sub_organic_chem';
        }
        if (/(periodic|bonding|vsepr|mot|coordination|p[\s-]*block|d[\s-]*block|f[\s-]*block|s[\s-]*block|metallurgy|inorganic|salt)/.test(t)) {
          return 'sub_inorganic_chem';
        }
        return 'sub_physical_chem';
      };

      const remapChemRefs = async <T extends { id: string; subjectId?: string; title?: string; updatedAt: string }>(
        col: CollectionName,
        rows: T[]
      ): Promise<T[]> => {
        const changed: T[] = [];
        const next = rows.map((row) => {
          if (row.subjectId === 'sub_chemistry') {
            const updated = { ...row, subjectId: inferChemBranch(row.title || ''), updatedAt: now };
            changed.push(updated);
            return updated;
          }
          return row;
        });
        if (changed.length > 0) {
          await idbPutMany(col, changed);
          for (const item of changed) {
            await queueSyncSet(col, item.id, item as unknown as Record<string, unknown>);
          }
        }
        return next;
      };

      finalChapters = await remapChemRefs('chapters', finalChapters);
      finalLectures = await remapChemRefs('lectures', finalLectures);
      finalPracticeSets = await remapChemRefs('practiceSets', finalPracticeSets);
      finalPdfs = await remapChemRefs('pdfs', finalPdfs);
      finalBookmarks = await remapChemRefs('bookmarks', finalBookmarks);
      finalNotes = await remapChemRefs('notes', finalNotes);
      finalDailyTasks = await remapChemRefs('dailyTasks', finalDailyTasks);
      finalStudySessions = await remapChemRefs('studySessions', finalStudySessions);
      finalRevisionTasks = await remapChemRefs('revisionTasks', finalRevisionTasks);
      finalScheduleHistory = await remapChemRefs('scheduleHistory', finalScheduleHistory);
    }
  }
  if (!finalSettings) {
    const savedTheme =
      (typeof window !== 'undefined' && (localStorage.getItem('studysync_theme') as 'dark' | 'light')) || 'light';
    finalSettings = buildDefaultSettings(getOwnerId(), savedTheme === 'dark' ? 'dark' : 'light');
    await idbPut('userSettings', finalSettings);
  }

  // One-time user-requested wipe of existing lectures & practice sets (safe: never deletes future uploads)
  const ONE_TIME_CLEAR_KEY = 'studysync_cleared_lectures_ps_v1';
  if (typeof window !== 'undefined' && localStorage.getItem(ONE_TIME_CLEAR_KEY) !== '1') {
    localStorage.setItem(ONE_TIME_CLEAR_KEY, '1');
    if (finalLectures.length > 0 || finalPracticeSets.length > 0) {
      for (const lec of finalLectures) {
        await idbDeleteVideoBlob(lec.id);
        await idbDelete('lectures', lec.id);
        await queueSyncDelete('lectures', lec.id);
      }
      for (const ps of finalPracticeSets) {
        await idbDelete('practiceSets', ps.id);
        await queueSyncDelete('practiceSets', ps.id);
      }
      finalLectures = [];
      finalPracticeSets = [];
      if (finalSettings) {
        const updatedSettings: UserSettings = {
          ...finalSettings,
          initialBacklogLectures: 0,
          initialBacklogPracticeSets: 0,
          lastMode: 'NORMAL',
          updatedAt: new Date().toISOString(),
        };
        finalSettings = updatedSettings;
        await idbPut('userSettings', updatedSettings);
        await queueSyncSet('userSettings', updatedSettings.id, updatedSettings as unknown as Record<string, unknown>);
      }
    }
  }

  return {
    subjects: [...finalSubjects].sort((a, b) => a.order - b.order),
    chapters: [...finalChapters].sort((a, b) => a.order - b.order),
    lectures: [...finalLectures].sort((a, b) => a.queueOrder - b.queueOrder),
    practiceSets: finalPracticeSets,
    pdfs: finalPdfs,
    bookmarks: finalBookmarks,
    notes: finalNotes,
    dailyTasks: finalDailyTasks,
    dailyProgress: [...dailyProgress].sort((a, b) => b.date.localeCompare(a.date)),
    studySessions: finalStudySessions,
    revisionTasks: finalRevisionTasks,
    sundayReleases: [...sundayReleases].sort((a, b) => b.releaseDate.localeCompare(a.releaseDate)),
    scheduleHistory: [...finalScheduleHistory].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    userSettings: finalSettings,
    mistakeLogs: [...mistakeLogs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
  };
}

/**
 * Re-stamps local_user docs to authenticated Firebase UID so offline work seamlessly adopts cloud ownership.
 */
export async function adoptLocalDataForUid(uid: string): Promise<void> {
  let touched = false;
  for (const col of ALL_ENTITY_COLLECTIONS) {
    const items = await idbGetAll<{ id: string; ownerId: string; updatedAt?: string }>(col);
    const toAdopt = items.filter((item) => !item.ownerId || item.ownerId === 'local_user');
    if (toAdopt.length > 0) {
      const updated = toAdopt.map((item) => ({
        ...item,
        ownerId: uid,
        updatedAt: item.updatedAt || new Date().toISOString(),
      }));
      await saveEntitiesBatch(col, updated);
      touched = true;
    }
  }
  if (touched) emitUpdated();
}

export async function updateUserSettings(patch: Partial<UserSettings>): Promise<UserSettings> {
  const snap = await loadWorkspaceSnapshot();
  const base = snap.userSettings || buildDefaultSettings(getOwnerId());
  const next: UserSettings = {
    ...base,
    ...patch,
    id: 'default',
    ownerId: getOwnerId(),
    updatedAt: new Date().toISOString(),
  };
  return saveEntity('userSettings', next);
}

/**
 * Automatically tracks transitions between BACKLOG MODE and NORMAL PREPARATION MODE
 * and records Backlog Zero achievements without duplicating consecutive identical states.
 */
export async function syncPreparationModeTransition(): Promise<void> {
  const snap = await loadWorkspaceSnapshot();
  const summary = computePreparationMode(snap.subjects, snap.lectures, snap.practiceSets);
  const settings = snap.userSettings;
  if (!settings) return;
  if (settings.lastMode === summary.mode) return;

  const now = new Date().toISOString();
  const history = [...(settings.backlogZeroHistory || [])];
  if (summary.mode === 'NORMAL' && summary.totalLectures + summary.totalPracticeSets > 0) {
    history.unshift({
      achievedAt: now,
      modeTransition: 'BACKLOG → NORMAL (Backlog Zero)',
    });
    await saveEntity<ScheduleHistory>('scheduleHistory', {
      id: makeId('hist'),
      ownerId: getOwnerId(),
      eventType: 'BACKLOG_ZERO_ACHIEVED',
      summary: `All ${summary.totalSubjectsCount} subjects cleared! Switched to Normal Preparation Mode.`,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    await saveEntity<ScheduleHistory>('scheduleHistory', {
      id: makeId('hist'),
      ownerId: getOwnerId(),
      eventType: 'MODE_SWITCH',
      summary: `Pending items detected (${summary.pendingLectures} lectures, ${summary.pendingPracticeSets} practice sets). Switched to Backlog Mode.`,
      createdAt: now,
      updatedAt: now,
    });
  }

  await updateUserSettings({
    lastMode: summary.mode,
    backlogZeroHistory: history.slice(0, 50),
  });
}

// Explicit user-triggered Backlog initializer (configurable 24 + 24 default)
export async function initializeBacklogBundle(
  lectureCount: number,
  practiceCount: number,
  startDate: string = getTodayStr()
): Promise<{ chaptersAdded: number; lecturesAdded: number; practiceSetsAdded: number }> {
  const snap = await loadWorkspaceSnapshot();
  const ownerId = getOwnerId();
  const bundle = buildInitialBacklogBundle(ownerId, snap.subjects, lectureCount, practiceCount, startDate);

  const existingChapterIds = new Set(snap.chapters.map((c) => c.id));
  const existingLecIds = new Set(snap.lectures.map((l) => l.id));
  const existingPsIds = new Set(snap.practiceSets.map((p) => p.id));

  const newChapters = bundle.chapters.filter((c) => !existingChapterIds.has(c.id));
  const newLectures = bundle.lectures.filter((l) => !existingLecIds.has(l.id));
  const newPracticeSets = bundle.practiceSets.filter((p) => !existingPsIds.has(p.id));

  await saveEntitiesBatch('chapters', newChapters);
  await saveEntitiesBatch('lectures', newLectures);
  await saveEntitiesBatch('practiceSets', newPracticeSets);

  if (newLectures.length > 0 || newPracticeSets.length > 0) {
    const now = new Date().toISOString();
    await saveEntity<ScheduleHistory>('scheduleHistory', {
      id: makeId('hist'),
      ownerId,
      eventType: 'MODE_SWITCH',
      summary: `Initialized backlog queue with ${newLectures.length} lectures and ${newPracticeSets.length} practice sets.`,
      createdAt: now,
      updatedAt: now,
    });
  }

  await updateUserSettings({
    initialBacklogLectures: lectureCount,
    initialBacklogPracticeSets: practiceCount,
  });
  await syncPreparationModeTransition();

  return {
    chaptersAdded: newChapters.length,
    lecturesAdded: newLectures.length,
    practiceSetsAdded: newPracticeSets.length,
  };
}

// Subjects & Chapters
export async function saveSubject(subject: Subject): Promise<Subject> {
  return saveEntity('subjects', { ...subject, ownerId: getOwnerId(), updatedAt: new Date().toISOString() });
}

export async function createChapter(subjectId: string, title: string): Promise<Chapter> {
  const snap = await loadWorkspaceSnapshot();
  const subCh = snap.chapters.filter((c) => c.subjectId === subjectId);
  const now = new Date().toISOString();
  const ch: Chapter = {
    id: makeId('ch'),
    ownerId: getOwnerId(),
    subjectId,
    title: title.trim(),
    order: subCh.length + 1,
    status: 'NOT_STARTED',
    createdAt: now,
    updatedAt: now,
  };
  return saveEntity('chapters', ch);
}

export async function updateChapter(chapter: Chapter): Promise<Chapter> {
  return saveEntity('chapters', { ...chapter, updatedAt: new Date().toISOString() });
}

export async function deleteChapter(id: string): Promise<void> {
  await deleteEntity('chapters', id);
}

// Lectures (Smart Backlog Engine integrated)
export async function addSmartLecture(
  input: Omit<EnqueueLectureInput, 'ownerId'> & {
    createLinkedPractice?: boolean;
    practiceTitle?: string;
    practicePdfUrl?: string;
    totalQuestions?: number;
  },
  allowDuplicate = false
): Promise<{
  lecture: Lecture;
  practiceSet?: PracticeSet;
  branch: 'LIVE_PRIORITY' | 'QUEUE_APPEND';
  shiftedCount: number;
  duplicate?: Lecture | null;
}> {
  const snap = await loadWorkspaceSnapshot();
  const ownerId = getOwnerId();

  if (!allowDuplicate) {
    const dup = findDuplicateLecture(input, snap.lectures);
    if (dup) {
      throw new Error(`Duplicate lecture detected: "${dup.title}" is already in your queue.`);
    }
  }

  const now = new Date().toISOString();
  const psId = input.createLinkedPractice ? makeId('ps') : input.practiceSetId;

  const result = enqueueNewLecture(
    {
      ...input,
      ownerId,
      practiceSetId: psId,
    },
    snap.lectures,
    now
  );

  await saveEntity('lectures', result.lecture);
  if (result.shiftedLectures.length > 0) {
    await saveEntitiesBatch('lectures', result.shiftedLectures);
  }
  if (result.historyEvents.length > 0) {
    await saveEntitiesBatch('scheduleHistory', result.historyEvents);
  }

  let createdPs: PracticeSet | undefined;
  if (input.createLinkedPractice && psId) {
    createdPs = {
      id: psId,
      ownerId,
      subjectId: input.subjectId,
      chapterId: input.chapterId,
      lectureId: result.lecture.id,
      title: (input.practiceTitle || `${input.title} — DPP`).trim(),
      pdfUrl: input.practicePdfUrl?.trim() || '',
      totalQuestions: input.totalQuestions || 25,
      completedQuestions: 0,
      lastOpenedPage: 1,
      status: 'PENDING',
      dueDate: result.lecture.scheduledDate,
      createdAt: now,
      updatedAt: now,
    };
    await saveEntity('practiceSets', createdPs);
  }

  await syncPreparationModeTransition();
  return {
    lecture: result.lecture,
    practiceSet: createdPs,
    branch: result.branch,
    shiftedCount: result.shiftedLectures.length,
  };
}

export async function updateLecture(lecture: Lecture): Promise<Lecture> {
  const prevSnap = await loadWorkspaceSnapshot();
  const existing = prevSnap.lectures.find((l) => l.id === lecture.id);
  const now = new Date().toISOString();

  // Enforce Schedule Protection on originalScheduledDate
  const next: Lecture = {
    ...lecture,
    originalScheduledDate: existing?.originalScheduledDate || lecture.originalScheduledDate || lecture.scheduledDate,
    ownerId: getOwnerId(),
    updatedAt: now,
  };

  if (existing && existing.status !== 'COMPLETED' && next.status === 'COMPLETED' && !next.actualStudyDate) {
    next.actualStudyDate = getTodayStr();
  }
  await saveEntity('lectures', next);
  if (existing && existing.status !== next.status) {
    await syncPreparationModeTransition();
    await syncDailyProgressForDate((next.actualStudyDate || getTodayStr()).slice(0, 10));
  }
  return next;
}

export async function rescheduleLectureDate(lectureId: string, newDate: string, reason?: string): Promise<void> {
  const snap = await loadWorkspaceSnapshot();
  const target = snap.lectures.find((l) => l.id === lectureId);
  if (!target) return;
  const { updated, historyEvent } = rescheduleLecture(target, newDate, reason);
  await saveEntity('lectures', updated);
  await saveEntity('scheduleHistory', historyEvent);
}

export async function applySundayShiftForSubject(subjectId: string, fromDate: string, days = 1): Promise<number> {
  const snap = await loadWorkspaceSnapshot();
  const { shifted, historyEvents } = shiftSubjectScheduleForward(
    subjectId,
    fromDate,
    days,
    snap.lectures
  );
  if (shifted.length > 0) {
    await saveEntitiesBatch('lectures', shifted);
    await saveEntitiesBatch('scheduleHistory', historyEvents);
  }
  return shifted.length;
}

export async function deleteLecture(id: string): Promise<void> {
  await idbDeleteVideoBlob(id);
  await deleteEntity('lectures', id);
  await syncPreparationModeTransition();
}

// Practice Sets
export async function addPracticeSet(
  input: Omit<PracticeSet, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<PracticeSet> {
  const now = new Date().toISOString();
  const ps: PracticeSet = {
    ...input,
    id: makeId('ps'),
    ownerId: getOwnerId(),
    createdAt: now,
    updatedAt: now,
  };
  await saveEntity('practiceSets', ps);
  if (input.lectureId) {
    const snap = await loadWorkspaceSnapshot();
    const lec = snap.lectures.find((l) => l.id === input.lectureId);
    if (lec && !lec.practiceSetId) {
      await saveEntity('lectures', { ...lec, practiceSetId: ps.id, updatedAt: now });
    }
  }
  await syncPreparationModeTransition();
  return ps;
}

export async function updatePracticeSet(ps: PracticeSet): Promise<PracticeSet> {
  const now = new Date().toISOString();
  const next: PracticeSet = {
    ...ps,
    ownerId: getOwnerId(),
    completedAt: ps.status === 'COMPLETED' ? ps.completedAt || now : undefined,
    updatedAt: now,
  };
  await saveEntity('practiceSets', next);
  await syncPreparationModeTransition();
  await syncDailyProgressForDate((next.completedAt || getTodayStr()).slice(0, 10));
  return next;
}

export async function deletePracticeSet(id: string): Promise<void> {
  await deleteEntity('practiceSets', id);
  await syncPreparationModeTransition();
}

// PDFs
export async function uploadPdfFile(
  file: File,
  meta: {
    title: string;
    category: PdfCategory;
    subjectId?: string;
    chapterId?: string;
    lectureId?: string;
  }
): Promise<{ pdf: PdfDocument; storedWhere: 'STORAGE' | 'LOCAL_IDB'; warning?: string }> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only PDF files (.pdf) are allowed.');
  }
  if (file.size > MAX_PDF_UPLOAD_BYTES) {
    throw new Error('PDF exceeds the 25 MB limit. Please compress it or add an external URL.');
  }

  const pdfId = makeId('pdf');
  const now = new Date().toISOString();

  // Always cache locally in IndexedDB for instant offline viewing
  await idbSavePdfBlob({
    id: pdfId,
    blob: file,
    fileName: file.name,
    mimeType: 'application/pdf',
    sizeBytes: file.size,
    storedAt: now,
  });

  let sourceType: 'STORAGE' | 'LOCAL_IDB' = 'LOCAL_IDB';
  let url: string | undefined;
  let storagePath: string | undefined;
  let warning: string | undefined;

  try {
    const uploaded = await uploadPdfToStorage(file, pdfId);
    if (uploaded) {
      sourceType = 'STORAGE';
      url = uploaded.url;
      storagePath = uploaded.storagePath;
    } else {
      warning = 'Saved offline on this device. Sign in online to also back up PDFs to Firebase Storage.';
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    warning = `Saved locally in IndexedDB (cloud upload skipped: ${msg.slice(0, 90)}).`;
  }

  const pdf: PdfDocument = {
    id: pdfId,
    ownerId: getOwnerId(),
    title: meta.title.trim() || file.name.replace(/\.pdf$/i, ''),
    category: meta.category,
    subjectId: meta.subjectId,
    chapterId: meta.chapterId,
    lectureId: meta.lectureId,
    sourceType,
    url,
    storagePath,
    fileName: file.name,
    fileSizeBytes: file.size,
    lastReadPage: 1,
    totalPages: 0,
    isBookmarked: false,
    createdAt: now,
    updatedAt: now,
  };

  await saveEntity('pdfs', pdf);
  return { pdf, storedWhere: sourceType, warning };
}

export async function addExternalPdf(meta: {
  title: string;
  url: string;
  category: PdfCategory;
  subjectId?: string;
  chapterId?: string;
  lectureId?: string;
}): Promise<PdfDocument> {
  const trimmed = meta.url.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Please enter a valid http:// or https:// PDF URL.');
  }
  const now = new Date().toISOString();
  const pdf: PdfDocument = {
    id: makeId('pdf'),
    ownerId: getOwnerId(),
    title: meta.title.trim(),
    category: meta.category,
    subjectId: meta.subjectId,
    chapterId: meta.chapterId,
    lectureId: meta.lectureId,
    sourceType: 'URL',
    url: trimmed,
    lastReadPage: 1,
    totalPages: 0,
    isBookmarked: false,
    createdAt: now,
    updatedAt: now,
  };
  return saveEntity('pdfs', pdf);
}

export async function updatePdf(pdf: PdfDocument): Promise<PdfDocument> {
  return saveEntity('pdfs', { ...pdf, ownerId: getOwnerId(), updatedAt: new Date().toISOString() });
}

export async function deletePdf(id: string): Promise<void> {
  await idbDeletePdfBlob(id);
  await deleteEntity('pdfs', id);
}

// Bookmarks
export async function addBookmark(input: Omit<Bookmark, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<Bookmark> {
  const now = new Date().toISOString();
  const bm: Bookmark = {
    ...input,
    id: makeId('bm'),
    ownerId: getOwnerId(),
    createdAt: now,
    updatedAt: now,
  };
  return saveEntity('bookmarks', bm);
}

export async function deleteBookmark(id: string): Promise<void> {
  await deleteEntity('bookmarks', id);
}

// Notes
export async function saveNote(
  note: Omit<JeeNote, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string; createdAt?: string }
): Promise<JeeNote> {
  const now = new Date().toISOString();
  const record: JeeNote = {
    id: note.id || makeId('note'),
    ownerId: getOwnerId(),
    title: note.title.trim(),
    subjectId: note.subjectId,
    chapterId: note.chapterId,
    lectureId: note.lectureId,
    noteType: note.noteType,
    content: note.content,
    isPinned: note.isPinned,
    markedForRevision: note.markedForRevision,
    createdAt: note.createdAt || now,
    updatedAt: now,
  };
  return saveEntity('notes', record);
}

export async function deleteNote(id: string): Promise<void> {
  await deleteEntity('notes', id);
}

// Daily Progress Rollup (synced to /users/{uid}/dailyProgress/{YYYY-MM-DD})
export async function syncDailyProgressForDate(date: string): Promise<DailyProgressRecord | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const snap = await loadWorkspaceSnapshot();
  const prevDate = addDays(date, -1);
  const prevDayActive =
    snap.studySessions.some((s) => s.date === prevDate && (s.durationMinutes || 0) > 0) ||
    snap.dailyProgress.some((d) => d.date === prevDate && d.totalMinutes > 0) ||
    snap.lectures.some(
      (l) => l.status === 'COMPLETED' && (l.actualStudyDate || l.updatedAt || '').slice(0, 10) === prevDate
    ) ||
    snap.practiceSets.some(
      (p) => p.status === 'COMPLETED' && (p.completedAt || p.updatedAt || '').slice(0, 10) === prevDate
    );

  const existing = snap.dailyProgress.find((d) => d.date === date);
  const rollup = buildDailyProgressRecord({
    date,
    ownerId: getOwnerId(),
    dailyTargetHours: snap.userSettings?.dailyStudyTargetHours || 8,
    studySessions: snap.studySessions,
    dailyTasks: snap.dailyTasks,
    lectures: snap.lectures,
    practiceSets: snap.practiceSets,
    prevDayActive,
    existingCreatedAt: existing?.createdAt,
  });
  return saveEntity('dailyProgress', rollup);
}

// Daily Tasks
export async function addDailyTask(
  input: Omit<DailyTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<DailyTask> {
  const now = new Date().toISOString();
  const created = await saveEntity('dailyTasks', {
    ...input,
    id: makeId('task'),
    ownerId: getOwnerId(),
    createdAt: now,
    updatedAt: now,
  });
  await syncDailyProgressForDate(created.date);
  return created;
}

export async function updateDailyTask(task: DailyTask): Promise<DailyTask> {
  const updated = await saveEntity('dailyTasks', {
    ...task,
    ownerId: getOwnerId(),
    updatedAt: new Date().toISOString(),
  });
  await syncDailyProgressForDate(updated.date);
  return updated;
}

export async function deleteDailyTask(id: string): Promise<void> {
  const snap = await loadWorkspaceSnapshot();
  const target = snap.dailyTasks.find((t) => t.id === id);
  await deleteEntity('dailyTasks', id);
  if (target?.date) {
    await syncDailyProgressForDate(target.date);
  }
}

// Study Sessions
export async function logStudySession(
  input: Omit<StudySession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<StudySession> {
  const now = new Date().toISOString();
  const created = await saveEntity('studySessions', {
    ...input,
    id: makeId('sess'),
    ownerId: getOwnerId(),
    createdAt: now,
    updatedAt: now,
  });
  await syncDailyProgressForDate(created.date);
  return created;
}

export async function deleteStudySession(id: string): Promise<void> {
  const snap = await loadWorkspaceSnapshot();
  const target = snap.studySessions.find((s) => s.id === id);
  await deleteEntity('studySessions', id);
  if (target?.date) {
    await syncDailyProgressForDate(target.date);
  }
}

// Revision Tasks
export async function addRevisionTask(input: {
  subjectId: string;
  chapterId?: string;
  noteId?: string;
  title: string;
  dueDate: string;
  priority: PriorityLevel;
}): Promise<RevisionTask> {
  const now = new Date().toISOString();
  return saveEntity('revisionTasks', {
    ...input,
    id: makeId('rev'),
    ownerId: getOwnerId(),
    cycleCount: 1,
    completed: false,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateRevisionTask(task: RevisionTask): Promise<RevisionTask> {
  const now = new Date().toISOString();
  return saveEntity('revisionTasks', {
    ...task,
    ownerId: getOwnerId(),
    completedAt: task.completed ? task.completedAt || now : undefined,
    updatedAt: now,
  });
}

export async function deleteRevisionTask(id: string): Promise<void> {
  await deleteEntity('revisionTasks', id);
}

// Sunday Recovery Batch Release
export interface SundayBatchItem {
  subjectId: string;
  chapterId: string;
  title: string;
  youtubeUrl: string;
  durationMinutes: number;
  includePracticeSet: boolean;
  practicePdfUrl?: string;
  totalQuestions?: number;
}

export async function addSundayRecoveryBatch(
  releaseDate: string,
  title: string,
  items: SundayBatchItem[],
  notes?: string
): Promise<{ release: SundayRelease; addedCount: number; skippedDuplicates: string[] }> {
  const snap = await loadWorkspaceSnapshot();
  let runningLectures = [...snap.lectures];
  const ownerId = getOwnerId();
  const now = new Date().toISOString();
  const releaseId = makeId('sun');

  const addedLectureIds: string[] = [];
  const addedPracticeIds: string[] = [];
  const skippedDuplicates: string[] = [];
  const newLectures: Lecture[] = [];
  const shiftedMap = new Map<string, Lecture>();
  const newHistory: ScheduleHistory[] = [];
  const newPractices: PracticeSet[] = [];

  for (const item of items) {
    if (!item.title.trim()) continue;
    const dup = findDuplicateLecture(
      {
        subjectId: item.subjectId,
        chapterId: item.chapterId,
        title: item.title,
        youtubeUrl: item.youtubeUrl,
      },
      runningLectures
    );
    if (dup) {
      skippedDuplicates.push(item.title.trim());
      continue;
    }

    const psId = item.includePracticeSet ? makeId('ps') : undefined;
    const res = enqueueNewLecture(
      {
        ownerId,
        subjectId: item.subjectId,
        chapterId: item.chapterId,
        title: item.title,
        youtubeUrl: item.youtubeUrl,
        scheduledDate: releaseDate,
        durationMinutes: item.durationMinutes || 90,
        practiceSetId: psId,
        sundayReleaseId: releaseId,
      },
      runningLectures,
      now
    );

    newLectures.push(res.lecture);
    addedLectureIds.push(res.lecture.id);
    newHistory.push(...res.historyEvents);

    for (const s of res.shiftedLectures) {
      shiftedMap.set(s.id, s);
    }

    // Update running lectures in memory for accurate subsequent items in the same batch
    runningLectures = runningLectures.map((l) => shiftedMap.get(l.id) || l);
    runningLectures.push(res.lecture);

    if (psId) {
      newPractices.push({
        id: psId,
        ownerId,
        subjectId: item.subjectId,
        chapterId: item.chapterId,
        lectureId: res.lecture.id,
        title: `${item.title.trim()} — Practice Set`,
        pdfUrl: item.practicePdfUrl?.trim() || '',
        totalQuestions: item.totalQuestions || 25,
        completedQuestions: 0,
        lastOpenedPage: 1,
        status: 'PENDING',
        dueDate: releaseDate,
        createdAt: now,
        updatedAt: now,
      });
      addedPracticeIds.push(psId);
    }
  }

  const release: SundayRelease = {
    id: releaseId,
    ownerId,
    releaseDate,
    title: title.trim() || `Sunday Release (${releaseDate})`,
    lectureIds: addedLectureIds,
    practiceSetIds: addedPracticeIds,
    notes,
    createdAt: now,
    updatedAt: now,
  };

  if (newLectures.length > 0) await saveEntitiesBatch('lectures', newLectures);
  if (shiftedMap.size > 0) await saveEntitiesBatch('lectures', Array.from(shiftedMap.values()));
  if (newPractices.length > 0) await saveEntitiesBatch('practiceSets', newPractices);
  if (newHistory.length > 0) await saveEntitiesBatch('scheduleHistory', newHistory);
  if (addedLectureIds.length > 0 || addedPracticeIds.length > 0) {
    await saveEntity('sundayReleases', release);
  }
  await syncPreparationModeTransition();

  return { release, addedCount: addedLectureIds.length, skippedDuplicates };
}

// Non-destructive migration from legacy StudySync Duo localStorage keys
export async function migrateLegacyLocalStorageData(): Promise<{
  migratedNotes: number;
  migratedTasks: number;
  migratedSessions: number;
}> {
  if (typeof window === 'undefined') return { migratedNotes: 0, migratedTasks: 0, migratedSessions: 0 };
  const ownerId = getOwnerId();
  const now = new Date().toISOString();
  const snap = await loadWorkspaceSnapshot();
  const defaultSubId = snap.subjects[0]?.id || 'sub_physics';

  const subjectLookup = (name = ''): string => {
    const n = name.toLowerCase();
    if (n.includes('physic')) return 'sub_physics';
    if (n.includes('organic') || n.includes('iupac') || n.includes('isomer')) return 'sub_organic_chem';
    if (n.includes('inorganic') || n.includes('periodic') || n.includes('bond')) return 'sub_inorganic_chem';
    if (n.includes('chem')) return 'sub_physical_chem';
    if (n.includes('math')) return 'sub_maths';
    return defaultSubId;
  };

  let migratedNotes = 0;
  let migratedTasks = 0;
  let migratedSessions = 0;

  // Legacy notes
  const existingNoteIds = new Set(snap.notes.map((n) => n.id));
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i) || '';
    if (key.startsWith('studysync_notes_')) {
      try {
        const raw = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(raw)) {
          for (const item of raw) {
            const id = `leg_note_${String(item.id || makeId('n')).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
            if (existingNoteIds.has(id)) continue;
            await saveEntity<JeeNote>('notes', {
              id,
              ownerId,
              title: String(item.title || 'Migrated Note').slice(0, 180),
              subjectId: subjectLookup(String(item.subject || '')),
              noteType:
                item.type === 'FORMULA' || item.type === 'IMPORTANT' || item.type === 'MISTAKE' || item.type === 'REVISION'
                  ? item.type
                  : 'NORMAL',
              content: String(item.content || ''),
              isPinned: Boolean(item.isPinned),
              markedForRevision: item.type === 'REVISION',
              createdAt: String(item.createdAt || now),
              updatedAt: now,
            });
            migratedNotes++;
          }
        }
      } catch {
        // Ignore malformed legacy entry safely
      }
    }

    if (key.startsWith('studysync_backlog_')) {
      try {
        const raw = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(raw)) {
          for (const item of raw) {
            const id = `leg_task_${String(item.id || makeId('t')).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
            await saveEntity<DailyTask>('dailyTasks', {
              id,
              ownerId,
              date: getTodayStr(),
              title: `[Legacy] ${String(item.title || item.topic || 'Backlog Task')}`.slice(0, 180),
              subjectId: subjectLookup(String(item.subject || '')),
              linkedType: 'CUSTOM',
              targetMinutes: 60,
              completed: Boolean(item.completed || item.status === 'DONE'),
              createdAt: now,
              updatedAt: now,
            });
            migratedTasks++;
          }
        }
      } catch {
        // Ignore malformed legacy entry safely
      }
    }

    if (key.startsWith('studysync_timer_sessions_')) {
      try {
        const raw = JSON.parse(localStorage.getItem(key) || '[]');
        if (Array.isArray(raw)) {
          for (const item of raw) {
            const id = `leg_sess_${String(item.id || makeId('s')).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
            const mins = Number(item.durationMinutes || Math.round((Number(item.durationSeconds) || 0) / 60));
            if (mins <= 0) continue;
            await saveEntity<StudySession>('studySessions', {
              id,
              ownerId,
              date: String(item.date || getTodayStr()).slice(0, 10),
              subjectId: subjectLookup(String(item.subject || '')),
              durationMinutes: Math.min(1440, mins),
              sessionType: 'SELF_STUDY',
              notes: 'Migrated from StudySync Duo v1 timer',
              createdAt: now,
              updatedAt: now,
            });
            migratedSessions++;
          }
        }
      } catch {
        // Ignore malformed legacy entry safely
      }
    }
  }

  return { migratedNotes, migratedTasks, migratedSessions };
}

// Backup & Restore
export async function exportWorkspaceJson(): Promise<string> {
  const snapshot = await loadWorkspaceSnapshot();
  return JSON.stringify(
    {
      app: 'StudySync Duo — JEE 2028',
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      data: snapshot,
    },
    null,
    2
  );
}

export async function importWorkspaceJson(jsonText: string): Promise<void> {
  const parsed = JSON.parse(jsonText) as { data?: Partial<WorkspaceSnapshot> };
  const data = parsed.data || (parsed as unknown as Partial<WorkspaceSnapshot>);
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid backup file format.');
  }
  const ownerId = getOwnerId();
  const nowIso = new Date().toISOString();
  for (const col of ALL_ENTITY_COLLECTIONS) {
    if (col === 'userSettings') {
      if (data.userSettings) {
        await saveEntity('userSettings', {
          ...data.userSettings,
          id: 'default',
          ownerId,
          createdAt: data.userSettings.createdAt || nowIso,
          updatedAt: data.userSettings.updatedAt || nowIso,
        });
      }
      continue;
    }
    const rows = data[col];
    if (Array.isArray(rows) && rows.length > 0) {
      const normalized = rows.map((row) => ({
        ...row,
        ownerId,
        createdAt: (row as { createdAt?: string }).createdAt || nowIso,
        updatedAt: (row as { updatedAt?: string }).updatedAt || nowIso,
      })) as { id: string }[];
      await saveEntitiesBatch(col, normalized);
    }
  }
  await syncPreparationModeTransition();
}

export async function clearAllLecturesAndPracticeSets(): Promise<{
  deletedLectures: number;
  deletedPracticeSets: number;
}> {
  const [lectures, practiceSets] = await Promise.all([
    idbGetAll<Lecture>('lectures'),
    idbGetAll<PracticeSet>('practiceSets'),
  ]);
  for (const lec of lectures) {
    await idbDeleteVideoBlob(lec.id);
    await idbDelete('lectures', lec.id);
    await queueSyncDelete('lectures', lec.id);
  }
  for (const ps of practiceSets) {
    await idbDelete('practiceSets', ps.id);
    await queueSyncDelete('practiceSets', ps.id);
  }
  await updateUserSettings({
    initialBacklogLectures: 0,
    initialBacklogPracticeSets: 0,
    lastMode: 'NORMAL',
  });
  emitUpdated();
  return { deletedLectures: lectures.length, deletedPracticeSets: practiceSets.length };
}

export async function resetWorkspace(): Promise<void> {
  for (const col of ALL_ENTITY_COLLECTIONS) {
    await idbClearStore(col);
  }
  await idbClearPdfBlobs();
  await idbClearVideoBlobs();
  await idbClearSyncQueue();
  const ownerId = getOwnerId();
  await idbPutMany('subjects', buildDefaultSubjects(ownerId));
  await idbPut('userSettings', buildDefaultSettings(ownerId));
  emitUpdated();
}

// Mistake Log CRUD (synced per account in users/{uid}/mistakeLogs/{mistakeId})
export async function addMistakeLog(input: {
  date?: string;
  subject: 'PHYSICS' | 'CHEMISTRY' | 'MATHS';
  errorType: MistakeEntryType;
  topic: string;
  whatWentWrong: string;
  fixNote?: string;
}): Promise<MistakeLog> {
  const now = new Date().toISOString();
  const item: MistakeLog = {
    id: makeId('mst'),
    ownerId: getOwnerId(),
    date: input.date || getTodayStr(),
    subject: input.subject,
    errorType: input.errorType,
    topic: input.topic.trim().slice(0, 200),
    whatWentWrong: input.whatWentWrong.trim().slice(0, 1500),
    fixNote: (input.fixNote || '').trim().slice(0, 1500),
    resolved: false,
    createdAt: now,
    updatedAt: now,
  };
  return saveEntity('mistakeLogs', item);
}

export async function updateMistakeLog(entry: MistakeLog): Promise<MistakeLog> {
  const next: MistakeLog = {
    ...entry,
    ownerId: entry.ownerId === 'local_user' ? getOwnerId() : entry.ownerId,
    topic: entry.topic.trim().slice(0, 200),
    whatWentWrong: entry.whatWentWrong.trim().slice(0, 1500),
    fixNote: (entry.fixNote || '').trim().slice(0, 1500),
    updatedAt: new Date().toISOString(),
  };
  return saveEntity('mistakeLogs', next);
}

export async function deleteMistakeLog(id: string): Promise<void> {
  await deleteEntity('mistakeLogs', id);
}

// Safe helper to keep bounded dailyHabitsMap inside userSettings doc (max 120 most recent dates)
export function pruneDailyHabitsMap(
  map: Record<string, Record<string, boolean>>
): Record<string, Record<string, boolean>> {
  const keys = Object.keys(map).sort().slice(-120);
  const out: Record<string, Record<string, boolean>> = {};
  for (const k of keys) out[k] = map[k];
  return out;
}

/**
 * One-time safe migration: lifts any existing device-local tool data
 * (formulas, 10th bridge, weightage heat map, streak check-ins, daily habits,
 * PDF prefs, mistake log) into the user's synced IndexedDB + Firestore account.
 */
const TOOL_MIGRATION_FLAG = 'studysync_migrated_tools_to_cloud_v1';

export async function migrateToolProgressToCloud(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(TOOL_MIGRATION_FLAG) === '1') return;

    const snap = await loadWorkspaceSnapshot();
    const base = snap.userSettings || buildDefaultSettings(getOwnerId());
    const patch: Partial<UserSettings> = {};
    let settingsChanged = false;

    const readJson = <T,>(key: string): T | null => {
      try {
        const raw = localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as T) : null;
      } catch {
        return null;
      }
    };

    const mergeStrArr = (cloud: string[] | undefined, local: unknown, cap: number): string[] | null => {
      if (!Array.isArray(local)) return null;
      const cleanLocal = local.filter((x): x is string => typeof x === 'string');
      if (cleanLocal.length === 0) return null;
      const merged = Array.from(new Set([...(cloud || []), ...cleanLocal])).slice(-cap);
      if (merged.length === (cloud || []).length) return null;
      return merged;
    };

    const savedF = mergeStrArr(base.savedFormulaIds, readJson('studysync_saved_formulas'), 500);
    if (savedF) {
      patch.savedFormulaIds = savedF;
      settingsChanged = true;
    }

    const revisedF = mergeStrArr(base.revisedFormulaIds, readJson('studysync_revised_formulas'), 500);
    if (revisedF) {
      patch.revisedFormulaIds = revisedF;
      settingsChanged = true;
    }

    const foundM = mergeStrArr(base.foundationMasteredIds, readJson('studysync_foundation_mastered'), 200);
    if (foundM) {
      patch.foundationMasteredIds = foundM;
      settingsChanged = true;
    }

    // Legacy manual streak check-ins are intentionally skipped (streak is now auto-earned from real study targets).

    const localHeat = readJson<Record<string, ChapterHeatStatus>>('studysync_chapter_heat_v1');
    if (localHeat && typeof localHeat === 'object' && !Array.isArray(localHeat)) {
      const mergedHeat = { ...localHeat, ...(base.chapterHeatMap || {}) };
      if (Object.keys(mergedHeat).length > Object.keys(base.chapterHeatMap || {}).length) {
        patch.chapterHeatMap = mergedHeat;
        settingsChanged = true;
      }
    }

    const habitsMerged: Record<string, Record<string, boolean>> = { ...(base.dailyHabitsMap || {}) };
    let habitsTouched = false;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('studysync_daily_habits_')) continue;
      const dateStr = k.replace('studysync_daily_habits_', '').slice(0, 10);
      const val = readJson<Record<string, boolean>>(k);
      if (dateStr.length === 10 && val && typeof val === 'object' && !habitsMerged[dateStr]) {
        habitsMerged[dateStr] = val;
        habitsTouched = true;
      }
    }
    if (habitsTouched) {
      patch.dailyHabitsMap = pruneDailyHabitsMap(habitsMerged);
      settingsChanged = true;
    }

    const localPdfPrefs = readJson<PdfReaderPreferences>('studysync_pdf_prefs_v1');
    if (localPdfPrefs && !base.pdfPrefs) {
      patch.pdfPrefs = {
        mode: localPdfPrefs.mode === 'single' ? 'single' : 'scroll',
        theme:
          localPdfPrefs.theme === 'sepia' || localPdfPrefs.theme === 'night'
            ? localPdfPrefs.theme
            : 'normal',
        fitMode: localPdfPrefs.fitMode === 'page' ? 'page' : 'width',
      };
      settingsChanged = true;
    }

    if (settingsChanged) {
      await updateUserSettings(patch);
    }

    // Migrate Mistake Log entries
    const localMistakes = readJson<Array<{
      id?: string;
      date?: string;
      subject?: string;
      errorType?: string;
      topic?: string;
      whatWentWrong?: string;
      fixNote?: string;
      resolved?: boolean;
    }>>('studysync_mistake_log_v1');

    if (Array.isArray(localMistakes) && localMistakes.length > 0) {
      const existingIds = new Set(snap.mistakeLogs.map((m) => m.id));
      const now = new Date().toISOString();
      const ownerId = getOwnerId();
      const toInsert: MistakeLog[] = [];
      for (const m of localMistakes) {
        if (!m || !m.topic || !m.whatWentWrong) continue;
        const id = typeof m.id === 'string' && /^[a-zA-Z0-9_-]+$/.test(m.id) ? m.id : makeId('mst');
        if (existingIds.has(id)) continue;
        const subj = m.subject === 'CHEMISTRY' || m.subject === 'MATHS' ? m.subject : 'PHYSICS';
        const errType: MistakeEntryType =
          m.errorType === 'SILLY' || m.errorType === 'FORMULA' || m.errorType === 'TIME'
            ? m.errorType
            : 'CONCEPT';
        toInsert.push({
          id,
          ownerId,
          date: typeof m.date === 'string' && m.date.length === 10 ? m.date : getTodayStr(),
          subject: subj,
          errorType: errType,
          topic: String(m.topic).slice(0, 200),
          whatWentWrong: String(m.whatWentWrong).slice(0, 1500),
          fixNote: m.fixNote ? String(m.fixNote).slice(0, 1500) : '',
          resolved: Boolean(m.resolved),
          createdAt: now,
          updatedAt: now,
        });
      }
      if (toInsert.length > 0) {
        await saveEntitiesBatch('mistakeLogs', toInsert);
      }
    }

    localStorage.setItem(TOOL_MIGRATION_FLAG, '1');
  } catch (err) {
    console.warn('Tool progress migration warning:', err);
  }
}

const STREAK_FRESH_RESET_FLAG = 'studysync_streak_fresh_v2';

function clearLegacyLocalStreakKeys(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem('studysync_streak_checkins_v1');
    localStorage.removeItem('studysync_celebrated_milestones_v1');
    const toRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('studysync_daily_target_celebrated')) {
        toRemove.push(k);
      }
    }
    for (const k of toRemove) localStorage.removeItem(k);
  } catch {
    // ignore storage failures
  }
}

/**
 * Resets the user's streak cleanly to start fresh (wipes accidental manual clicks
 * and sets `streakStartDate` to today, synced to their Firebase account).
 */
export async function freshResetStreak(): Promise<UserSettings> {
  clearLegacyLocalStreakKeys();
  return updateUserSettings({
    streakCheckins: [],
    celebratedMilestones: [],
    streakStartDate: getTodayStr(),
  });
}

/**
 * One-time reset requested by user so accidental check-in clicks start completely fresh.
 * Runs once per device/account transition and never wipes future earned streaks.
 */
export async function resetAccidentalStreakOnce(): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    if (localStorage.getItem(STREAK_FRESH_RESET_FLAG) === '1') return;
    await freshResetStreak();
    localStorage.setItem(STREAK_FRESH_RESET_FLAG, '1');
  } catch (err) {
    console.warn('Streak fresh reset warning:', err);
  }
}
