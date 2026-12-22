import React from 'react';
import { CheckCircle2, Clock, Circle, ChevronRight } from 'lucide-react';
import type { PlanDay } from '../types';

interface PlanDayCardProps {
  planDay: PlanDay;
  onEdit: () => void;
}

export const PlanDayCard: React.FC<PlanDayCardProps> = ({ planDay, onEdit }) => {
  const isCompleted = planDay.status === 'COMPLETED';

  return (
    <div
      onClick={onEdit}
      className={`apple-card apple-card-interactive p-4 sm:p-5 cursor-pointer ${
        isCompleted ? 'ring-1 ring-[#34C759]/30' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-[12px] flex items-center justify-center font-semibold text-[13px] shrink-0 tabular-nums ${
              isCompleted
                ? 'bg-[#34C759] text-white'
                : planDay.status === 'IN PROGRESS'
                ? 'bg-[#007AFF]/12 text-[#007AFF]'
                : 'bg-[#F2F2F7] text-[#636366]'
            }`}
          >
            D{planDay.day}
          </div>

          <div className="min-w-0">
            <p className="text-[12px] font-medium text-[#8E8E93] mb-0.5">
              <span className="text-[#007AFF] font-semibold">{planDay.subject}</span> · Day {planDay.day}
            </p>
            <h4 className="text-[16px] font-semibold text-[#1C1C1E] leading-snug">
              {planDay.chapter}
            </h4>
          </div>
        </div>

        <div className="flex flex-col items-end gap-0.5 shrink-0">
          {isCompleted ? (
            <span className="text-[12px] font-semibold text-[#248A3D] inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#34C759]" />
              Done
            </span>
          ) : planDay.status === 'IN PROGRESS' ? (
            <span className="text-[12px] font-semibold text-[#007AFF] inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              Active
            </span>
          ) : (
            <span className="text-[12px] font-medium text-[#8E8E93] inline-flex items-center gap-1">
              <Circle className="w-3.5 h-3.5" />
              Pending
            </span>
          )}
          <span className="text-[11px] font-medium text-[#8E8E93] tabular-nums">
            {planDay.completionPercent}%
          </span>
        </div>
      </div>

      {/* Targets Strip */}
      <div className="grid grid-cols-3 gap-2 mt-3.5 pt-3 border-t border-black/[0.06] text-center">
        <div className="py-2 px-2 rounded-[10px] bg-[#F2F2F7]/80">
          <span className="text-[11px] text-[#8E8E93] block">Study Goal</span>
          <span className="text-[14px] font-semibold text-[#1C1C1E] tabular-nums">{planDay.targetHours}h</span>
        </div>

        <div className="py-2 px-2 rounded-[10px] bg-[#F2F2F7]/80">
          <span className="text-[11px] text-[#8E8E93] block">Revision</span>
          <span className="text-[14px] font-semibold text-[#1C1C1E] tabular-nums">{planDay.revisionTarget}h</span>
        </div>

        <div className="py-2 px-2 rounded-[10px] bg-[#F2F2F7]/80">
          <span className="text-[11px] text-[#8E8E93] block">Target Qs</span>
          <span className="text-[14px] font-semibold text-[#1C1C1E] tabular-nums">{planDay.questionTarget}Q</span>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-black/[0.06] text-[12px] text-[#8E8E93]">
        <span className="tabular-nums">
          Logged <strong className="text-[#1C1C1E] font-semibold">{planDay.hoursLogged}h</strong> ·{' '}
          <strong className="text-[#1C1C1E] font-semibold">{planDay.questionsSolved}Q</strong>
        </span>
        <span className="inline-flex items-center gap-0.5 text-[#007AFF] font-semibold">
          Update
          <ChevronRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  );
};
