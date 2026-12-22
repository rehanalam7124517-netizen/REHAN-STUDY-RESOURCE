import React from 'react';
import type { PlanDay } from '../types';

interface SubjectProgressCardProps {
  subjects: string[];
  planDays: PlanDay[];
}

export const SubjectProgressCard: React.FC<SubjectProgressCardProps> = ({ subjects, planDays }) => {
  return (
    <section className="apple-card p-5">
      <div className="mb-4">
        <h3 className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
          Subject Syllabus Coverage
        </h3>
        <p className="text-[13px] text-[#8E8E93] mt-0.5">
          30-day curriculum completion by subject
        </p>
      </div>

      <div className="space-y-3.5">
        {subjects.map((subject) => {
          const matchingDays = planDays.filter((d) => d.subject.toUpperCase().includes(subject.toUpperCase()));
          const totalDays = matchingDays.length;
          const completedDays = matchingDays.filter((d) => d.status === 'COMPLETED').length;
          const percent = totalDays > 0 ? Math.round((completedDays / totalDays) * 100) : 0;

          return (
            <div key={subject}>
              <div className="flex items-center justify-between text-[13px] mb-1.5">
                <span className="font-semibold text-[#1C1C1E]">
                  {subject}
                </span>
                <span className="text-[#8E8E93] tabular-nums">
                  <strong className="text-[#007AFF] font-semibold">{percent}%</strong> · {completedDays}/{totalDays} chapters
                </span>
              </div>
              <div className="w-full h-2 bg-[#E5E5EA] rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    percent >= 100 ? 'bg-[#34C759]' : 'bg-[#007AFF]'
                  }`}
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
