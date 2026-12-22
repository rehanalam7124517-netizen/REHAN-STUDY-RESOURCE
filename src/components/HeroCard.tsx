import React from 'react';
import { ArrowRight, Flame, CheckCircle2, Target } from 'lucide-react';
import type { StudentId, StudentProfile, StudentStats } from '../types';
import { ProgressRing } from './ProgressRing';

interface HeroCardProps {
  activeStudent: StudentId;
  profile: StudentProfile;
  stats: StudentStats;
  onLogToday: () => void;
}

export const HeroCard: React.FC<HeroCardProps> = ({
  profile,
  stats,
  onLogToday,
}) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  const target = profile.dailyTarget || 8;
  const todayHours = stats.todayHours || 0;
  const progressPercent = Math.min(100, Math.round((todayHours / target) * 100));
  const isTargetAchieved = todayHours >= target;
  const hoursLeft = Math.max(0, Number((target - todayHours).toFixed(1)));

  return (
    <section className="apple-card p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-[13px] font-semibold text-[#007AFF] mb-1">
            {profile.exam} Preparation Track
          </p>

          <h2 className="text-[24px] sm:text-[28px] font-bold text-[#1C1C1E] tracking-[-0.03em] leading-[1.15]">
            {getGreeting()}, {profile.name}
          </h2>

          <p className="text-[14px] sm:text-[15px] text-[#636366] mt-1.5 leading-relaxed">
            {isTargetAchieved ? (
              <span className="text-[#248A3D] font-medium inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#34C759] shrink-0" />
                Daily goal complete ({todayHours}h logged)
              </span>
            ) : (
              <span>
                <strong className="text-[#1C1C1E] font-semibold tabular-nums">{todayHours}h</strong> logged today ·{' '}
                <span className="tabular-nums">{hoursLeft}h</span> left for your {target}h goal
              </span>
            )}
          </p>
        </div>

        {/* Apple Activity Ring */}
        <ProgressRing progress={progressPercent} size={86} strokeWidth={8}>
          <div className="text-center">
            <span className="text-[18px] font-bold text-[#1C1C1E] block leading-none tabular-nums">
              {todayHours}
            </span>
            <span className="text-[11px] font-medium text-[#8E8E93] block mt-0.5 tabular-nums">
              /{target}h
            </span>
          </div>
        </ProgressRing>
      </div>

      {/* Bottom Summary & Action */}
      <div className="mt-5 pt-4 border-t border-black/[0.06] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-[13px] font-medium text-[#636366]">
          <span className="inline-flex items-center gap-1.5 text-[#1C1C1E]">
            <Flame className="w-4 h-4 text-[#FF9500] fill-[#FF9500]" />
            <span className="tabular-nums font-semibold">{stats.currentStreak}d</span>
            <span className="text-[#8E8E93]">streak</span>
          </span>

          <span className="text-[#D1D1D6]" aria-hidden="true">·</span>

          <span className="inline-flex items-center gap-1.5">
            <Target className="w-4 h-4 text-[#007AFF]" />
            <span className="tabular-nums font-semibold text-[#1C1C1E]">{progressPercent}%</span>
            <span className="text-[#8E8E93]">goal</span>
          </span>
        </div>

        <button
          onClick={onLogToday}
          className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-[14px] font-semibold active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
        >
          <span>Log Hours</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
};
