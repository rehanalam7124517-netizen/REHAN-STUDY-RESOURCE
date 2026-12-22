import React, { useState, useEffect } from 'react';
import { X, Check } from 'lucide-react';
import type { PlanDay, PlanStatus } from '../types';

interface PlanDayModalProps {
  day: PlanDay | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updated: PlanDay) => void;
  availableSubjects: string[];
}

export const PlanDayModal: React.FC<PlanDayModalProps> = ({
  day,
  isOpen,
  onClose,
  onSave,
  availableSubjects,
}) => {
  const [subject, setSubject] = useState(day?.subject || availableSubjects[0] || 'PHYSICS');
  const [chapter, setChapter] = useState(day?.chapter || '');
  const [targetHours, setTargetHours] = useState(day?.targetHours || 8);
  const [revisionTarget, setRevisionTarget] = useState(day?.revisionTarget || 1);
  const [questionTarget, setQuestionTarget] = useState(day?.questionTarget || 30);
  const [status, setStatus] = useState<PlanStatus>(day?.status || 'NOT STARTED');
  const [completionPercent, setCompletionPercent] = useState(day?.completionPercent || 0);
  const [hoursLogged, setHoursLogged] = useState(day?.hoursLogged || 0);
  const [questionsSolved, setQuestionsSolved] = useState(day?.questionsSolved || 0);
  const [notes, setNotes] = useState(day?.notes || '');

  useEffect(() => {
    if (day) {
      setSubject(day.subject);
      setChapter(day.chapter);
      setTargetHours(day.targetHours);
      setRevisionTarget(day.revisionTarget);
      setQuestionTarget(day.questionTarget);
      setStatus(day.status);
      setCompletionPercent(day.completionPercent);
      setHoursLogged(day.hoursLogged);
      setQuestionsSolved(day.questionsSolved);
      setNotes(day.notes || '');
    }
  }, [day, isOpen]);

  if (!isOpen || !day) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...day,
      subject: subject.toUpperCase(),
      chapter,
      targetHours: Number(targetHours) || 8,
      revisionTarget: Number(revisionTarget) || 1,
      questionTarget: Number(questionTarget) || 30,
      status,
      completionPercent: status === 'COMPLETED' ? 100 : Number(completionPercent) || 0,
      hoursLogged: Number(hoursLogged) || 0,
      questionsSolved: Number(questionsSolved) || 0,
      notes,
    });
    onClose();
  };

  const handleStatusChange = (newStatus: PlanStatus) => {
    setStatus(newStatus);
    if (newStatus === 'COMPLETED') {
      setCompletionPercent(100);
      if (hoursLogged === 0) setHoursLogged(targetHours);
    } else if (newStatus === 'NOT STARTED') {
      setCompletionPercent(0);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/35 backdrop-blur-xs">
      <div className="bg-white w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6]" />
        </div>

        <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-[#007AFF]">30-Day Plan</p>
            <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
              Day {day.day} Configuration
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#636366]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-3.5">
          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1.5">
              Status
            </label>
            <div className="p-[3px] bg-[#767680]/[0.12] rounded-[12px] grid grid-cols-3 gap-[3px]">
              {(['NOT STARTED', 'IN PROGRESS', 'COMPLETED'] as PlanStatus[]).map((st) => (
                <button
                  type="button"
                  key={st}
                  onClick={() => handleStatusChange(st)}
                  className={`min-h-[34px] rounded-[9px] text-[12px] font-semibold transition-all ${
                    status === st
                      ? st === 'COMPLETED'
                        ? 'bg-[#34C759] text-white shadow-2xs'
                        : 'bg-white text-[#1C1C1E] shadow-2xs'
                      : 'text-[#636366]'
                  }`}
                >
                  {st === 'NOT STARTED' ? 'Pending' : st === 'IN PROGRESS' ? 'Active' : 'Done'}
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
                  <option key={s} value={s} className="bg-white text-[#1C1C1E]">
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Completion %
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={completionPercent}
                onChange={(e) => setCompletionPercent(Number(e.target.value))}
                className="apple-input w-full min-h-[40px] px-3 text-[14px] font-semibold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1">
              Chapter / Topic
            </label>
            <input
              type="text"
              value={chapter}
              onChange={(e) => setChapter(e.target.value)}
              className="apple-input w-full min-h-[40px] px-3 text-[14px]"
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-[11px] font-medium text-[#636366] block mb-1">
                Goal (h)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={targetHours}
                onChange={(e) => setTargetHours(Number(e.target.value))}
                className="apple-input w-full min-h-[38px] px-2.5 text-[13px] font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#636366] block mb-1">
                Revision (h)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={revisionTarget}
                onChange={(e) => setRevisionTarget(Number(e.target.value))}
                className="apple-input w-full min-h-[38px] px-2.5 text-[13px] font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#636366] block mb-1">
                Target Qs
              </label>
              <input
                type="number"
                min="0"
                value={questionTarget}
                onChange={(e) => setQuestionTarget(Number(e.target.value))}
                className="apple-input w-full min-h-[38px] px-2.5 text-[13px] font-semibold tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Logged Hours
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                value={hoursLogged}
                onChange={(e) => setHoursLogged(Number(e.target.value))}
                className="apple-input w-full min-h-[40px] px-3 text-[14px] font-semibold tabular-nums"
              />
            </div>

            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1">
                Solved Qs
              </label>
              <input
                type="number"
                min="0"
                value={questionsSolved}
                onChange={(e) => setQuestionsSolved(Number(e.target.value))}
                className="apple-input w-full min-h-[40px] px-3 text-[14px] font-semibold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Formulas or questions to revisit..."
              className="apple-input w-full px-3 py-2 text-[13px] placeholder:text-[#AEAEB2]"
            />
          </div>

          <div className="pt-1">
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Save Day {day.day}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
