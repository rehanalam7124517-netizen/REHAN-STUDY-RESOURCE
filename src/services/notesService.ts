import { doc, getDocs, setDoc, deleteDoc, collection } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase';
import type { NoteItem, StudentId } from '../types';

const LOCAL_NOTES_PREFIX = 'studysync_notes_';

export async function getNotes(studentId: StudentId): Promise<NoteItem[]> {
  const localKey = `${LOCAL_NOTES_PREFIX}${studentId}`;

  if (db && isFirebaseConfigured) {
    try {
      const colRef = collection(db, 'students', studentId, 'notes');
      const snap = await getDocs(colRef);
      const notes: NoteItem[] = [];
      snap.forEach((d) => {
        notes.push(d.data() as NoteItem);
      });
      // Sort pinned first, then newest
      notes.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
      localStorage.setItem(localKey, JSON.stringify(notes));
      return notes;
    } catch (err) {
      console.warn('Firestore getNotes error:', err);
    }
  }

  const stored = localStorage.getItem(localKey);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as NoteItem[];
      return parsed.sort((a, b) => {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } catch {}
  }

  return [];
}

export async function addNote(
  studentId: StudentId,
  noteData: Omit<NoteItem, 'id' | 'createdAt' | 'updatedAt' | 'isPinned'>
): Promise<NoteItem> {
  const id = `note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const now = new Date().toISOString();

  const newNote: NoteItem = {
    id,
    ...noteData,
    isPinned: false,
    createdAt: now,
    updatedAt: now,
  };

  const currentNotes = await getNotes(studentId);
  const updated = [newNote, ...currentNotes];

  const localKey = `${LOCAL_NOTES_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'notes', id);
      await setDoc(docRef, newNote);
    } catch (err) {
      console.warn('Firestore addNote error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:notes_updated', { detail: { studentId } }));
  return newNote;
}

export async function updateNote(studentId: StudentId, note: NoteItem): Promise<void> {
  const currentNotes = await getNotes(studentId);
  const updatedNote: NoteItem = {
    ...note,
    updatedAt: new Date().toISOString(),
  };

  const updated = currentNotes.map((n) => (n.id === note.id ? updatedNote : n));
  const localKey = `${LOCAL_NOTES_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'notes', note.id);
      await setDoc(docRef, updatedNote);
    } catch (err) {
      console.warn('Firestore updateNote error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:notes_updated', { detail: { studentId } }));
}

export async function deleteNote(studentId: StudentId, noteId: string): Promise<void> {
  const currentNotes = await getNotes(studentId);
  const updated = currentNotes.filter((n) => n.id !== noteId);

  const localKey = `${LOCAL_NOTES_PREFIX}${studentId}`;
  localStorage.setItem(localKey, JSON.stringify(updated));

  if (db && isFirebaseConfigured) {
    try {
      const docRef = doc(db, 'students', studentId, 'notes', noteId);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn('Firestore deleteNote error:', err);
    }
  }

  window.dispatchEvent(new CustomEvent('studysync:notes_updated', { detail: { studentId } }));
}

export async function togglePinNote(studentId: StudentId, noteId: string): Promise<void> {
  const currentNotes = await getNotes(studentId);
  const note = currentNotes.find((n) => n.id === noteId);
  if (!note) return;

  const updatedNote = { ...note, isPinned: !note.isPinned, updatedAt: new Date().toISOString() };
  await updateNote(studentId, updatedNote);
}
