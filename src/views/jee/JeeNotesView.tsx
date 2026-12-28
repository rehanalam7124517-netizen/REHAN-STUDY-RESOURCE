import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Edit3,
  Eye,
  FileText,
  FlaskConical,
  Layers,
  PenLine,
  Pin,
  Plus,
  RotateCw,
  Search,
  Share2,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { SharedLibraryPanel } from '../../components/jee/SharedLibraryPanel';
import {
  NoteContentRenderer,
  toNotePreviewText,
} from '../../components/jee/NoteContentRenderer';
import { NoteReaderModal } from '../../components/jee/NoteReaderModal';
import { addDays, getTodayStr } from '../../data/jeeDefaults';
import { addRevisionTask, deleteNote, saveNote } from '../../services/jeeStore';
import { publishNoteToShared } from '../../services/sharedLibraryService';
import type { JeeNote, JeeNoteType, Subject } from '../../types/jee';

const NOTE_TYPES: JeeNoteType[] = ['NORMAL', 'IMPORTANT', 'FORMULA', 'MISTAKE', 'REVISION'];

const TYPE_META: Record<
  JeeNoteType,
  {
    label: string;
    shortLabel: string;
    color: string;
    hint: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }
> = {
  NORMAL: {
    label: 'Chapter Note',
    shortLabel: 'Normal',
    color: '#2563EB',
    hint: 'Clean theory & concepts',
    icon: FileText,
  },
  IMPORTANT: {
    label: 'Important',
    shortLabel: 'Important',
    color: '#D97706',
    hint: 'High-weightage key points',
    icon: Star,
  },
  FORMULA: {
    label: 'Formula Sheet',
    shortLabel: 'Formula',
    color: '#7C3AED',
    hint: 'Equations & quick results',
    icon: FlaskConical,
  },
  MISTAKE: {
    label: 'Mistake Note',
    shortLabel: 'Mistake',
    color: '#E11D48',
    hint: 'Traps & error fixes',
    icon: AlertTriangle,
  },
  REVISION: {
    label: 'Revision Note',
    shortLabel: 'Revision',
    color: '#0D9488',
    hint: 'Last-minute summary',
    icon: RotateCw,
  },
};

function getSubjectMotif(subject?: Subject): { symbol: string; kind: 'maths' | 'physics' | 'chem' } {
  const key = `${subject?.id || ''} ${subject?.name || ''}`.toLowerCase();
  if (key.includes('math')) return { symbol: '∑x', kind: 'maths' };
  if (key.includes('phys') && !key.includes('chem')) return { symbol: 'F=ma', kind: 'physics' };
  if (key.includes('inorganic')) return { symbol: 'sp³', kind: 'chem' };
  if (key.includes('organic')) return { symbol: 'C=C', kind: 'chem' };
  if (key.includes('physical')) return { symbol: 'ΔG', kind: 'chem' };
  return { symbol: 'N', kind: 'physics' };
}

function formatUpdatedShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

const SubjectWatermark: React.FC<{ kind: 'maths' | 'physics' | 'chem'; color: string; symbol: string }> = ({
  kind,
  color,
  symbol,
}) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 116 84"
    className="pointer-events-none select-none absolute -right-1 top-1 w-24 h-[70px] opacity-[0.14]"
  >
    {kind === 'physics' ? (
      <>
        <ellipse cx="78" cy="42" rx="28" ry="10" transform="rotate(-24 78 42)" fill="none" stroke={color} strokeWidth="1.5" />
        <ellipse cx="78" cy="42" rx="28" ry="10" transform="rotate(24 78 42)" fill="none" stroke={color} strokeWidth="1.3" strokeDasharray="3 3" />
        <circle cx="78" cy="42" r="3.5" fill={color} />
      </>
    ) : kind === 'maths' ? (
      <>
        <circle cx="64" cy="42" r="18" fill="none" stroke={color} strokeWidth="1.5" />
        <circle cx="88" cy="42" r="18" fill="none" stroke={color} strokeWidth="1.4" strokeDasharray="3 3" />
        <circle cx="76" cy="42" r="3" fill={color} />
      </>
    ) : (
      <>
        <polygon points="78,16 98,28 98,52 78,64 58,52 58,28" fill="none" stroke={color} strokeWidth="1.6" />
        <circle cx="78" cy="40" r="11" fill="none" stroke={color} strokeWidth="1.3" strokeDasharray="3 2.5" />
      </>
    )}
    <text x="6" y="24" fontSize="13" fontWeight="800" fill={color}>
      {symbol}
    </text>
  </svg>
);

