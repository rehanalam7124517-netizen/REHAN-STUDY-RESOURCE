import React from 'react';
import type { PlanDay } from '../types';

interface ConsistencyGridProps {
  planDays: PlanDay[];
  onSelectDay: (day: PlanDay) => void;
}

export const ConsistencyGrid: React.FC<ConsistencyGridProps> = ({ planDays, onSelectDay }) => {
  return (
    <section className="apple-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3.5">
        <div>
          <h3 className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
            30-Day Curriculum Matrix
          </h3>
          <p className="text-[13px] text-[#8E8E93] mt-0.5">
            Tap any day to view or update chapter progress
          </p>
        </div>

        <div className="flex items-center gap-3 text-[12px] text-[#636366]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#E5E5EA]" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#007AFF]" />
            Active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#34C759]" />
            Done
          </span>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
        {planDays.map((day) => {
          let cellStyle = 'bg-[#F2F2F7] text-[#636366] hover:bg-[#E5E5EA]';

          if (day.status === 'COMPLETED' || day.completionPercent >= 100) {
            cellStyle = 'bg-[#34C759]/15 text-[#248A3D] font-semibold hover:bg-[#34C759]/25';
          } else if (day.status === 'IN PROGRESS' || day.completionPercent > 0 || day.hoursLogged > 0) {
            cellStyle = 'bg-[#007AFF]/12 text-[#007AFF] font-semibold hover:bg-[#007AFF]/20';
          }

          return (
            <button
              key={day.day}
              onClick={() => onSelectDay(day)}
              className={`min-h-[46px] rounded-[12px] flex flex-col items-center justify-center p-1 transition-all active:scale-95 ${cellStyle}`}
              title={`Day ${day.day}: ${day.chapter} (${day.status})`}
            >
              <span className="text-[12px] font-semibold leading-none tabular-nums">D{day.day}</span>
              <span className="text-[10px] opacity-80 leading-tight truncate w-full text-center mt-1 tabular-nums">
                {day.status === 'COMPLETED' ? '100%' : day.hoursLogged > 0 ? `${day.hoursLogged}h` : '0h'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
