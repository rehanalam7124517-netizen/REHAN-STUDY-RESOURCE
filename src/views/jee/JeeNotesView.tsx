import React, { useMemo, useState } from 'react';
import {
  Pin,
  Plus,
  RotateCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { addDays, getTodayStr } from '../../data/jeeDefaults';
import { addRevisionTask, deleteNote, saveNote } from '../../services/jeeStore';
import type { JeeNote, JeeNoteType } from '../../types/jee';

const NOTE_TYPES: JeeNoteType[] = ['NORMAL', 'IMPORTANT', 'FORMULA', 'MISTAKE', 'REVISION'];

export const JeeNotesView: React.FC = () => {
  const { snapshot, requestConfirm, toast } = useApp();
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | JeeNoteType>('ALL');
  const [search, setSearch] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>();
  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState(snapshot.subjects[0]?.id || 'sub_physics');
  const [chapterId, setChapterId] = useState('');
  const [lectureId, setLectureId] = useState('');
  const [noteType, setNoteType] = useState<JeeNoteType>('NORMAL');
  const [content, setContent] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [markedForRevision, setMarkedForRevision] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...snapshot.notes]
      .filter((n) => {
        if (subjectFilter !== 'ALL' && n.subjectId !== subjectFilter) return false;
        if (typeFilter !== 'ALL' && n.noteType !== typeFilter) return false;
        if (q && !`${n.title} ${n.content}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || b.updatedAt.localeCompare(a.updatedAt));
  }, [snapshot.notes, subjectFilter, typeFilter, search]);

  const openNew = () => {
    setEditingId(undefined);
    setTitle('');
    setSubjectId(snapshot.subjects[0]?.id || 'sub_physics');
    setChapterId('');
    setLectureId('');
    setNoteType('NORMAL');
    setContent('');
    setIsPinned(false);
    setMarkedForRevision(false);
    setEditorOpen(true);
  };

  const openEdit = (note: JeeNote) => {
    setEditingId(note.id);
    setTitle(note.title);
    setSubjectId(note.subjectId);
    setChapterId(note.chapterId || '');
    setLectureId(note.lectureId || '');
    setNoteType(note.noteType);
    setContent(note.content);
    setIsPinned(note.isPinned);
    setMarkedForRevision(note.markedForRevision);
    setEditorOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast('Enter both title and content.', 'error');
      return;
    }
    const existing = editingId ? snapshot.notes.find((n) => n.id === editingId) : undefined;
    const saved = await saveNote({
      id: editingId,
      createdAt: existing?.createdAt,
      title: title.trim(),
      subjectId,
      chapterId: chapterId || undefined,
      lectureId: lectureId || undefined,
      noteType,
      content: content.trim(),
      isPinned,
      markedForRevision,
    });
    if (markedForRevision && (!existing || !existing.markedForRevision)) {
      await addRevisionTask({
        subjectId: saved.subjectId,
        chapterId: saved.chapterId,
        noteId: saved.id,
        title: `Revise: ${saved.title}`,
        dueDate: addDays(getTodayStr(), 3),
        priority: noteType === 'FORMULA' || noteType === 'IMPORTANT' ? 'HIGH' : 'MEDIUM',
      });
    }
    setEditorOpen(false);
    toast(editingId ? 'Note updated.' : 'Note saved.', 'success');
  };

  const sendToRevision = async (note: JeeNote) => {
    await addRevisionTask({
      subjectId: note.subjectId,
      chapterId: note.chapterId,
      noteId: note.id,
      title: `Revise: ${note.title}`,
      dueDate: addDays(getTodayStr(), 1),
      priority: 'HIGH',
    });
    if (!note.markedForRevision) {
      await saveNote({ ...note, markedForRevision: true });
    }
    toast('Added to Revision schedule for tomorrow.', 'success');
  };

  return (
    <div className="space-y-4">
      <div className="ss-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] w-full">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or formulas..."
              className="ss-input pl-9 pr-3 h-10 text-xs w-full"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="ss-input px-3 h-10 text-xs"
          >
            <option value="ALL">All Subjects</option>
            {snapshot.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as 'ALL' | JeeNoteType)}
            className="ss-input px-3 h-10 text-xs"
          >
            <option value="ALL">All Types</option>
            {NOTE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="ss-btn-primary w-full md:w-auto px-5 h-12 md:h-10 text-sm md:text-xs inline-flex items-center justify-center gap-2"
        >
          <Plus size={16} /> New Note / Formula
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 ss-card p-10 text-center text-sm text-[var(--text-muted)]">
            No notes yet. Save chapter-wise notes, formulas, mistakes, and link them to lectures.
          </div>
        ) : (
          filtered.map((note) => {
            const sub = snapshot.subjects.find((s) => s.id === note.subjectId);
            const ch = snapshot.chapters.find((c) => c.id === note.chapterId);
            return (
              <div key={note.id} className="ss-card p-4 flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="text-[10px] font-bold px-1.5 py-0.5 rounded text-white"
                      style={{ backgroundColor: sub?.color || '#2563EB' }}
                    >
                      {sub?.shortName || 'SUB'}
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                      {note.noteType}
                    </span>
                    {note.isPinned && <Pin size={12} className="text-amber-500" />}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      requestConfirm({
                        title: 'Delete Note?',
                        message: `Delete "${note.title}"?`,
                        confirmLabel: 'Delete',
                        danger: true,
                        onConfirm: async () => {
                          await deleteNote(note.id);
                          toast('Note deleted.', 'info');
                        },
                      })
                    }
                    className="p-1 text-[var(--text-muted)] hover:text-red-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <button type="button" onClick={() => openEdit(note)} className="text-left space-y-1 flex-1">
                  <h4 className="text-sm font-bold line-clamp-1">{note.title}</h4>
                  {ch && <div className="text-[11px] text-[var(--text-muted)]">{ch.title}</div>}
                  <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap line-clamp-4">
                    {note.content}
                  </p>
                </button>

                <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void sendToRevision(note)}
                    className="text-[11px] font-semibold text-blue-500 inline-flex items-center gap-1 hover:underline"
                  >
                    <RotateCw size={12} /> Schedule Revision
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveNote({ ...note, isPinned: !note.isPinned })}
                    className="text-[11px] font-medium text-[var(--text-muted)] hover:text-amber-500"
                  >
                    {note.isPinned ? 'Unpin' : 'Pin'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={(e) => void handleSave(e)} className="ss-card max-w-lg w-full p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">{editingId ? 'Edit Note' : 'Create Note'}</h3>
              <button type="button" onClick={() => setEditorOpen(false)} className="p-1 text-[var(--text-muted)]">
                <X size={18} />
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="Note / Formula Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="ss-input px-3 h-10 text-sm w-full"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setChapterId('');
                }}
                className="ss-input px-3 h-10 text-xs"
              >
                {snapshot.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                value={noteType}
                onChange={(e) => setNoteType(e.target.value as JeeNoteType)}
                className="ss-input px-3 h-10 text-xs"
              >
                {NOTE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={chapterId}
                onChange={(e) => setChapterId(e.target.value)}
                className="ss-input px-3 h-10 text-xs"
              >
                <option value="">Chapter (optional)</option>
                {snapshot.chapters
                  .filter((c) => c.subjectId === subjectId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
              </select>
              <select
                value={lectureId}
                onChange={(e) => setLectureId(e.target.value)}
                className="ss-input px-3 h-10 text-xs"
              >
                <option value="">Attach to Lecture (optional)</option>
                {snapshot.lectures
                  .filter((l) => l.subjectId === subjectId)
                  .map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title}
                    </option>
                  ))}
              </select>
            </div>

            <textarea
              required
              rows={6}
              placeholder="Write key concepts, derivations, formulas, or mistakes..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="ss-input p-3 text-xs w-full resize-none"
            />

            <div className="flex flex-wrap gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                />
                Pin to top
              </label>
              <label className="inline-flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={markedForRevision}
                  onChange={(e) => setMarkedForRevision(e.target.checked)}
                />
                Mark for Revision
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditorOpen(false)} className="ss-btn-secondary px-4 h-10 text-xs">
                Cancel
              </button>
              <button type="submit" className="ss-btn-primary px-5 h-10 text-xs">
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
