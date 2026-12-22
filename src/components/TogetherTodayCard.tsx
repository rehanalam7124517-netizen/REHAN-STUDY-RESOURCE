import React, { useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, ChevronRight } from 'lucide-react';
import type { StudentProfile, StudentStats } from '../types';

interface TogetherTodayCardProps {
  rehanProfile: StudentProfile;
  rabsanaProfile: StudentProfile;
  rehanStats: StudentStats;
  rabsanaStats: StudentStats;
  onOpenRehan: () => void;
  onOpenRabsana: () => void;
}

export const TogetherTodayCard: React.FC<TogetherTodayCardProps> = ({
  rehanProfile,
  rabsanaProfile,
  rehanStats,
  rabsanaStats,
  onOpenRehan,
  onOpenRabsana,
}) => {
  const rehanTarget = rehanProfile.dailyTarget || 8;
  const rabsanaTarget = rabsanaProfile.dailyTarget || 8;

  const isRehanCompleted = rehanStats.todayHours >= rehanTarget;
  const isRabsanaCompleted = rabsanaStats.todayHours >= rabsanaTarget;
  const bothCompleted = isRehanCompleted && isRabsanaCompleted;

  const hasCelebratedRef = useRef(false);

  useEffect(() => {
    if (bothCompleted && !hasCelebratedRef.current) {
      hasCelebratedRef.current = true;
      try {
        confetti({
          particleCount: 45,
          spread: 55,
          origin: { y: 0.6 },
          colors: ['#007AFF', '#34C759', '#FF9500'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore confetti errors
      }
    } else if (!bothCompleted) {
      hasCelebratedRef.current = false;
    }
  }, [bothCompleted]);

  const rehanPercent = Math.min(100, Math.round((rehanStats.todayHours / rehanTarget) * 100));
  const rabsanaPercent = Math.min(100, Math.round((rabsanaStats.todayHours / rabsanaTarget) * 100));

  const tiles = [
    {
      key: 'rehan',
      name: rehanProfile.name || 'Rehan',
      exam: rehanProfile.exam || 'JEE',
      hours: rehanStats.todayHours,
      target: rehanTarget,
      percent: rehanPercent,
      streak: rehanStats.currentStreak,
      completed: isRehanCompleted,
      barColor: isRehanCompleted ? 'bg-[#34C759]' : 'bg-[#007AFF]',
      onClick: onOpenRehan,
    },
    {
      key: 'rabsana',
      name: rabsanaProfile.name || 'Rabsana',
      exam: rabsanaProfile.exam || 'NEET',
      hours: rabsanaStats.todayHours,
      target: rabsanaTarget,
      percent: rabsanaPercent,
      streak: rabsanaStats.currentStreak,
      completed: isRabsanaCompleted,
      barColor: 'bg-[#34C759]',
      onClick: onOpenRabsana,
    },
  ];

  return (
    <section className="apple-card p-5">
      <div className="flex items-baseline justify-between gap-2 mb-3.5">
        <div>
          <h3 className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
            Together Today
          </h3>
          <p className="text-[13px] text-[#8E8E93] mt-0.5">
            {bothCompleted ? 'Both hit today’s target' : 'Live daily progress comparison'}
          </p>
        </div>

        <span className="text-[12px] font-medium text-[#8E8E93] tabular-nums whitespace-nowrap">
          {rehanTarget}h / {rabsanaTarget}h goal
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {tiles.map((t) => (
          <button
            key={t.key}
            onClick={t.onClick}
            className="p-3.5 rounded-[16px] bg-[#F2F2F7]/85 hover:bg-[#E5E5EA]/70 text-left transition-colors active:scale-[0.985] group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold text-[#1C1C1E]">
                  {t.name}
                </span>
                <span className="text-[12px] font-medium text-[#8E8E93]">
                  · {t.exam}
                </span>
              </div>

              <div className="flex items-center gap-1 text-[12px] font-semibold">
                {t.completed ? (
                  <span className="text-[#248A3D] inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#34C759]" />
                    Done
                  </span>
                ) : (
                  <span className="text-[#8E8E93] tabular-nums inline-flex items-center gap-0.5">
                    {t.percent}%
                    <ChevronRight className="w-3.5 h-3.5 text-[#C7C7CC] group-hover:text-[#8E8E93]" />
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-baseline justify-between mb-2.5">
              <span className="text-[22px] font-bold text-[#1C1C1E] tabular-nums tracking-tight">
                {t.hours}
                <span className="text-[13px] font-medium text-[#8E8E93] ml-1">/ {t.target}h</span>
              </span>
              <span className="text-[12px] text-[#8E8E93] tabular-nums">
                {t.streak}d streak
              </span>
            </div>

            <div className="w-full h-2 bg-[#E5E5EA] rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${t.barColor}`}
                style={{ width: `${t.percent}%` }}
              />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
