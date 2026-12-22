import React from 'react';
import type { StudentId, StudentProfile } from '../types';

interface StudentSwitcherProps {
  activeStudent: StudentId;
  onSelectStudent: (student: StudentId) => void;
  profiles: Record<StudentId, StudentProfile>;
}

export const StudentSwitcher: React.FC<StudentSwitcherProps> = ({
  activeStudent,
  onSelectStudent,
  profiles,
}) => {
  const students: Array<{ id: StudentId; accentDot: string; fallbackName: string; fallbackExam: string }> = [
    { id: 'rehan', accentDot: 'bg-[#007AFF]', fallbackName: 'Rehan', fallbackExam: 'JEE' },
    { id: 'rabsana', accentDot: 'bg-[#34C759]', fallbackName: 'Rabsana', fallbackExam: 'NEET' },
  ];

  return (
    <div
      role="tablist"
      aria-label="Switch Student Profile"
      className="p-[3px] bg-[#767680]/[0.12] rounded-[14px] grid grid-cols-2 gap-[3px]"
    >
      {students.map((item) => {
        const profile = profiles[item.id];
        const isActive = activeStudent === item.id;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectStudent(item.id)}
            className={`min-h-[44px] px-3 py-1.5 rounded-[11px] transition-all duration-200 flex items-center justify-between gap-2 text-left ${
              isActive
                ? 'bg-white text-[#1C1C1E] shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_1px_rgba(0,0,0,0.04)]'
                : 'text-[#636366] hover:text-[#1C1C1E]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${item.accentDot} ${isActive ? 'opacity-100' : 'opacity-45'}`} />
              <span className="text-[14px] font-semibold tracking-[-0.015em] truncate">
                {profile?.name || item.fallbackName}
              </span>
            </div>

            <span className="text-[12px] font-medium text-[#8E8E93] tabular-nums whitespace-nowrap shrink-0">
              {profile?.exam || item.fallbackExam} · {profile?.dailyTarget || 8}h
            </span>
          </button>
        );
      })}
    </div>
  );
};
