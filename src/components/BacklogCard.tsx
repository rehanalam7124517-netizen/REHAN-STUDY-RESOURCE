import React, { useState } from 'react';
import { Check, Plus, Trash2, Edit2 } from 'lucide-react';
import type { BacklogItem, BacklogPriority } from '../types';

interface BacklogCardProps {
  item: BacklogItem;
  onIncrementHour: () => void;
  onToggleComplete: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export const BacklogCard: React.FC<BacklogCardProps> = ({
  item,
  onIncrementHour,
  onToggleComplete,
  onEdit,
  onDelete,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const getPriorityMeta = (priority: BacklogPriority) => {
    switch (priority) {
      case 'HIGH':
        return { label: 'High Priority', color: 'text-[#FF3B30]' };
      case 'MEDIUM':
        return { label: 'Medium Priority', color: 'text-[#C93400]' };
      case 'LOW':
        return { label: 'Low Priority', color: 'text-[#007AFF]' };
    }
  };

  const meta = getPriorityMeta(item.priority);
  const percent = item.totalLectureHours > 0
    ? Math.min(100, Math.round((item.completedHours / item.totalLectureHours) * 100))
    : 0;

  return (
    <article className={`apple-card p-4 sm:p-5 transition-colors ${item.isCompleted ? 'ring-1 ring-[#34C759]/30' : ''}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 min-w-0">
          <button
            onClick={onToggleComplete}
            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center mt-0.5 transition-all shrink-0 ${
              item.isCompleted
                ? 'bg-[#34C759] border-[#34C759] text-white'
                : 'border-[#C7C7CC] bg-white hover:border-[#007AFF] text-transparent'
            }`}
            title={item.isCompleted ? 'Mark Pending' : 'Mark Complete'}
          >
            {item.isCompleted && <Check className="w-3.5 h-3.5 stroke-[3]" />}
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[12px] mb-0.5">
              <span className={`font-semibold ${meta.color}`}>{meta.label}</span>
              <span className="text-[#C7C7CC]" aria-hidden="true">·</span>
              <span className="font-semibold text-[#1C1C1E]">{item.subject}</span>
            </div>

            <h4
              className={`text-[16px] font-semibold tracking-tight ${
                item.isCompleted ? 'text-[#8E8E93] line-through' : 'text-[#1C1C1E]'
              }`}
            >
              {item.chapter}
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onEdit}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#007AFF] hover:bg-[#F2F2F7] transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          {confirmDelete ? (
            <button
              onClick={() => {
                setConfirmDelete(false);
                onDelete();
              }}
              onBlur={() => setConfirmDelete(false)}
              className="px-2.5 h-8 rounded-full bg-[#FF3B30] text-white text-[11px] font-semibold"
            >
              Delete
            </button>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#F2F2F7] transition-colors"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-black/[0.06]">
        <div className="flex items-center justify-between text-[13px] mb-2">
          <span className="text-[#8E8E93] tabular-nums">
            <strong className="text-[#1C1C1E] font-semibold">{item.completedHours}h</strong> of {item.totalLectureHours}h completed
          </span>
          <span className="text-[#007AFF] font-semibold tabular-nums">{percent}%</span>
        </div>

        <div className="w-full h-2 bg-[#E5E5EA] rounded-full overflow-hidden mb-3">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              item.isCompleted ? 'bg-[#34C759]' : 'bg-[#007AFF]'
            }`}
            style={{ width: `${percent}%` }}
          />
        </div>

        {!item.isCompleted && (
          <div className="flex justify-end">
            <button
              onClick={onIncrementHour}
              className="px-3.5 min-h-[36px] rounded-full bg-[#007AFF]/10 hover:bg-[#007AFF]/15 text-[#007AFF] text-[13px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+1 Hour Done</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
