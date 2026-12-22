import React, { useState, useEffect } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Save } from 'lucide-react';
import type { DailyProgress, StudentId, StudentProfile, TaskBlock } from '../types';
import { DailyTaskCard } from '../components/DailyTaskCard';
import { getDailyProgress, saveDailyProgress, getTodayDateString } from '../services/progressService';
import confetti from 'canvas-confetti';

interface TodayViewProps {
  activeStudent: StudentId;
  profile: StudentProfile;
  onOpenTimer: () => void;
  onRefreshStats: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  activeStudent,
  profile,
  onRefreshStats,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [progress, setProgress] = useState<DailyProgress | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    loadDayData(selectedDate);
  }, [activeStudent, selectedDate]);

  const loadDayData = async (date: string) => {
    const data = await getDailyProgress(activeStudent, date);
    setProgress(data);
  };

  const handleBlockChange = (blockKey: 'mainStudy' | 'revision' | 'questions', updatedBlock: TaskBlock) => {
    if (!progress) return;
    const nextBlocks = {
      ...progress.blocks,
      [blockKey]: updatedBlock,
    };
    const nextTotal = Number(
      (
        (nextBlocks.mainStudy?.hours || 0) +
        (nextBlocks.revision?.hours || 0) +
        (nextBlocks.questions?.hours || 0)
      ).toFixed(2)
    );

    setProgress({
      ...progress,
      blocks: nextBlocks,
      totalHours: nextTotal,
      completed: nextTotal >= (profile.dailyTarget || 8),
    });
  };

  const handleSave = async () => {
    if (!progress) return;
    setIsSaving(true);
    try {
      await saveDailyProgress(activeStudent, selectedDate, progress);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2000);
      onRefreshStats();

      if (progress.totalHours >= (profile.dailyTarget || 8)) {
        confetti({
          particleCount: 45,
          spread: 55,
          origin: { y: 0.8 },
          colors: ['#007AFF', '#34C759', '#5AC8FA'],
          disableForReducedMotion: true,
        });
      }
    } catch (err) {
      console.error('Failed to save progress:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const changeDateByDays = (delta: number) => {
    const parts = selectedDate.split('-');
    const cur = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    cur.setDate(cur.getDate() + delta);
    const newStr = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`;
    setSelectedDate(newStr);
  };

  const todayStr = getTodayDateString();
  const isToday = selectedDate === todayStr;

  const targetHours = profile.dailyTarget || 8;
  const currentHours = progress?.totalHours || 0;
  const percent = targetHours > 0 ? Math.min(100, Math.round((currentHours / targetHours) * 100)) : 0;
  const isTargetAchieved = currentHours >= targetHours;

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(new Date(selectedDate + 'T00:00:00'));

  return (
    <div className="space-y-4">
      {/* Date & Progress Header Card */}
      <section className="apple-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[20px] font-bold text-[#1C1C1E] tracking-[-0.025em]">
              {profile.name} · {profile.exam}
            </h2>
            <p className="text-[13px] text-[#8E8E93] tabular-nums">
              {targetHours}h daily focus goal
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => changeDateByDays(-1)}
              className="w-10 h-10 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] flex items-center justify-center transition-colors active:scale-95"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={() => setSelectedDate(todayStr)}
              className={`px-4 min-h-[40px] rounded-full text-[13px] font-semibold transition-all whitespace-nowrap ${
                isToday
                  ? 'bg-[#007AFF] text-white'
                  : 'bg-[#F2F2F7] text-[#1C1C1E] hover:bg-[#E5E5EA]'
              }`}
            >
              {isToday ? 'Today' : formattedDate}
            </button>

            <button
              onClick={() => changeDateByDays(1)}
              className="w-10 h-10 rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] flex items-center justify-center transition-colors active:scale-95"
              title="Next Day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between text-[13px] font-semibold mb-2">
            <span className="text-[#1C1C1E] tabular-nums">
              Logged: {currentHours} / {targetHours}h
            </span>
            <span className={`tabular-nums ${isTargetAchieved ? 'text-[#248A3D]' : 'text-[#007AFF]'}`}>
              {percent}% Complete
            </span>
          </div>

          <div className="w-full h-2.5 bg-[#E5E5EA] rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isTargetAchieved ? 'bg-[#34C759]' : 'bg-[#007AFF]'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
      </section>

      {/* 3 Study Blocks */}
      {progress && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <DailyTaskCard
            title="Main Study"
            targetHours={6}
            block={progress.blocks.mainStudy}
            availableSubjects={profile.subjects}
            onChange={(updated) => handleBlockChange('mainStudy', updated)}
            onSave={handleSave}
          />

          <DailyTaskCard
            title="Revision"
            targetHours={1}
            block={progress.blocks.revision}
            availableSubjects={profile.subjects}
            onChange={(updated) => handleBlockChange('revision', updated)}
            onSave={handleSave}
          />

          <DailyTaskCard
            title="Questions & DPP"
            targetHours={1}
            block={progress.blocks.questions}
            availableSubjects={profile.subjects}
            onChange={(updated) => handleBlockChange('questions', updated)}
            onSave={handleSave}
          />
        </div>
      )}

      {/* Save All Action */}
      <div className="pt-1">
        <button
          disabled={isSaving}
          onClick={handleSave}
          className={`w-full min-h-[48px] rounded-[14px] text-[15px] font-semibold flex items-center justify-center gap-2 transition-all active:scale-[0.985] ${
            saveSuccess
              ? 'bg-[#34C759] text-white'
              : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
          }`}
        >
          {saveSuccess ? (
            <>
              <CheckCircle2 className="w-5 h-5" />
              <span>Saved Successfully</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save All Daily Records'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
