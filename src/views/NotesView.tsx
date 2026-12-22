import React, { useState, useEffect } from 'react';
import { Plus, Search, BookOpen, Layers } from 'lucide-react';
import type { BacklogItem, BacklogPriority, NoteItem, NoteType, StudentId, StudentProfile } from '../types';
import { NoteCard } from '../components/NoteCard';
import { NoteModal } from '../components/NoteModal';
import { BacklogCard } from '../components/BacklogCard';
import { BacklogModal } from '../components/BacklogModal';
import {
  getNotes,
  addNote,
  updateNote,
  deleteNote,
  togglePinNote,
} from '../services/notesService';
import {
  getBacklogItems,
  addBacklogItem,
  updateBacklogItem,
  deleteBacklogItem,
  incrementBacklogHours,
  toggleCompleteBacklog,
} from '../services/backlogService';

interface NotesViewProps {
  activeStudent: StudentId;
  profile: StudentProfile;
}

export const NotesView: React.FC<NotesViewProps> = ({ activeStudent, profile }) => {
  const [subSection, setSubSection] = useState<'notes' | 'backlog'>('notes');

  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [searchNotes, setSearchNotes] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteToEdit, setNoteToEdit] = useState<NoteItem | null>(null);

  const [backlogItems, setBacklogItems] = useState<BacklogItem[]>([]);
  const [searchBacklog, setSearchBacklog] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('ALL');
  const [isBacklogModalOpen, setIsBacklogModalOpen] = useState(false);
  const [backlogToEdit, setBacklogToEdit] = useState<BacklogItem | null>(null);

  useEffect(() => {
    loadAll();
  }, [activeStudent]);

  const loadAll = async () => {
    const [fetchedNotes, fetchedBacklogs] = await Promise.all([
      getNotes(activeStudent),
      getBacklogItems(activeStudent),
    ]);
    setNotes(fetchedNotes);
    setBacklogItems(fetchedBacklogs);
  };

  const handleSaveNote = async (data: {
    title: string;
    subject: string;
    chapter: string;
    noteType: NoteType;
    content: string;
  }) => {
    if (noteToEdit) {
      await updateNote(activeStudent, { ...noteToEdit, ...data });
    } else {
      await addNote(activeStudent, data);
    }
    await loadAll();
  };

  const handleDeleteNote = async (id: string) => {
    await deleteNote(activeStudent, id);
    await loadAll();
  };

  const handleTogglePin = async (id: string) => {
    await togglePinNote(activeStudent, id);
    await loadAll();
  };

  const handleSaveBacklog = async (data: {
    subject: string;
    chapter: string;
    totalLectureHours: number;
    completedHours: number;
    priority: BacklogPriority;
  }) => {
    if (backlogToEdit) {
      await updateBacklogItem(activeStudent, { ...backlogToEdit, ...data });
    } else {
      await addBacklogItem(activeStudent, data);
    }
    await loadAll();
  };

  const handleDeleteBacklog = async (id: string) => {
    await deleteBacklogItem(activeStudent, id);
    await loadAll();
  };

  const handleIncrementBacklogHour = async (id: string) => {
    await incrementBacklogHours(activeStudent, id, 1);
    await loadAll();
  };

  const handleToggleCompleteBacklog = async (id: string) => {
    await toggleCompleteBacklog(activeStudent, id);
    await loadAll();
  };

  const filteredNotes = notes.filter((n) => {
    const matchSearch =
      n.title.toLowerCase().includes(searchNotes.toLowerCase()) ||
      n.content.toLowerCase().includes(searchNotes.toLowerCase()) ||
      n.chapter.toLowerCase().includes(searchNotes.toLowerCase()) ||
      n.subject.toLowerCase().includes(searchNotes.toLowerCase());
    const matchType = filterType === 'ALL' || n.noteType === filterType;
    return matchSearch && matchType;
  });

  const filteredBacklogs = backlogItems.filter((b) => {
    const matchSearch =
      b.chapter.toLowerCase().includes(searchBacklog.toLowerCase()) ||
      b.subject.toLowerCase().includes(searchBacklog.toLowerCase());
    const matchPriority = filterPriority === 'ALL' || b.priority === filterPriority;
    return matchSearch && matchPriority;
  });

  return (
    <div className="space-y-4">
      {/* iOS Segmented Control */}
      <div className="p-[3px] bg-[#767680]/[0.12] rounded-[14px] grid grid-cols-2 gap-[3px]">
        <button
          onClick={() => setSubSection('notes')}
          className={`min-h-[40px] px-3 rounded-[11px] transition-all flex items-center justify-center gap-1.5 text-[13px] font-semibold whitespace-nowrap ${
            subSection === 'notes'
              ? 'bg-white text-[#1C1C1E] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
              : 'text-[#636366] hover:text-[#1C1C1E]'
          }`}
        >
          <BookOpen className="w-4 h-4" />
          <span>Mistake Book ({notes.length})</span>
        </button>

        <button
          onClick={() => setSubSection('backlog')}
          className={`min-h-[40px] px-3 rounded-[11px] transition-all flex items-center justify-center gap-1.5 text-[13px] font-semibold whitespace-nowrap ${
            subSection === 'backlog'
              ? 'bg-white text-[#1C1C1E] shadow-[0_1px_3px_rgba(0,0,0,0.08)]'
              : 'text-[#636366] hover:text-[#1C1C1E]'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Backlog ({backlogItems.length})</span>
        </button>
      </div>

      {subSection === 'notes' && (
        <div className="space-y-4">
          <section className="apple-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
                  Mistakes & Formulas
                </h3>
                <p className="text-[13px] text-[#8E8E93] mt-0.5">
                  Exam traps, key formulas, and revision cards
                </p>
              </div>

              <button
                onClick={() => {
                  setNoteToEdit(null);
                  setIsNoteModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Note</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchNotes}
                onChange={(e) => setSearchNotes(e.target.value)}
                placeholder="Search notes, formulas, topics..."
                className="apple-input w-full min-h-[42px] pl-10 pr-3.5 text-[14px] placeholder:text-[#8E8E93]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'IMPORTANT', label: 'Important' },
                { id: 'FORMULA', label: 'Formula' },
                { id: 'MISTAKE', label: 'Mistake' },
                { id: 'REVISION', label: 'Revision' },
                { id: 'NORMAL', label: 'Note' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFilterType(t.id)}
                  className={`px-3.5 min-h-[34px] rounded-full text-[12px] font-semibold whitespace-nowrap transition-colors ${
                    filterType === t.id
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-[#F2F2F7] text-[#636366] hover:bg-[#E5E5EA]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredNotes.length === 0 ? (
              <div className="apple-card p-8 text-center md:col-span-2">
                <BookOpen className="w-6 h-6 text-[#8E8E93] mx-auto mb-2 stroke-[1.6]" />
                <p className="text-[15px] font-semibold text-[#1C1C1E]">
                  No notes recorded yet
                </p>
                <p className="text-[13px] text-[#8E8E93] mt-1">
                  Save exam traps, key formulas, and test mistakes for fast revision.
                </p>
                <button
                  onClick={() => {
                    setNoteToEdit(null);
                    setIsNoteModalOpen(true);
                  }}
                  className="mt-4 px-4 min-h-[38px] rounded-full bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/15 text-[13px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Note</span>
                </button>
              </div>
            ) : (
              filteredNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  onEdit={() => {
                    setNoteToEdit(note);
                    setIsNoteModalOpen(true);
                  }}
                  onDelete={() => handleDeleteNote(note.id)}
                  onTogglePin={() => handleTogglePin(note.id)}
                />
              ))
            )}
          </div>
        </div>
      )}

      {subSection === 'backlog' && (
        <div className="space-y-4">
          <section className="apple-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
                  Syllabus Backlog
                </h3>
                <p className="text-[13px] text-[#8E8E93] mt-0.5">
                  Track pending lectures and clear them step by step
                </p>
              </div>

              <button
                onClick={() => {
                  setBacklogToEdit(null);
                  setIsBacklogModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Backlog</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#8E8E93] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchBacklog}
                onChange={(e) => setSearchBacklog(e.target.value)}
                placeholder="Search backlog chapters..."
                className="apple-input w-full min-h-[42px] pl-10 pr-3.5 text-[14px] placeholder:text-[#8E8E93]"
              />
            </div>

            <div className="p-[3px] bg-[#767680]/[0.12] rounded-[12px] grid grid-cols-4 gap-[3px]">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'HIGH', label: 'High' },
                { id: 'MEDIUM', label: 'Medium' },
                { id: 'LOW', label: 'Low' },
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setFilterPriority(p.id)}
                  className={`min-h-[34px] px-2 rounded-[9px] text-[12px] font-semibold whitespace-nowrap transition-all ${
                    filterPriority === p.id
                      ? 'bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                      : 'text-[#636366] hover:text-[#1C1C1E]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {filteredBacklogs.length === 0 ? (
              <div className="apple-card p-8 text-center md:col-span-2">
                <Layers className="w-6 h-6 text-[#8E8E93] mx-auto mb-2 stroke-[1.6]" />
                <p className="text-[15px] font-semibold text-[#1C1C1E]">
                  No backlog recorded
                </p>
                <p className="text-[13px] text-[#8E8E93] mt-1">
                  Add pending lectures and log hours as you catch up.
                </p>
                <button
                  onClick={() => {
                    setBacklogToEdit(null);
                    setIsBacklogModalOpen(true);
                  }}
                  className="mt-4 px-4 min-h-[38px] rounded-full bg-[#007AFF]/10 text-[#007AFF] hover:bg-[#007AFF]/15 text-[13px] font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add First Backlog</span>
                </button>
              </div>
            ) : (
              filteredBacklogs.map((item) => (
                <BacklogCard
                  key={item.id}
                  item={item}
                  onIncrementHour={() => handleIncrementBacklogHour(item.id)}
                  onToggleComplete={() => handleToggleCompleteBacklog(item.id)}
                  onEdit={() => {
                    setBacklogToEdit(item);
                    setIsBacklogModalOpen(true);
                  }}
                  onDelete={() => handleDeleteBacklog(item.id)}
                />
              ))
            )}
          </div>
        </div>
      )}

      <NoteModal
        isOpen={isNoteModalOpen}
        onClose={() => setIsNoteModalOpen(false)}
        onSave={handleSaveNote}
        noteToEdit={noteToEdit}
        availableSubjects={profile.subjects}
      />

      <BacklogModal
        isOpen={isBacklogModalOpen}
        onClose={() => setIsBacklogModalOpen(false)}
        onSave={handleSaveBacklog}
        itemToEdit={backlogToEdit}
        availableSubjects={profile.subjects}
      />
    </div>
  );
};
