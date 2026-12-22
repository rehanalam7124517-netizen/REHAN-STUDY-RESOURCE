import React from 'react';
import { Calendar, ChevronRight, Flame } from 'lucide-react';
import type { StudentProfile, StudentStats } from '../types';

interface StudentCardProps {
  profile: StudentProfile;
  stats: StudentStats;
  isActive: boolean;
  onOpenDayLog: () => void;
  onSelect: () => void;
}

export const StudentCard: React.FC<StudentCardProps> = ({
  profile,
  stats,
  isActive,
  onOpenDayLog,
  onSelect,
}) => {
  const target = profile.dailyTarget || 8;
  const todayHours = stats.todayHours || 0;
  const isCompleted = todayHours >= target;

  return (
    <div
      onClick={onSelect}
      className={`apple-card apple-card-interactive p-4 sm:p-5 cursor-pointer transition-all ${
        isActive ? 'ring-2 ring-[#007AFF]/40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-11 h-11 rounded-full flex items-center justify-center font-semibold text-[14px] shrink-0 ${
              isActive
                ? 'bg-[#007AFF] text-white'
                : 'bg-[#F2F2F7] text-[#1C1C1E]'
            }`}
          >
            {profile.name.substring(0, 2).toUpperCase()}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h4 className="text-[16px] font-semibold text-[#1C1C1E] truncate">
                {profile.name}
              </h4>
              <span className="text-[12px] font-medium text-[#8E8E93]">
                · {profile.exam}
              </span>
            </div>

            <p className="text-[12px] text-[#8E8E93] mt-0.5 flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[#1C1C1E] font-medium">
                <Flame className="w-3.5 h-3.5 text-[#FF9500] fill-[#FF9500]" />
                <span className="tabular-nums">{stats.currentStreak}d</span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Best {stats.longestStreak}d</span>
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="text-[16px] font-bold text-[#1C1C1E] tabular-nums block">
            {todayHours} <span className="text-[12px] font-normal text-[#8E8E93]">/ {target}h</span>
          </span>
          <span
            className={`text-[11px] font-semibold ${
              isCompleted ? 'text-[#248A3D]' : 'text-[#8E8E93]'
            }`}
          >
            {isCompleted ? 'Goal Met' : 'In Progress'}
          </span>
        </div>
      </div>

      {/* Subjects */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-3.5 pt-3 border-t border-black/[0.06] text-[12px] text-[#8E8E93]">
        {profile.subjects.map((subj, idx) => (
          <React.Fragment key={subj}>
            <span>{subj}</span>
            {idx < profile.subjects.length - 1 && <span aria-hidden="true">·</span>}
          </React.Fragment>
        ))}
      </div>

      {/* Action Row */}
      <div className="mt-3">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onOpenDayLog();
          }}
          className="w-full min-h-[42px] px-3.5 rounded-[12px] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#007AFF] text-[13px] font-semibold flex items-center justify-between transition-colors active:scale-[0.985]"
        >
          <span className="inline-flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            <span>Open Today’s Log</span>
          </span>
          <ChevronRight className="w-4 h-4 text-[#C7C7CC]" />
        </button>
      </div>
    </div>
  );
};