export const JeeNotesView: React.FC = () => {
  const { user, snapshot, requestConfirm, toast } = useApp();
  const [viewMode, setViewMode] = useState<'MINE' | 'SHARED'>('MINE');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | JeeNoteType>('ALL');
  const [search, setSearch] = useState('');

  const [readingNoteId, setReadingNoteId] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'WRITE' | 'PREVIEW'>('WRITE');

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

  const countsBySubject = useMemo(() => {
    const map: Record<string, number> = {};
    for (const s of snapshot.subjects) map[s.id] = 0;
    for (const n of snapshot.notes) {
      map[n.subjectId] = (map[n.subjectId] || 0) + 1;
    }
    return map;
  }, [snapshot.subjects, snapshot.notes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = snapshot.notes.filter((n) => {
      if (subjectFilter !== 'ALL' && n.subjectId !== subjectFilter) return false;
      if (typeFilter !== 'ALL' && n.noteType !== typeFilter) return false;
      if (q) {
        const ch = snapshot.chapters.find((c) => c.id === n.chapterId)?.title || '';
        const sub = snapshot.subjects.find((s) => s.id === n.subjectId)?.name || '';
        if (!`${n.title} ${n.content} ${ch} ${sub}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    return [...list].sort(
      (a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || b.updatedAt.localeCompare(a.updatedAt)
    );
  }, [snapshot.notes, snapshot.chapters, snapshot.subjects, subjectFilter, typeFilter, search]);

  const readingNote = useMemo(
    () => (readingNoteId ? snapshot.notes.find((n) => n.id === readingNoteId) || null : null),
    [readingNoteId, snapshot.notes]
  );

  const openNew = (presetType?: JeeNoteType) => {
    setEditingId(undefined);
    setTitle('');
    setSubjectId(
      subjectFilter !== 'ALL'
        ? subjectFilter
        : snapshot.subjects[0]?.id || 'sub_physics'
    );
    setChapterId('');
    setLectureId('');
    setNoteType(presetType || (typeFilter !== 'ALL' ? typeFilter : 'NORMAL'));
    setContent('');
    setIsPinned(false);
    setMarkedForRevision(false);
    setSharePublicly(Boolean(user?.emailVerified));
    setEditorTab('WRITE');
    setEditorOpen(true);
  };

  const openEdit = (note: JeeNote) => {
    setReadingNoteId(null);
    setEditingId(note.id);
    setTitle(note.title);
    setSubjectId(note.subjectId);
    setChapterId(note.chapterId || '');
    setLectureId(note.lectureId || '');
    setNoteType(note.noteType);
    setContent(note.content);
    setIsPinned(note.isPinned);
    setMarkedForRevision(note.markedForRevision);
    setEditorTab('WRITE');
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

  const confirmDeleteNote = (note: JeeNote) => {
    requestConfirm({
      title: 'Delete Note?',
      message: `Delete "${note.title}"?`,
      confirmLabel: 'Delete',
      danger: true,
      onConfirm: async () => {
        await deleteNote(note.id);
        if (readingNoteId === note.id) setReadingNoteId(null);
        toast('Note deleted.', 'info');
      },
    });
  };

  const getShortSubjectLabel = (sub?: Subject): string => {
    const key = `${sub?.id || ''} ${sub?.name || ''}`.toLowerCase();
    if (key.includes('math')) return 'Maths';
    if (key.includes('physical')) return 'Physical';
    if (key.includes('inorganic')) return 'Inorganic';
    if (key.includes('organic')) return 'Organic';
    if (key.includes('phys')) return 'Physics';
    return sub?.shortName || 'Subject';
  };

  const pinnedCount = snapshot.notes.filter((n) => n.isPinned).length;
  const activeEditorSubject = snapshot.subjects.find((s) => s.id === subjectId);
  const editorAccent = activeEditorSubject?.color || TYPE_META[noteType].color;
  const hasFilters = subjectFilter !== 'ALL' || typeFilter !== 'ALL' || search.trim() !== '';

  return (
    <div className="space-y-4 w-full max-w-none">
      <PageBanner
        tone="emerald"
        icon={BookOpen}
        title="Study Notes"
        subtitle="Full-width neat chapter notes — formulas, tables, key callouts & instant revision."
        statValue={String(snapshot.notes.length)}
        statLabel="Notes"
        secondaryStatValue={String(pinnedCount)}
        secondaryStatLabel="Pinned"
      />

      {/* 2-Tab Segmented Control: Notes | Shared (matching Practice Sheets) */}
      <div className="ss-segment grid grid-cols-2 gap-1 w-full">
        <button
          type="button"
          onClick={() => setViewMode('MINE')}
          className={`ss-segment-btn w-full h-10 text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            viewMode === 'MINE' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <BookOpen size={15} /> Notes ({snapshot.notes.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('SHARED')}
          className={`ss-segment-btn w-full h-10 text-xs sm:text-[13px] font-bold inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            viewMode === 'SHARED' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <Users size={15} /> Shared
        </button>
      </div>

      {viewMode === 'SHARED' ? (
        <SharedLibraryPanel itemType="NOTE" />
      ) : (
        <div className="space-y-4 w-full">
          {/* Single-Row Professional Control Bar: Search + Subject ProSelect + Type ProSelect + New Note */}
          <div className="ss-card relative overflow-visible p-3 sm:p-3.5 w-full">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-2xl bg-gradient-to-r from-[#10B981] via-[#0D9488] to-[#2563EB]"
            />
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search chapter, formula, or subject..."
                  className="ss-input pl-9 pr-3.5 h-9.5 text-[13px] w-full rounded-xl"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 flex-wrap sm:flex-nowrap">
                <div className="flex-1 sm:flex-none sm:w-[218px] min-w-[140px]">
                  <ProSelect
                    value={subjectFilter}
                    onChange={setSubjectFilter}
                    ariaLabel="Select subject"
                    size="sm"
                    options={[
                      {
                        value: 'ALL',
                        label: 'All Subjects',
                        color: '#475569',
                        badge: snapshot.notes.length,
                        icon: Layers,
                      },
                      ...snapshot.subjects.map((s) => ({
                        value: s.id,
                        label: s.name,
                        color: s.color,
                        badge: countsBySubject[s.id] || 0,
                      })),
                    ]}
                  />
                </div>
                <div className="w-[142px] sm:w-[152px] shrink-0">
                  <ProSelect
                    value={typeFilter}
                    onChange={(v) => setTypeFilter(v as 'ALL' | JeeNoteType)}
                    ariaLabel="Filter note type"
                    size="sm"
                    align="right"
                    options={[
                      { value: 'ALL', label: 'All Types', color: '#475569', badge: snapshot.notes.length },
                      ...NOTE_TYPES.map((t) => ({
                        value: t,
                        label: TYPE_META[t].shortLabel,
                        color: TYPE_META[t].color,
                        badge: snapshot.notes.filter((n) => n.noteType === t).length,
                      })),
                    ]}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => openNew()}
                  className="ss-btn-primary h-9.5 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Plus size={14} strokeWidth={2.3} /> New Note
                </button>
              </div>
            </div>
          </div>

          {/* Notes Grid or Rich Empty State */}
          {filtered.length === 0 ? (
            <div className="space-y-4 w-full">
              <div className="ss-card relative overflow-hidden p-8 sm:p-10 text-center">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#10B981] via-[#0D9488] to-[#2563EB]"
                />
                <div className="max-w-lg mx-auto space-y-4">
                  {/* Illustrated Open Notebook Graphic */}
                  <svg viewBox="0 0 220 112" className="w-48 h-24 mx-auto" aria-hidden="true">
                    <defs>
                      <linearGradient id="nbAura" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#10B981" stopOpacity="0.18" />
                        <stop offset="50%" stopColor="#2563EB" stopOpacity="0.10" />
                        <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.14" />
                      </linearGradient>
                    </defs>
                    <ellipse cx="110" cy="60" rx="88" ry="42" fill="url(#nbAura)" />
                    {/* Left page */}
                    <path
                      d="M42 26 Q76 18 110 28 L110 92 Q76 82 42 90 Z"
                      fill="var(--surface-card)"
                      stroke="#0D9488"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Right page */}
                    <path
                      d="M178 26 Q144 18 110 28 L110 92 Q144 82 178 90 Z"
                      fill="var(--surface-card)"
                      stroke="#2563EB"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {/* Left page neat lines */}
                    <line x1="56" y1="40" x2="96" y2="43" stroke="#0D9488" strokeWidth="2.4" strokeLinecap="round" />
                    <line x1="56" y1="52" x2="98" y2="55" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="56" y1="62" x2="92" y2="65" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="56" y1="72" x2="88" y2="74" stroke="#10B981" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
                    {/* Right page formula box + lines */}
                    <rect x="124" y="37" width="40" height="16" rx="4" fill="#7C3AED" fillOpacity="0.14" stroke="#7C3AED" strokeWidth="1.4" />
                    <line x1="131" y1="45" x2="157" y2="45" stroke="#7C3AED" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="124" y1="63" x2="164" y2="60" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.8" strokeLinecap="round" />
                    <line x1="124" y1="73" x2="156" y2="70" stroke="#D97706" strokeOpacity="0.65" strokeWidth="1.8" strokeLinecap="round" />
                    {/* Decorative orbital & spark accents */}
                    <polygon points="28,36 37,41 37,51 28,56 19,51 19,41" fill="none" stroke="#DB2777" strokeWidth="1.5" opacity="0.65" />
                    <ellipse cx="194" cy="40" rx="14" ry="5" transform="rotate(-24 194 40)" fill="none" stroke="#2563EB" strokeWidth="1.4" opacity="0.6" />
                    <circle cx="194" cy="40" r="2.6" fill="#2563EB" opacity="0.85" />
                    <path d="M180 18 L182 23 L187 25 L182 27 L180 32 L178 27 L173 25 L178 23 Z" fill="#D97706" opacity="0.9" />
                    <circle cx="40" cy="18" r="2.5" fill="#10B981" opacity="0.7" />
                    <circle cx="186" cy="84" r="2.4" fill="#7C3AED" opacity="0.65" />
                  </svg>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-[19px] font-bold text-[var(--text-primary)]">
                      {hasFilters ? 'No matching notes found' : 'Notebook is ready for clean notes'}
                    </h3>
                    <p className="text-[13px] text-[var(--text-muted)] leading-relaxed">
                      {hasFilters
                        ? 'Try clearing your search or switching subject and type filters.'
                        : 'Organize neat chapter notes with headings, formula blocks, comparison tables, and key revision callouts across all 5 subjects.'}
                    </p>
                  </div>

                  <div className="flex items-center justify-center gap-2.5 pt-1 flex-wrap">
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setSubjectFilter('ALL');
                          setTypeFilter('ALL');
                          setSearch('');
                        }}
                        className="ss-btn-secondary h-9.5 px-4 text-xs whitespace-nowrap"
                      >
                        Reset Filters
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openNew()}
                      className="ss-btn-primary h-9.5 px-5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus size={14} strokeWidth={2.3} /> {hasFilters ? 'New Note' : 'Create First Note'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Clean 5-Format Quick Start Shelf when empty */}
              {!hasFilters && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 w-full">
                  {NOTE_TYPES.map((typeKey) => {
                    const meta = TYPE_META[typeKey];
                    const Icon = meta.icon;
                    return (
                      <button
                        key={typeKey}
                        type="button"
                        onClick={() => openNew(typeKey)}
                        className="ss-card ss-card-interactive p-4 text-left space-y-2 cursor-pointer"
                        style={{
                          background: `linear-gradient(155deg, color-mix(in srgb, ${meta.color} 7%, var(--surface-card)) 0%, var(--surface-card) 80%)`,
                          borderColor: `color-mix(in srgb, ${meta.color} 20%, var(--border-hairline))`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="w-8 h-8 rounded-lg flex items-center justify-center"
                            style={{
                              backgroundColor: `color-mix(in srgb, ${meta.color} 14%, transparent)`,
                              color: meta.color,
                            }}
                          >
                            <Icon size={15} />
                          </span>
                          <Plus size={13} className="text-[var(--text-muted)]" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="font-display text-[13.5px] font-bold text-[var(--text-primary)]">
                            {meta.label}
                          </div>
                          <div className="text-xs text-[var(--text-muted)]">
                            {meta.hint}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 w-full">
              {filtered.map((note, idx) => {
                const sub = snapshot.subjects.find((s) => s.id === note.subjectId);
                const ch = snapshot.chapters.find((c) => c.id === note.chapterId);
                const typeMeta = TYPE_META[note.noteType] || TYPE_META.NORMAL;
                const accent = sub?.color || typeMeta.color;
                const motif = getSubjectMotif(sub);
                const preview = toNotePreviewText(note.content);
                const updatedShort = formatUpdatedShort(note.updatedAt);
                const noteNum = String(idx + 1).padStart(2, '0');
                const subShortLabel = getShortSubjectLabel(sub);

                return (
                  <article
                    key={note.id}
                    className="ss-card ss-card-interactive relative overflow-hidden p-4 sm:p-5 space-y-3.5 text-left border-[1.5px] border-slate-300/90 dark:border-slate-600/80 flex flex-col justify-between"
                    style={{
                      background: `linear-gradient(145deg, color-mix(in srgb, ${accent} 11%, var(--surface-card)) 0%, var(--surface-card) 62%, color-mix(in srgb, ${typeMeta.color} 5%, var(--surface-card)) 100%)`,
                    }}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[4px]"
                      style={{
                        background: `linear-gradient(90deg, ${accent}, ${typeMeta.color})`,
                      }}
                    />
                    <SubjectWatermark kind={motif.kind} color={accent} symbol={motif.symbol} />

                    <div className="relative z-10 flex items-start gap-3">
                      <span
                        className="w-10 h-10 rounded-xl text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 shadow-md ring-2 ring-white/40 dark:ring-white/15 tabular-nums"
                        style={{
                          background: `linear-gradient(135deg, ${accent}, ${typeMeta.color})`,
                        }}
                      >
                        {noteNum}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {/* Subject Badge (matching Practice Sheets) */}
                            <span
                              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border"
                              style={{
                                color: accent,
                                backgroundColor: `color-mix(in srgb, ${accent} 12%, transparent)`,
                                borderColor: `color-mix(in srgb, ${accent} 35%, transparent)`,
                              }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: accent }}
                              />
                              {subShortLabel}
                            </span>

                            {/* Note Type Badge */}
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border"
                              style={{
                                color: typeMeta.color,
                                backgroundColor: `color-mix(in srgb, ${typeMeta.color} 11%, transparent)`,
                                borderColor: `color-mix(in srgb, ${typeMeta.color} 30%, transparent)`,
                              }}
                            >
                              {typeMeta.shortLabel}
                            </span>

                            {note.isPinned && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                                <Pin size={10} /> Pinned
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0 -mr-1">
                            <button
                              type="button"
                              onClick={() => openEdit(note)}
                              className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--text-primary)]"
                              aria-label="Edit note"
                              title="Edit note"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              disabled={!user}
                              onClick={() => void handleShareNote(note)}
                              className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--accent-text)] disabled:opacity-40"
                              aria-label="Share note with all users"
                              title={user ? 'Share with all users' : 'Sign in to share'}
                            >
                              <Share2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => confirmDeleteNote(note)}
                              className="ss-icon-btn w-7 h-7 flex items-center justify-center hover:text-[var(--tone-danger)]"
                              aria-label="Delete note"
                              title="Delete note"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setReadingNoteId(note.id)}
                          className="text-left space-y-1 w-full cursor-pointer group"
                        >
                          <h4 className="font-display text-[15.5px] font-extrabold leading-snug pr-4 group-hover:underline decoration-1 underline-offset-2">
                            {note.title}
                          </h4>
                          {ch && (
                            <div className="text-[11.5px] font-semibold text-[var(--text-muted)] truncate">
                              {ch.title}
                            </div>
                          )}
                          <p className="text-xs text-[var(--text-muted)] line-clamp-2 pr-2 leading-relaxed">
                            {preview}
                          </p>
                        </button>
                      </div>
                    </div>

                    <div className="relative z-10 flex items-center justify-between pt-2.5 border-t border-[var(--border-hairline)] gap-2">
                      <div className="flex items-center gap-2.5 text-[11px] font-medium text-[var(--text-muted)] min-w-0">
                        {updatedShort && <span className="tabular-nums shrink-0">{updatedShort}</span>}
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => void sendToRevision(note)}
                          className="font-semibold text-[var(--accent-text)] inline-flex items-center gap-1 hover:underline whitespace-nowrap"
                        >
                          <RotateCw size={11} /> Revise
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveNote({ ...note, isPinned: !note.isPinned })}
                          className="hover:text-[var(--tone-warning)] transition-colors whitespace-nowrap"
                        >
                          {note.isPinned ? 'Unpin' : 'Pin'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReadingNoteId(note.id)}
                        className="ss-btn-primary h-8 px-3.5 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                      >
                        Read <ArrowRight size={13} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Formatted Full-Width Note Reader */}
          {readingNote && (
            <NoteReaderModal
              note={readingNote}
              subject={snapshot.subjects.find((s) => s.id === readingNote.subjectId)}
              chapterTitle={snapshot.chapters.find((c) => c.id === readingNote.chapterId)?.title}
              lectureTitle={snapshot.lectures.find((l) => l.id === readingNote.lectureId)?.title}
              typeColor={TYPE_META[readingNote.noteType].color}
              canShare={Boolean(user)}
              onClose={() => setReadingNoteId(null)}
              onEdit={openEdit}
              onTogglePin={(n) => void saveNote({ ...n, isPinned: !n.isPinned })}
              onScheduleRevision={(n) => void sendToRevision(n)}
              onShare={(n) => void handleShareNote(n)}
              onDelete={confirmDeleteNote}
            />
          )}

          {/* Upgraded Note Editor with Live Formatted Preview */}
          {editorOpen && (
            <div
              className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-3 sm:p-5"
              onClick={() => setEditorOpen(false)}
            >
              <form
                onSubmit={(e) => void handleSave(e)}
                onClick={(e) => e.stopPropagation()}
                className="ss-card ss-modal-enter relative overflow-visible max-w-2xl w-full max-h-[92vh] flex flex-col p-5 sm:p-6 space-y-4 shadow-2xl"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit]"
                  style={{
                    background: `linear-gradient(90deg, ${editorAccent}, ${TYPE_META[noteType].color})`,
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <h3 className="font-display text-lg font-bold">
                      {editingId ? 'Edit Note' : 'Create Note'}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)]">
                      Supports # Headings, **bold**, `formulas`, ==highlights==, &gt; callouts, and | tables |.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="ss-icon-btn w-8.5 h-8.5 flex items-center justify-center shrink-0"
                    aria-label="Close"
                  >
                    <X size={17} />
                  </button>
                </div>

                <input
                  type="text"
                  required
                  placeholder="Chapter or topic title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="ss-input px-3.5 h-10 text-sm font-medium w-full"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <ProSelect
                    value={subjectId}
                    onChange={(val) => {
                      setSubjectId(val);
                      setChapterId('');
                      setLectureId('');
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
                      label: TYPE_META[t].label,
                      color: TYPE_META[t].color,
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

                {/* Write / Live Preview Switch */}
                <div className="space-y-2 flex-1 min-h-0 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <div className="ss-segment inline-grid grid-cols-2 gap-1 p-0.5">
                      <button
                        type="button"
                        onClick={() => setEditorTab('WRITE')}
                        className={`ss-segment-btn h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                          editorTab === 'WRITE' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        <PenLine size={12.5} /> Write
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorTab('PREVIEW')}
                        className={`ss-segment-btn h-8 px-3 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                          editorTab === 'PREVIEW' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        <Eye size={12.5} /> Preview
                      </button>
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {content.trim().split(/\s+/).filter(Boolean).length} words
                    </span>
                  </div>

                  {editorTab === 'WRITE' ? (
                    <textarea
                      required
                      rows={9}
                      placeholder={'# Key Concept\nWrite crisp notes here...\n\n```Formula\nF = ma\n```\n\n> Important trap or exception to remember'}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="ss-input p-3.5 text-sm leading-relaxed w-full flex-1 min-h-[190px] max-h-[38vh] resize-y font-sans"
                    />
                  ) : (
                    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]/60 p-4 sm:p-5 overflow-y-auto min-h-[190px] max-h-[38vh]">
                      <NoteContentRenderer content={content} accentColor={editorAccent} />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-5 text-xs text-[var(--text-secondary)]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={(e) => setIsPinned(e.target.checked)}
                      className="accent-[var(--accent-primary)]"
                    />
                    Pin to top
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={markedForRevision}
                      onChange={(e) => setMarkedForRevision(e.target.checked)}
                      className="accent-[var(--accent-primary)]"
                    />
                    Mark for Revision
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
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
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="ss-btn-secondary h-10 text-xs"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="ss-btn-primary h-10 text-xs">
                    {editingId ? 'Update Note' : 'Save Note'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
