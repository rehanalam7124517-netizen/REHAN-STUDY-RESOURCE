import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import type { BacklogItem, BacklogPriority } from '../types';

interface BacklogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: {
    subject: string;
    chapter: string;
    totalLectureHours: number;
    completedHours: number;
    priority: BacklogPriority;
  }) => void;
  itemToEdit: BacklogItem | null;
  availableSubjects: string[];
}

export const BacklogModal: React.FC<BacklogModalProps> = ({
  isOpen,
  onClose,
  onSave,
  itemToEdit,
  availableSubjects,
}) => {
  const [subject, setSubject] = useState(availableSubjects[0] || 'PHYSICS');
  const [chapter, setChapter] = useState('');
  const [totalLectureHours, setTotalLectureHours] = useState<string>('6');
  const [completedHours, setCompletedHours] = useState<string>('0');
  const [priority, setPriority] = useState<BacklogPriority>('HIGH');

  useEffect(() => {
    if (itemToEdit) {
      setSubject(itemToEdit.subject);
      setChapter(itemToEdit.chapter);
      setTotalLectureHours(String(itemToEdit.totalLectureHours));
      setCompletedHours(String(itemToEdit.completedHours));
      setPriority(itemToEdit.priority);
    } else {
      setSubject(availableSubjects[0] || 'PHYSICS');
      setChapter('');
      setTotalLectureHours('6');
      setCompletedHours('0');
      setPriority('HIGH');
    }
  }, [itemToEdit, isOpen, availableSubjects]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chapter.trim()) return;

    onSave({
      subject: subject.toUpperCase(),
      chapter: chapter.trim(),
      totalLectureHours: Math.max(0.5, parseFloat(totalLectureHours) || 1),
      completedHours: Math.max(0, parseFloat(completedHours) || 0),
      priority,
    });
    onClose();
  };

  const priorities: Array<{ id: BacklogPriority; label: string }> = [
    { id: 'HIGH', label: 'High' },
    { id: 'MEDIUM', label: 'Medium' },
    { id: 'LOW', label: 'Low' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/35 backdrop-blur-xs">
      <div className="bg-white w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] shadow-2xl overflow-hidden">
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6]" />
        </div>

        <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-[#007AFF]">Syllabus Catch-Up</p>
            <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
              {itemToEdit ? 'Edit Backlog' : 'Add Backlog'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#636366]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1.5">
              Priority
            </label>
            <div className="p-[3px] bg-[#767680]/[0.12] rounded-[12px] grid grid-cols-3 gap-[3px]">
              {priorities.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setPriority(p.id)}
                  className={`min-h-[34px] rounded-[9px] text-[13px] font-semibold transition-all ${
                    priority === p.id
                      ? p.id === 'HIGH'
                        ? 'bg-[#FF3B30] text-white shadow-2xs'
                        : p.id === 'MEDIUM'
                        ? 'bg-[#FF9500] text-white shadow-2xs'
                        : 'bg-[#007AFF] text-white shadow-2xs'
                      : 'text-[#636366]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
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
                placeholder="e.g. Rotational Motion"
                className="apple-input w-full min-h-[40px] px-3 text-[13px]"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Total Hours Needed
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={totalLectureHours}
                onChange={(e) => setTotalLectureHours(e.target.value)}
                className="apple-input w-full min-h-[40px] px-3 text-[14px] font-semibold tabular-nums"
                required
              />
            </div>

            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Completed Hours
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={completedHours}
                onChange={(e) => setCompletedHours(e.target.value)}
                className="apple-input w-full min-h-[40px] px-3 text-[14px] font-semibold tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
          >
            <Check className="w-4 h-4" />
            <span>{itemToEdit ? 'Update Backlog' : 'Add Backlog'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
