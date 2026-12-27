import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, isUserVerified, OperationType } from '../firebase';
import { extractYouTubeVideoId, makeId } from '../data/jeeDefaults';
import { stripUndefined } from './syncEngine';
import type {
  JeeNote,
  Lecture,
  PdfDocument,
  PracticeSet,
  SharedItemType,
  SharedLibraryItem,
} from '../types/jee';

const SHARED_COLLECTION = 'sharedLibrary';

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  return /^https?:\/\//i.test(trimmed);
}

function getSafeAuthorName(): string {
  const display = auth?.currentUser?.displayName?.trim();
  if (display) {
    // Use first name or short nickname only (keeps email/PII out of public docs)
    return display.split(/\s+/)[0].slice(0, 60) || 'Student';
  }
  return 'Student';
}

function canWriteShared(): { uid: string; ok: boolean; reason?: string } {
  if (!db) return { uid: '', ok: false, reason: 'Firebase is not configured.' };
  const user = auth?.currentUser;
  if (!user) return { uid: '', ok: false, reason: 'Sign in first to share with all users.' };
  if (!isUserVerified(user)) {
    return { uid: '', ok: false, reason: 'Verify your email or sign in with Phone/Google to share items.' };
  }
  return { uid: user.uid, ok: true };
}

export async function listSharedItems(
  itemType?: SharedItemType,
  maxItems = 200
): Promise<SharedLibraryItem[]> {
  if (!db || !auth?.currentUser) return [];
  try {
    const colRef = collection(db, SHARED_COLLECTION);
    const constraints = [
      where('isPublic', '==', true),
      ...(itemType ? [where('itemType', '==', itemType)] : []),
      limit(Math.min(300, Math.max(1, maxItems))),
    ];
    const snap = await getDocs(query(colRef, ...constraints));
    const items = snap.docs.map((d) => ({ ...(d.data() as SharedLibraryItem), id: d.id }));
    return items.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, SHARED_COLLECTION);
  }
}

export async function publishSharedItem(
  input: Omit<SharedLibraryItem, 'id' | 'ownerId' | 'authorName' | 'isPublic' | 'createdAt' | 'updatedAt'> & {
    id?: string;
  }
): Promise<SharedLibraryItem> {
  const gate = canWriteShared();
  if (!gate.ok) throw new Error(gate.reason || 'Unable to share right now.');
  if (!db) throw new Error('Firebase is not configured.');

  const trimmedUrl = (input.url || '').trim();
  if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
    throw new Error('Only http:// or https:// links can be shared.');
  }

  const now = new Date().toISOString();
  const safeId =
    input.id && /^[a-zA-Z0-9_-]{1,128}$/.test(input.id) ? input.id : makeId('shr');

  const record: SharedLibraryItem = stripUndefined({
    id: safeId,
    ownerId: gate.uid,
    authorName: getSafeAuthorName(),
    itemType: input.itemType,
    subjectId: input.subjectId || 'sub_physics',
    chapterTitle: input.chapterTitle?.trim().slice(0, 150) || undefined,
    title: input.title.trim().slice(0, 200),
    content: input.content?.trim().slice(0, 10000) || undefined,
    url: trimmedUrl ? trimmedUrl.slice(0, 1000) : undefined,
    videoSourceType: input.videoSourceType,
    noteType: input.noteType,
    pdfCategory: input.pdfCategory,
    durationMinutes:
      typeof input.durationMinutes === 'number'
        ? Math.min(1440, Math.max(0, Math.round(input.durationMinutes)))
        : undefined,
    totalQuestions:
      typeof input.totalQuestions === 'number'
        ? Math.min(500, Math.max(0, Math.round(input.totalQuestions)))
        : undefined,
    isPublic: true,
    createdAt: now,
    updatedAt: now,
  });

  const path = `${SHARED_COLLECTION}/${record.id}`;
  try {
    const ref = doc(db, SHARED_COLLECTION, record.id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const prev = snap.data() as SharedLibraryItem;
      if (prev.ownerId !== gate.uid) {
        throw new Error('This shared item belongs to another user.');
      }
      record.createdAt = prev.createdAt || now;
      record.authorName = prev.authorName || record.authorName;
    }
    await setDoc(ref, record);
    return record;
  } catch (err) {
    if (err instanceof Error && err.message === 'This shared item belongs to another user.') {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function publishLectureToShared(
  lecture: Lecture,
  chapterTitle?: string
): Promise<SharedLibraryItem> {
  const url = (lecture.youtubeUrl || '').trim();
  if (!url || !isSafeHttpUrl(url)) {
    throw new Error('Only YouTube or direct http(s) lecture links can be shared with all users.');
  }
  const isYt = Boolean(extractYouTubeVideoId(url));
  return publishSharedItem({
    id: `shr_lec_${lecture.id}`,
    itemType: 'LECTURE',
    subjectId: lecture.subjectId || 'sub_physics',
    chapterTitle,
    title: lecture.title,
    content: lecture.notes,
    url,
    videoSourceType: isYt ? 'YOUTUBE' : 'DIRECT_URL',
    durationMinutes: lecture.durationMinutes,
  });
}

export async function publishNoteToShared(
  note: JeeNote,
  chapterTitle?: string
): Promise<SharedLibraryItem> {
  return publishSharedItem({
    id: `shr_note_${note.id}`,
    itemType: 'NOTE',
    subjectId: note.subjectId || 'sub_physics',
    chapterTitle,
    title: note.title,
    content: note.content,
    noteType: note.noteType,
  });
}

export async function publishPracticeToShared(
  ps: PracticeSet,
  chapterTitle?: string
): Promise<SharedLibraryItem> {
  const url = (ps.pdfUrl || '').trim();
  if (url && !isSafeHttpUrl(url)) {
    throw new Error('Practice PDF link must start with http:// or https://.');
  }
  return publishSharedItem({
    id: `shr_ps_${ps.id}`,
    itemType: 'PRACTICE',
    subjectId: ps.subjectId || 'sub_physics',
    chapterTitle,
    title: ps.title,
    url: url || undefined,
    totalQuestions: ps.totalQuestions,
  });
}

export async function publishPdfToShared(
  pdf: PdfDocument,
  subjectIdFallback = 'sub_physics'
): Promise<SharedLibraryItem> {
  const url = (pdf.url || '').trim();
  if (!url || !isSafeHttpUrl(url)) {
    throw new Error('Only cloud-uploaded or external http(s) PDFs can be shared with all users.');
  }
  return publishSharedItem({
    id: `shr_pdf_${pdf.id}`,
    itemType: 'PDF',
    subjectId: pdf.subjectId || subjectIdFallback,
    title: pdf.title,
    url,
    pdfCategory: pdf.category,
  });
}

export async function deleteSharedItem(itemId: string): Promise<void> {
  const gate = canWriteShared();
  if (!gate.ok) throw new Error(gate.reason || 'Sign in first.');
  if (!db) throw new Error('Firebase is not configured.');
  const path = `${SHARED_COLLECTION}/${itemId}`;
  try {
    await deleteDoc(doc(db, SHARED_COLLECTION, itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}
