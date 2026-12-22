import React from 'react';
import { Plus, Target } from 'lucide-react';
import type { QuestionLog } from '../types';

interface QuestionsTrackerCardProps {
  logs: QuestionLog[];
  onOpenLogModal: () => void;
}

export const QuestionsTrackerCard: React.FC<QuestionsTrackerCardProps> = ({
  logs,
  onOpenLogModal,
}) => {
  const totalAttempted = logs.reduce((sum, l) => sum + (l.attempted || 0), 0);
  const totalCorrect = logs.reduce((sum, l) => sum + (l.correct || 0), 0);
  const overallAccuracy = totalAttempted > 0 ? ((totalCorrect / totalAttempted) * 100).toFixed(1) : '0';

  return (
    <section className="apple-card p-5">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
            Questions & Accuracy
          </h3>
          <p className="text-[13px] text-[#8E8E93] mt-0.5">
            DPP and mock test scorecard
          </p>
        </div>

        <button
          onClick={onOpenLogModal}
          className="inline-flex items-center gap-1.5 px-3.5 min-h-[36px] rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold active:scale-95 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Log Set</span>
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-3 gap-2.5 mb-4 text-center">
        <div className="p-3 rounded-[14px] bg-[#F2F2F7]">
          <span className="text-[11px] font-medium text-[#8E8E93] block">Solved</span>
          <span className="text-[20px] font-bold text-[#1C1C1E] tabular-nums">{totalAttempted}</span>
        </div>

        <div className="p-3 rounded-[14px] bg-[#34C759]/12">
          <span className="text-[11px] font-medium text-[#248A3D] block">Correct</span>
          <span className="text-[20px] font-bold text-[#248A3D] tabular-nums">{totalCorrect}</span>
        </div>

        <div className="p-3 rounded-[14px] bg-[#007AFF]/10">
          <span className="text-[11px] font-medium text-[#007AFF] block">Accuracy</span>
          <span className="text-[20px] font-bold text-[#007AFF] tabular-nums">{overallAccuracy}%</span>
        </div>
      </div>

      {logs.length === 0 ? (
        <div className="p-5 rounded-[14px] bg-[#F2F2F7]/70 text-center">
          <Target className="w-5 h-5 text-[#8E8E93] mx-auto mb-1.5 stroke-[1.7]" />
          <p className="text-[14px] font-semibold text-[#1C1C1E]">
            No questions logged yet
          </p>
          <p className="text-[12px] text-[#8E8E93] mt-0.5">
            Log your DPP or test batch to track accuracy over time.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.06] rounded-[14px] bg-[#F2F2F7]/60 px-3.5 max-h-52 overflow-y-auto">
          {logs.slice(0, 6).map((log) => (
            <div key={log.id} className="py-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[13px]">
                  <span className="font-semibold text-[#1C1C1E]">{log.subject}</span>
                  <span className="text-[#007AFF] font-medium tabular-nums">
                    {log.accuracy}% accuracy
                  </span>
                </div>
                <span className="text-[12px] text-[#8E8E93] block truncate">
                  {log.chapter}
                </span>
              </div>

              <div className="text-right shrink-0">
                <span className="text-[14px] font-semibold text-[#1C1C1E] tabular-nums block">
                  {log.correct}/{log.attempted} Qs
                </span>
                <span className="text-[11px] text-[#8E8E93] tabular-nums">
                  {log.date || 'Practice'}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
