import React from 'react';
import { Flame, Clock, Calendar, Award, ChevronRight } from 'lucide-react';
import type { StudentId, StudentProfile, StudentStats } from '../types';
import { HeroCard } from '../components/HeroCard';
import { TogetherTodayCard } from '../components/TogetherTodayCard';
import { StudentCard } from '../components/StudentCard';
import { WeeklyBarChart } from '../components/WeeklyBarChart';

interface HomeViewProps {
  activeStudent: StudentId;
  onSelectStudent: (student: StudentId) => void;
  profiles: Record<StudentId, StudentProfile>;
  stats: Record<StudentId, StudentStats>;
  weeklyChartData: { dayLabel: string; date: string; hours: number; isToday: boolean }[];
  onNavigateToTab: (tab: 'home' | 'today' | 'plan' | 'progress' | 'notes' | 'settings') => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  activeStudent,
  onSelectStudent,
  profiles,
  stats,
  weeklyChartData,
  onNavigateToTab,
}) => {
  const currentProfile = profiles[activeStudent] || profiles.rehan;
  const currentStats = stats[activeStudent] || {
    todayHours: 0,
    weekHours: 0,
    monthHours: 0,
    totalHours: 0,
    currentStreak: 0,
    longestStreak: 0,
    completedDays: 0,
    missedDays: 0,
    chaptersDone: 0,
    questionsSolved: 0,
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top 2-Column Bento Split on Desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <HeroCard
          activeStudent={activeStudent}
          profile={currentProfile}
          stats={currentStats}
          onLogToday={() => onNavigateToTab('today')}
        />

        <TogetherTodayCard
          rehanProfile={profiles.rehan}
          rabsanaProfile={profiles.rabsana}
          rehanStats={stats.rehan}
          rabsanaStats={stats.rabsana}
          onOpenRehan={() => {
            onSelectStudent('rehan');
            onNavigateToTab('today');
          }}
          onOpenRabsana={() => {
            onSelectStudent('rabsana');
            onNavigateToTab('today');
          }}
        />
      </div>

      {/* 4 Apple Health Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="apple-card p-4">
          <div className="flex items-center justify-between text-[#8E8E93] mb-1.5">
            <span className="text-[12px] font-semibold text-[#007AFF]">Today</span>
            <Clock className="w-4 h-4 text-[#007AFF]" />
          </div>
          <div className="text-[24px] font-bold text-[#1C1C1E] tracking-tight tabular-nums leading-tight">
            {currentStats.todayHours}
            <span className="text-[13px] font-medium text-[#8E8E93] ml-1">/ {currentProfile.dailyTarget}h</span>
          </div>
          <span className="text-[12px] text-[#8E8E93] block mt-1">
            {currentProfile.name} · {currentProfile.exam}
          </span>
        </div>

        <div className="apple-card p-4">
          <div className="flex items-center justify-between text-[#8E8E93] mb-1.5">
            <span className="text-[12px] font-semibold text-[#FF9500]">Streak</span>
            <Flame className={`w-4 h-4 ${currentStats.currentStreak > 0 ? 'text-[#FF9500] fill-[#FF9500]' : 'text-[#C7C7CC]'}`} />
          </div>
          <div className="text-[24px] font-bold text-[#1C1C1E] tracking-tight tabular-nums leading-tight">
            {currentStats.currentStreak}
            <span className="text-[13px] font-medium text-[#8E8E93] ml-1">days</span>
          </div>
          <span className="text-[12px] text-[#8E8E93] block mt-1 tabular-nums">
            Best {currentStats.longestStreak} days
          </span>
        </div>

        <div className="apple-card p-4">
          <div className="flex items-center justify-between text-[#8E8E93] mb-1.5">
            <span className="text-[12px] font-semibold text-[#5856D6]">This Week</span>
            <Calendar className="w-4 h-4 text-[#5856D6]" />
          </div>
          <div className="text-[24px] font-bold text-[#1C1C1E] tracking-tight tabular-nums leading-tight">
            {currentStats.weekHours}
            <span className="text-[13px] font-medium text-[#8E8E93] ml-1">hrs</span>
          </div>
          <span className="text-[12px] text-[#8E8E93] block mt-1">
            Past 7 days
          </span>
        </div>

        <div className="apple-card p-4">
          <div className="flex items-center justify-between text-[#8E8E93] mb-1.5">
            <span className="text-[12px] font-semibold text-[#34C759]">Questions</span>
            <Award className="w-4 h-4 text-[#34C759]" />
          </div>
          <div className="text-[24px] font-bold text-[#1C1C1E] tracking-tight tabular-nums leading-tight">
            {currentStats.questionsSolved}
            <span className="text-[13px] font-medium text-[#8E8E93] ml-1">Q</span>
          </div>
          <span className="text-[12px] text-[#8E8E93] block mt-1 tabular-nums">
            {currentStats.chaptersDone} chapters done
          </span>
        </div>
      </div>

      {/* Weekly Chart + Student Profiles */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-6">
          <WeeklyBarChart
            data={weeklyChartData}
            targetHours={currentProfile.dailyTarget}
          />
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="flex items-baseline justify-between px-1">
            <h3 className="text-[17px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
              Student Profiles
            </h3>
            <span className="text-[12px] text-[#8E8E93]">
              Tap to switch
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
            <StudentCard
              profile={profiles.rehan}
              stats={stats.rehan}
              isActive={activeStudent === 'rehan'}
              onSelect={() => onSelectStudent('rehan')}
              onOpenDayLog={() => {
                onSelectStudent('rehan');
                onNavigateToTab('today');
              }}
            />

            <StudentCard
              profile={profiles.rabsana}
              stats={stats.rabsana}
              isActive={activeStudent === 'rabsana'}
              onSelect={() => onSelectStudent('rabsana')}
              onOpenDayLog={() => {
                onSelectStudent('rabsana');
                onNavigateToTab('today');
              }}
            />
          </div>
        </div>
      </div>

      {/* iOS Inset Grouped Quick Navigation */}
      <div className="apple-inset-group divide-y divide-black/[0.06]">
        <button
          onClick={() => onNavigateToTab('notes')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F9F9FB] active:bg-[#F2F2F7] transition-colors"
        >
          <div>
            <span className="text-[15px] font-semibold text-[#1C1C1E] block">
              Mistake Book & Formulas
            </span>
            <span className="text-[12px] text-[#8E8E93]">
              Review high-yield exam traps and pending backlog
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
        </button>

        <button
          onClick={() => onNavigateToTab('plan')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-left hover:bg-[#F9F9FB] active:bg-[#F2F2F7] transition-colors"
        >
          <div>
            <span className="text-[15px] font-semibold text-[#1C1C1E] block">
              30-Day Curriculum Matrix
            </span>
            <span className="text-[12px] text-[#8E8E93]">
              Inspect daily targets and chapter completion
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[#C7C7CC] shrink-0" />
        </button>
      </div>
    </div>
  );
};
