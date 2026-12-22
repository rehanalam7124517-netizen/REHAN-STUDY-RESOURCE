import React, { useState, useEffect } from 'react';
import type { PlanDay, QuestionLog, StudentId, StudentProfile, StudentStats } from '../types';
import { WeeklyBarChart } from '../components/WeeklyBarChart';
import { ConsistencyGrid } from '../components/ConsistencyGrid';
import { SubjectProgressCard } from '../components/SubjectProgressCard';
import { QuestionsTrackerCard } from '../components/QuestionsTrackerCard';
import { QuestionLogModal } from '../components/QuestionLogModal';
import { PlanDayModal } from '../components/PlanDayModal';
import { getPlanDays, updatePlanDay } from '../services/planService';
import { getQuestionLogs, logQuestions } from '../services/questionsService';

interface ProgressViewProps {
  activeStudent: StudentId;
  profile: StudentProfile;
  stats: StudentStats;
  weeklyChartData: { dayLabel: string; date: string; hours: number; isToday: boolean }[];
  onRefreshStats: () => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  activeStudent,
  profile,
  stats,
  weeklyChartData,
  onRefreshStats,
}) => {
  const [planDays, setPlanDays] = useState<PlanDay[]>([]);
  const [questionLogs, setQuestionLogs] = useState<QuestionLog[]>([]);
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<PlanDay | null>(null);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeStudent]);

  const loadData = async () => {
    const [days, qLogs] = await Promise.all([
      getPlanDays(activeStudent),
      getQuestionLogs(activeStudent),
    ]);
    setPlanDays(days);
    setQuestionLogs(qLogs);
  };

  const handleAddQuestionLog = async (data: {
    subject: string;
    chapter: string;
    attempted: number;
    correct: number;
    wrong: number;
    skipped: number;
  }) => {
    await logQuestions(activeStudent, data);
    await loadData();
    onRefreshStats();
  };

  const handleSaveDay = async (updated: PlanDay) => {
    await updatePlanDay(activeStudent, updated);
    await loadData();
    onRefreshStats();
  };

  return (
    <div className="space-y-4">
      {/* Apple Health Style Metrics Grid */}
      <section className="apple-card p-5">
        <div className="flex items-baseline justify-between gap-2 mb-4">
          <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
            Progress & Consistency
          </h3>
          <span className="text-[13px] text-[#8E8E93]">
            {profile.name} · {profile.exam}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          <div className="p-3.5 rounded-[14px] bg-[#F2F2F7]">
            <span className="text-[11px] font-medium text-[#8E8E93] block">Today</span>
            <div className="text-[20px] font-bold text-[#1C1C1E] tabular-nums mt-0.5">{stats.todayHours}h</div>
            <span className="text-[11px] text-[#8E8E93] tabular-nums">Target {profile.dailyTarget}h</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#F2F2F7]">
            <span className="text-[11px] font-medium text-[#8E8E93] block">This Week</span>
            <div className="text-[20px] font-bold text-[#1C1C1E] tabular-nums mt-0.5">{stats.weekHours}h</div>
            <span className="text-[11px] text-[#8E8E93]">Past 7 days</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#F2F2F7]">
            <span className="text-[11px] font-medium text-[#8E8E93] block">This Month</span>
            <div className="text-[20px] font-bold text-[#1C1C1E] tabular-nums mt-0.5">{stats.monthHours}h</div>
            <span className="text-[11px] text-[#8E8E93]">Monthly total</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#F2F2F7]">
            <span className="text-[11px] font-medium text-[#8E8E93] block">Total Logged</span>
            <div className="text-[20px] font-bold text-[#1C1C1E] tabular-nums mt-0.5">{stats.totalHours}h</div>
            <span className="text-[11px] text-[#8E8E93]">Cumulative</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#FF9500]/12">
            <span className="text-[11px] font-medium text-[#C93400] block">Current Streak</span>
            <div className="text-[20px] font-bold text-[#C93400] tabular-nums mt-0.5">{stats.currentStreak}d</div>
            <span className="text-[11px] text-[#C93400]/80 tabular-nums">Best {stats.longestStreak}d</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#34C759]/12">
            <span className="text-[11px] font-medium text-[#248A3D] block">Completed Days</span>
            <div className="text-[20px] font-bold text-[#248A3D] tabular-nums mt-0.5">{stats.completedDays}</div>
            <span className="text-[11px] text-[#248A3D]/80">Target met</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#F2F2F7]">
            <span className="text-[11px] font-medium text-[#8E8E93] block">Missed Days</span>
            <div className="text-[20px] font-bold text-[#1C1C1E] tabular-nums mt-0.5">{stats.missedDays}</div>
            <span className="text-[11px] text-[#8E8E93]">Below goal</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#F2F2F7]">
            <span className="text-[11px] font-medium text-[#8E8E93] block">Chapters</span>
            <div className="text-[20px] font-bold text-[#1C1C1E] tabular-nums mt-0.5">{stats.chaptersDone}/30</div>
            <span className="text-[11px] text-[#8E8E93]">Curriculum</span>
          </div>

          <div className="p-3.5 rounded-[14px] bg-[#007AFF]/10 col-span-2">
            <span className="text-[11px] font-medium text-[#007AFF] block">Questions Solved</span>
            <div className="text-[20px] font-bold text-[#007AFF] tabular-nums mt-0.5">
              {stats.questionsSolved} Questions
            </div>
            <span className="text-[11px] text-[#007AFF]/80">Across DPPs, mock tests & focus blocks</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <WeeklyBarChart
          data={weeklyChartData}
          targetHours={profile.dailyTarget}
        />

        <ConsistencyGrid
          planDays={planDays}
          onSelectDay={(d) => {
            setSelectedDay(d);
            setIsPlanModalOpen(true);
          }}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <SubjectProgressCard
          subjects={profile.subjects}
          planDays={planDays}
        />

        <QuestionsTrackerCard
          logs={questionLogs}
          onOpenLogModal={() => setIsQuestionModalOpen(true)}
        />
      </div>

      <QuestionLogModal
        isOpen={isQuestionModalOpen}
        onClose={() => setIsQuestionModalOpen(false)}
        onSubmit={handleAddQuestionLog}
        availableSubjects={profile.subjects}
      />

      <PlanDayModal
        day={selectedDay}
        isOpen={isPlanModalOpen}
        onClose={() => setIsPlanModalOpen(false)}
        onSave={handleSaveDay}
        availableSubjects={profile.subjects}
      />
    </div>
  );
};
