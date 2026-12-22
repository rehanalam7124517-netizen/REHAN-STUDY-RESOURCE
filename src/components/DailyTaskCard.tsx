import React, { useState } from 'react';
import { Check, CheckCircle2, Clock, Minus, Plus, Save } from 'lucide-react';
import type { TaskBlock } from '../types';

interface DailyTaskCardProps {
  title: string;
  targetHours: number;
  block: TaskBlock;
  availableSubjects: string[];
  onChange: (updated: TaskBlock) => void;
  onSave: () => void;
}

export const DailyTaskCard: React.FC<DailyTaskCardProps> = ({
  title,
  targetHours,
  block,
  availableSubjects,
  onChange,
  onSave,
}) => {
  const [isSavedRecently, setIsSavedRecently] = useState(false);

  const handleHoursChange = (delta: number) => {
    const current = block.hours || 0;
    const nextVal = Math.max(0, Math.min(24, parseFloat((current + delta).toFixed(2))));
    onChange({
      ...block,
      hours: nextVal,
      isCompleted: nextVal >= targetHours,
    });
  };

  const handleDirectHoursInput = (val: string) => {
    const num = parseFloat(val);
    const valid = isNaN(num) ? 0 : Math.max(0, Math.min(24, num));
    onChange({
      ...block,
      hours: valid,
      isCompleted: valid >= targetHours,
    });
  };

  const handleToggleCompleted = () => {
    onChange({
      ...block,
      isCompleted: !block.isCompleted,
    });
  };

  const handleSaveClick = () => {
    onSave();
    setIsSavedRecently(true);
    setTimeout(() => setIsSavedRecently(false), 2000);
  };

  const isCompleted = block.isCompleted || (block.hours || 0) >= targetHours;
  const progressPercent = Math.min(100, Math.round(((block.hours || 0) / targetHours) * 100));

  return (
    <section
      className={`apple-card p-5 transition-colors ${
        isCompleted ? 'ring-1 ring-[#34C759]/35' : ''
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={handleToggleCompleted}
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
              block.isCompleted
                ? 'bg-[#34C759] border-[#34C759] text-white'
                : 'border-[#C7C7CC] bg-white hover:border-[#007AFF] text-transparent'
            }`}
            aria-label="Mark Block Completed"
          >
            <Check className="w-4 h-4 stroke-[3]" />
          </button>

          <div className="min-w-0">
            <h4 className="text-[16px] font-semibold text-[#1C1C1E] truncate">
              {title}
            </h4>
            <p className="text-[12px] text-[#8E8E93] tabular-nums">
              Target {targetHours}h
            </p>
          </div>
        </div>

        <div className="text-[12px] font-semibold shrink-0">
          {isCompleted ? (
            <span className="text-[#248A3D] inline-flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4 text-[#34C759]" />
              Done
            </span>
          ) : (
            <span className="text-[#8E8E93] inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {progressPercent}%
            </span>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1.5">
              Subject
            </label>
            <select
              value={block.subject || availableSubjects[0]}
              onChange={(e) => onChange({ ...block, subject: e.target.value })}
              className="apple-input w-full min-h-[42px] px-3 text-[14px] font-medium"
            >
              {availableSubjects.map((s) => (
                <option key={s} value={s} className="bg-white text-[#1C1C1E]">
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[12px] font-medium text-[#636366] block mb-1.5">
              Chapter or Topic
            </label>
            <input
              type="text"
              value={block.chapter || ''}
              onChange={(e) => onChange({ ...block, chapter: e.target.value })}
              placeholder="e.g. Thermodynamics, Optics"
              className="apple-input w-full min-h-[42px] px-3 text-[14px] placeholder:text-[#AEAEB2]"
            />
          </div>
        </div>

        {/* Hours Stepper */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-[12px] font-medium text-[#636366]">
              Hours Logged
            </label>
            <span className="text-[13px] font-semibold text-[#1C1C1E] tabular-nums">
              {block.hours || 0} / {targetHours}h
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleHoursChange(-0.5)}
              className="w-11 h-11 rounded-[12px] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] flex items-center justify-center active:scale-95 transition-all"
              title="Subtract 0.5 Hour"
            >
              <Minus className="w-4 h-4" />
            </button>

            <input
              type="number"
              step="0.5"
              min="0"
              max="24"
              value={block.hours || 0}
              onChange={(e) => handleDirectHoursInput(e.target.value)}
              className="apple-input flex-1 min-h-[44px] px-3 text-center text-[17px] font-semibold tabular-nums"
            />

            <button
              onClick={() => handleHoursChange(0.5)}
              className="w-11 h-11 rounded-[12px] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] flex items-center justify-center active:scale-95 transition-all"
              title="Add 0.5 Hour"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              onClick={() => handleHoursChange(1)}
              className="px-3.5 h-11 rounded-[12px] bg-[#007AFF]/10 hover:bg-[#007AFF]/15 text-[#007AFF] text-[13px] font-semibold active:scale-95 transition-all whitespace-nowrap"
            >
              +1h
            </button>
          </div>
        </div>

        {/* Summary Note */}
        <div>
          <label className="text-[12px] font-medium text-[#636366] block mb-1.5">
            Notes & Concepts
          </label>
          <input
            type="text"
            value={block.notes || ''}
            onChange={(e) => onChange({ ...block, notes: e.target.value })}
            placeholder="Key formulas, questions solved, or notes..."
            className="apple-input w-full min-h-[42px] px-3 text-[14px] placeholder:text-[#AEAEB2]"
          />
        </div>

        {/* Footer Actions */}
        <div className="pt-2 border-t border-black/[0.06] flex items-center justify-between gap-2">
          <button
            onClick={handleToggleCompleted}
            className={`px-3.5 min-h-[38px] rounded-full text-[13px] font-semibold transition-all active:scale-95 ${
              isCompleted
                ? 'bg-[#34C759]/15 text-[#248A3D]'
                : 'bg-[#F2F2F7] text-[#636366] hover:bg-[#E5E5EA]'
            }`}
          >
            {isCompleted ? 'Completed' : 'Mark Complete'}
          </button>

          <button
            onClick={handleSaveClick}
            className={`px-4 min-h-[38px] rounded-full text-[13px] font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 ${
              isSavedRecently
                ? 'bg-[#34C759] text-white'
                : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
            }`}
          >
            {isSavedRecently ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Saved</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
