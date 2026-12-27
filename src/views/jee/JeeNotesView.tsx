import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Pin,
  Plus,
  RotateCw,
  Search,
  Share2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { SharedLibraryPanel } from '../../components/jee/SharedLibraryPanel';
import { addDays, getTodayStr } from '../../data/jeeDefaults';
import { addRevisionTask, deleteNote, saveNote } from '../../services/jeeStore';
import { publishNoteToShared } from '../../services/sharedLibraryService';
import type { JeeNote, JeeNoteType } from '../../types/jee';

const NOTE_TYPES: JeeNoteType[] = ['NORMAL', 'IMPORTANT', 'FORMULA', 'MISTAKE', 'REVISION'];

export const JeeNotesView: React.FC = () => {
  const { user, snapshot, requestConfirm, toast } = useApp();
  const [viewMode, setViewMode] = useState<'MINE' | 'SHARED'>('MINE');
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
  const [sharePublicly, setSharePublicly] = useState(Boolean(user?.emailVerified));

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
    setSharePublicly(Boolean(user?.emailVerified));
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
    let sharedOk = false;
    if (sharePublicly && user?.emailVerified) {
      try {
        const chTitle = snapshot.chapters.find((c) => c.id === saved.chapterId)?.title;
        await publishNoteToShared(saved, chTitle);
        sharedOk = true;
      } catch {
        // Non-blocking: private note is already saved
      }
    }
    setEditorOpen(false);
    toast(
      editingId
        ? `Note updated${sharedOk ? ' · Shared with all users!' : '.'}`
        : `Note saved${sharedOk ? ' · Shared with all users!' : '.'}`,
      'success'
    );
  };

  const handleShareNote = async (note: JeeNote) => {
    try {
      const chTitle = snapshot.chapters.find((c) => c.id === note.chapterId)?.title;
      await publishNoteToShared(note, chTitle);
      toast('Note shared with all users!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not share note.', 'error');
    }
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

  const pinnedCount = snapshot.notes.filter((n) => n.isPinned).length;
  const typeColors: Record<JeeNoteType, string> = {
    NORMAL: '#2563EB',
    IMPORTANT: '#D97706',
    FORMULA: '#7C3AED',
    MISTAKE: '#E11D48',
    REVISION: '#0D9488',
  };

  return (
    <div className="space-y-5">
      <PageBanner
        tone="emerald"
        icon={BookOpen}
        title="Study Notes"
        subtitle="Capture key concepts, formulas, and mistake logs with instant revision scheduling."
        statValue={String(snapshot.notes.length)}
        statLabel="Notes"
        secondaryStatValue={String(pinnedCount)}
        secondaryStatLabel="Pinned"
      />
      <div className="ss-segment grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setViewMode('MINE')}
          className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'MINE' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <BookOpen size={14} /> My Notes ({snapshot.notes.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('SHARED')}
          className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'SHARED' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <Users size={14} /> Shared Library
        </button>
      </div>

      {viewMode === 'SHARED' ? (
        <SharedLibraryPanel itemType="NOTE" />
      ) : (
        <>
      <div className="ss-card relative overflow-visible p-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#10B981] via-[#0D9488] to-[#2563EB]"
        />
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes or formulas..."
            className="ss-input pl-9 pr-3.5 h-10 text-[13px] w-full"
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-[1.2fr_1fr_auto] gap-2 w-full lg:w-auto lg:flex-1 lg:max-w-xl">
          <ProSelect
            value={subjectFilter}
            onChange={setSubjectFilter}
            ariaLabel="Filter subject"
            options={[
              { value: 'ALL', label: 'All Subjects', badge: snapshot.notes.length },
              ...snapshot.subjects.map((s) => ({
                value: s.id,
                label: s.name,
                color: s.color,
                badge: snapshot.notes.filter((n) => n.subjectId === s.id).length,
              })),
            ]}
          />
          <ProSelect
            value={typeFilter}
            onChange={(v) => setTypeFilter(v as 'ALL' | JeeNoteType)}
            ariaLabel="Filter note type"
            options={[
              { value: 'ALL', label: 'All Types' },
              ...NOTE_TYPES.map((t) => ({
                value: t,
                label: t.charAt(0) + t.slice(1).toLowerCase(),
                color: typeColors[t],
              })),
            ]}
          />

          <button
            type="button"
            onClick={openNew}
            className="ss-btn-primary h-9 px-3 text-[12px] w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Plus size={14} strokeWidth={2.2} className="shrink-0" /> <span className="truncate">New Note</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="md:col-span-2 lg:col-span-3 ss-card p-10 text-center space-y-2 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#10B981] via-[#0D9488] to-[#2563EB] opacity-80"
            />
            <svg viewBox="0 0 120 74" className="w-24 h-16 mx-auto opacity-90" aria-hidden="true">
              <defs>
                <linearGradient id="notesEmptyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#0D9488" stopOpacity="0.1" />
                </linearGradient>
              </defs>
              <ellipse cx="60" cy="40" rx="44" ry="26" fill="url(#notesEmptyGrad)" />
              <rect x="38" y="16" width="44" height="44" rx="8" fill="none" stroke="#10B981" strokeWidth="2.2" />
              <line x1="48" y1="29" x2="72" y2="29" stroke="#10B981" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
              <line x1="48" y1="38" x2="68" y2="38" stroke="#0D9488" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
              <line x1="48" y1="47" x2="62" y2="47" stroke="#14B8A6" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
              <path d="M92 18 L94 23 L99 25 L94 27 L92 32 L90 27 L85 25 L90 23 Z" fill="#F59E0B" />
              <circle cx="28" cy="24" r="3" fill="#3B82F6" opacity="0.65" />
              <circle cx="24" cy="48" r="2.2" fill="#EC4899" opacity="0.6" />
              <circle cx="96" cy="50" r="2.6" fill="#7C3AED" opacity="0.6" />
            </svg>
            <p className="font-display text-sm font-semibold">No notes saved yet</p>
            <p className="text-xs text-[var(--text-muted)]">
              Capture chapter notes, key formulas, and mistakes to revise later.
            </p>
          </div>
        ) : (
          filtered.map((note) => {
            const sub = snapshot.subjects.find((s) => s.id === note.subjectId);
            const ch = snapshot.chapters.find((c) => c.id === note.chapterId);
            const noteColor = typeColors[note.noteType] || '#2563EB';
            return (
              <div
                key={note.id}
                className="ss-card ss-card-interactive relative overflow-hidden p-5 flex flex-col gap-3"
                style={{
                  background: `linear-gradient(155deg, color-mix(in srgb, ${noteColor} 10%, var(--surface-card)) 0%, var(--surface-card) 70%)`,
                  borderColor: `color-mix(in srgb, ${noteColor} 22%, transparent)`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
                  style={{
                    background: `linear-gradient(90deg, ${noteColor}, color-mix(in srgb, ${noteColor} 45%, #2563EB), transparent)`,
                  }}
                />
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: sub?.color || '#1D4ED8' }}
                      />
                      {sub?.shortName || 'SUB'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{note.noteType.charAt(0) + note.noteType.slice(1).toLowerCase()}</span>
                    {note.isPinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <Pin size={12} className="text-[var(--tone-warning)]" />
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={!user}
                      onClick={() => void handleShareNote(note)}
                      className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--accent-text)] disabled:opacity-40"
                      aria-label="Share note with all users"
                      title={user ? 'Share with all users' : 'Sign in to share'}
                    >
                      <Share2 size={13.5} />
                    </button>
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
                      className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--tone-danger)]"
                      aria-label="Delete note"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <button type="button" onClick={() => openEdit(note)} className="text-left space-y-1.5 flex-1">
                  <h4 className="font-display text-[15px] font-semibold line-clamp-1">{note.title}</h4>
                  {ch && <div className="text-xs text-[var(--text-muted)]">{ch.title}</div>}
                  <p className="text-[13px] text-[var(--text-secondary)] whitespace-pre-wrap line-clamp-4 leading-relaxed">
                    {note.content}
                  </p>
                </button>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => void sendToRevision(note)}
                    className="text-xs font-semibold text-[var(--accent-text)] inline-flex items-center gap-1.5 hover:underline"
                  >
                    <RotateCw size={12} /> Schedule Revision
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveNote({ ...note, isPinned: !note.isPinned })}
                    className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--tone-warning)] transition-colors"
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
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditorOpen(false)}
        >
          <form
            onSubmit={(e) => void handleSave(e)}
            onClick={(e) => e.stopPropagation()}
            className="ss-card ss-modal-enter relative overflow-visible max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#10B981] via-[#0D9488] to-[#2563EB]"
            />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">
                {editingId ? 'Edit Note' : 'Create Note'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="ss-icon-btn w-8 h-8 flex items-center justify-center"
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>

            <input
              type="text"
              required
              placeholder="Note / Formula Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="ss-input px-3.5 h-10 text-sm w-full"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <ProSelect
                value={subjectId}
                onChange={(val) => {
                  setSubjectId(val);
                  setChapterId('');
                }}
                ariaLabel="Subject"
                size="md"
                options={snapshot.subjects.map((s) => ({
                  value: s.id,
                  label: s.name,
                  color: s.color,
                }))}
              />
              <ProSelect
                value={noteType}
                onChange={(v) => setNoteType(v as JeeNoteType)}
                ariaLabel="Note type"
                size="md"
                options={NOTE_TYPES.map((t) => ({
                  value: t,
                  label: t.charAt(0) + t.slice(1).toLowerCase(),
                  color: typeColors[t],
                }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <ProSelect
                value={chapterId}
                onChange={setChapterId}
                ariaLabel="Chapter"
                size="md"
                options={[
                  { value: '', label: 'Chapter (optional)' },
                  ...snapshot.chapters
                    .filter((c) => c.subjectId === subjectId)
                    .map((c) => ({
                      value: c.id,
                      label: c.title,
                    })),
                ]}
              />
              <ProSelect
                value={lectureId}
                onChange={setLectureId}
                ariaLabel="Attach lecture"
                size="md"
                options={[
                  { value: '', label: 'Attach Lecture (opt)' },
                  ...snapshot.lectures
                    .filter((l) => l.subjectId === subjectId)
                    .map((l) => ({
                      value: l.id,
                      label: l.title,
                    })),
                ]}
              />
            </div>

            <textarea
              required
              rows={6}
              placeholder="Write key concepts, derivations, formulas, or mistakes..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="ss-input p-3.5 text-sm w-full resize-none"
            />

            <div className="flex flex-wrap gap-5 text-xs text-[var(--text-secondary)]">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                Pin to top
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={markedForRevision}
                  onChange={(e) => setMarkedForRevision(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                Mark for Revision
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={sharePublicly}
                  disabled={!user?.emailVerified}
                  onChange={(e) => setSharePublicly(e.target.checked)}
                  className="accent-[var(--accent-primary)] disabled:opacity-40"
                />
                Share with all users
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button type="button" onClick={() => setEditorOpen(false)} className="ss-btn-secondary h-10 text-xs">
                Cancel
              </button>
              <button type="submit" className="ss-btn-primary h-10 text-xs">
                Save Note
              </button>
            </div>
          </form>
        </div>
      )}
        </>
      )}
    </div>
  );
};
