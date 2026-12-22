import React, { useState } from 'react';
import { X, Plus, BarChart } from 'lucide-react';

interface QuestionLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    subject: string;
    chapter: string;
    attempted: number;
    correct: number;
    wrong: number;
    skipped: number;
  }) => void;
  availableSubjects: string[];
}

export const QuestionLogModal: React.FC<QuestionLogModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  availableSubjects,
}) => {
  const [subject, setSubject] = useState(availableSubjects[0] || 'PHYSICS');
  const [chapter, setChapter] = useState('');
  const [attempted, setAttempted] = useState<string>('30');
  const [correct, setCorrect] = useState<string>('24');
  const [wrong, setWrong] = useState<string>('4');
  const [skipped, setSkipped] = useState<string>('2');

  if (!isOpen) return null;

  const numAttempted = Number(attempted) || 0;
  const numCorrect = Number(correct) || 0;
  const accuracy = numAttempted > 0 ? ((numCorrect / numAttempted) * 100).toFixed(1) : '0';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      subject: subject.toUpperCase(),
      chapter: chapter.trim() || 'General Practice',
      attempted: numAttempted,
      correct: numCorrect,
      wrong: Number(wrong) || 0,
      skipped: Number(skipped) || 0,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/35 backdrop-blur-xs">
      <div className="bg-white w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] shadow-2xl overflow-hidden">
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6]" />
        </div>

        <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-[#007AFF]">DPP & Test Scorecard</p>
            <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
              Log Questions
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
                placeholder="e.g. Kinematics"
                className="apple-input w-full min-h-[40px] px-3 text-[13px]"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="text-[11px] font-medium text-[#636366] block mb-1">
                Attempted
              </label>
              <input
                type="number"
                min="1"
                value={attempted}
                onChange={(e) => setAttempted(e.target.value)}
                className="apple-input w-full min-h-[40px] px-2 text-center text-[14px] font-semibold tabular-nums"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#248A3D] block mb-1">
                Correct
              </label>
              <input
                type="number"
                min="0"
                value={correct}
                onChange={(e) => setCorrect(e.target.value)}
                className="w-full min-h-[40px] px-2 rounded-[12px] bg-[#34C759]/12 text-[#248A3D] text-center text-[14px] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#34C759]"
                required
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#FF3B30] block mb-1">
                Wrong
              </label>
              <input
                type="number"
                min="0"
                value={wrong}
                onChange={(e) => setWrong(e.target.value)}
                className="w-full min-h-[40px] px-2 rounded-[12px] bg-[#FF3B30]/10 text-[#FF3B30] text-center text-[14px] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#FF3B30]"
              />
            </div>

            <div>
              <label className="text-[11px] font-medium text-[#636366] block mb-1">
                Skipped
              </label>
              <input
                type="number"
                min="0"
                value={skipped}
                onChange={(e) => setSkipped(e.target.value)}
                className="apple-input w-full min-h-[40px] px-2 text-center text-[14px] font-semibold tabular-nums"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#007AFF]/10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart className="w-4 h-4 text-[#007AFF]" />
              <span className="text-[13px] font-semibold text-[#1C1C1E]">
                Calculated Accuracy
              </span>
            </div>
            <span className="text-[17px] font-bold text-[#007AFF] tabular-nums">
              {accuracy}%
            </span>
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Record Question Batch</span>
          </button>
        </form>
      </div>
    </div>
  );
};
