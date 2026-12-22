import React from 'react';

interface WeeklyBarData {
  dayLabel: string;
  date: string;
  hours: number;
  isToday: boolean;
}

interface WeeklyBarChartProps {
  data: WeeklyBarData[];
  targetHours?: number;
}

export const WeeklyBarChart: React.FC<WeeklyBarChartProps> = ({ data, targetHours = 8 }) => {
  const maxHours = Math.max(targetHours + 2, ...data.map((d) => d.hours));
  const totalWeekHours = data.reduce((sum, d) => sum + d.hours, 0);

  return (
    <section className="apple-card p-5">
      <div className="flex items-baseline justify-between mb-4">
        <div>
          <h3 className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
            Weekly Study Hours
          </h3>
          <p className="text-[13px] text-[#8E8E93] mt-0.5 tabular-nums">
            Daily target {targetHours}h
          </p>
        </div>
        <div className="text-right">
          <span className="text-[20px] font-bold text-[#1C1C1E] block tabular-nums leading-tight">
            {totalWeekHours.toFixed(1)}h
          </span>
          <span className="text-[12px] text-[#8E8E93]">
            This week
          </span>
        </div>
      </div>

      {/* Apple Screen Time Style Bar Chart */}
      <div className="relative pt-6 pb-1">
        <div
          className="absolute left-0 right-0 border-t border-dashed border-[#007AFF]/40 z-10 pointer-events-none"
          style={{ bottom: `${(targetHours / maxHours) * 108 + 28}px` }}
        >
          <span className="absolute right-0 -top-4 text-[11px] font-medium text-[#007AFF] bg-white/90 px-1.5 rounded">
            Goal {targetHours}h
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-36">
          {data.map((item) => {
            const heightPercent = maxHours > 0 ? (item.hours / maxHours) * 100 : 0;
            const isCompleted = item.hours >= targetHours;

            return (
              <div key={item.dayLabel} className="flex flex-col items-center h-full justify-end">
                <span className="text-[11px] font-medium text-[#8E8E93] mb-1.5 tabular-nums">
                  {item.hours > 0 ? `${item.hours}h` : '–'}
                </span>

                <div className="w-full max-w-[30px] bg-[#F2F2F7] rounded-t-[8px] rounded-b-[4px] overflow-hidden flex flex-col justify-end h-24">
                  <div
                    className={`w-full rounded-t-[8px] transition-all duration-300 ${
                      isCompleted
                        ? 'bg-[#34C759]'
                        : item.hours > 0
                        ? 'bg-[#007AFF]'
                        : 'bg-transparent'
                    }`}
                    style={{ height: `${Math.min(100, Math.max(heightPercent, item.hours > 0 ? 8 : 0))}%` }}
                  />
                </div>

                <span
                  className={`text-[11px] font-semibold mt-2 px-1.5 py-0.5 rounded-full ${
                    item.isToday
                      ? 'bg-[#007AFF] text-white'
                      : 'text-[#8E8E93]'
                  }`}
                >
                  {item.dayLabel.slice(0, 3)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
