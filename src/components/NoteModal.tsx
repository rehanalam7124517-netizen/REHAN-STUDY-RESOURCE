import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import type { NoteItem, NoteType } from '../types';

interface NoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    title: string;
    subject: string;
    chapter: string;
    noteType: NoteType;
    content: string;
  }) => void;
  noteToEdit: NoteItem | null;
  availableSubjects: string[];
}

export const NoteModal: React.FC<NoteModalProps> = ({
  isOpen,
  onClose,
  onSave,
  noteToEdit,
  availableSubjects,
}) => {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState(availableSubjects[0] || 'PHYSICS');
  const [chapter, setChapter] = useState('');
  const [noteType, setNoteType] = useState<NoteType>('NORMAL');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (noteToEdit) {
      setTitle(noteToEdit.title);
      setSubject(noteToEdit.subject);
      setChapter(noteToEdit.chapter);
      setNoteType(noteToEdit.noteType);
      setContent(noteToEdit.content);
    } else {
      setTitle('');
      setSubject(availableSubjects[0] || 'PHYSICS');
      setChapter('');
      setNoteType('NORMAL');
      setContent('');
    }
  }, [noteToEdit, isOpen, availableSubjects]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave({
      title: title.trim(),
      subject: subject.toUpperCase(),
      chapter: chapter.trim(),
      noteType,
      content: content.trim(),
    });
    onClose();
  };

  const noteTypes: Array<{ id: NoteType; label: string }> = [
    { id: 'NORMAL', label: 'Note' },
    { id: 'IMPORTANT', label: 'Important' },
    { id: 'FORMULA', label: 'Formula' },
    { id: 'MISTAKE', label: 'Mistake' },
    { id: 'REVISION', label: 'Revision' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/35 backdrop-blur-xs">
      <div className="bg-white w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6]" />
        </div>

        <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-[#007AFF]">Mistake & Formula Register</p>
            <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
              {noteToEdit ? 'Edit Note' : 'New Note'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#636366]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 overflow-y-auto">
          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1.5">
              Category
            </label>
            <div className="flex flex-wrap gap-1.5">
              {noteTypes.map((type) => (
                <button
                  type="button"
                  key={type.id}
                  onClick={() => setNoteType(type.id)}
                  className={`px-3 min-h-[34px] rounded-full text-[12px] font-semibold transition-all ${
                    noteType === type.id
                      ? 'bg-[#007AFF] text-white'
                      : 'bg-[#F2F2F7] text-[#636366] hover:bg-[#E5E5EA]'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sign Convention Trap in Ray Optics"
              className="apple-input w-full min-h-[40px] px-3 text-[14px] font-medium"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Subject
              </label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="apple-input w-full min-h-[40px] px-3 text-[13px] font-medium"
              >
                {availableSubjects.map((s) => (
                  <option key={s} value={s} className="bg-white">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Chapter
              </label>
              <input
                type="text"
                value={chapter}
                onChange={(e) => setChapter(e.target.value)}
                placeholder="e.g. Optics"
                className="apple-input w-full min-h-[40px] px-3 text-[13px]"
              />
            </div>
          </div>

          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1">
              Details / Formula / Correct Concept
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the exact trap, formula, or key takeaway..."
              className="apple-input w-full px-3 py-2.5 text-[14px] placeholder:text-[#AEAEB2]"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
          >
            <Check className="w-4 h-4" />
            <span>{noteToEdit ? 'Update Note' : 'Save Note'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
