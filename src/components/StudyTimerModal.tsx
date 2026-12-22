import React, { useState, useEffect, useRef } from 'react';
import { X, Play, Pause, RotateCcw, Check, Clock } from 'lucide-react';
import type { StudentId, StudentProfile, StudySession, TimerBlockType } from '../types';
import { recordStudySession, getStudySessions } from '../services/timerService';

interface StudyTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeStudent: StudentId;
  profile: StudentProfile;
  onSessionFinished?: () => void;
}

export const StudyTimerModal: React.FC<StudyTimerModalProps> = ({
  isOpen,
  onClose,
  activeStudent,
  profile,
  onSessionFinished,
}) => {
  const [selectedMinutes, setSelectedMinutes] = useState<number>(30);
  const [customMinutes, setCustomMinutes] = useState<string>('45');
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(30 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [initialSeconds, setInitialSeconds] = useState<number>(30 * 60);

  const [selectedBlock, setSelectedBlock] = useState<TimerBlockType>('MAIN STUDY');
  const [selectedSubject, setSelectedSubject] = useState<string>(profile.subjects[0] || 'PHYSICS');
  const [chapter, setChapter] = useState<string>('');

  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (profile.subjects?.length > 0 && !profile.subjects.includes(selectedSubject)) {
      setSelectedSubject(profile.subjects[0]);
    }
  }, [profile, selectedSubject]);

  useEffect(() => {
    if (isOpen) {
      loadSessions();
    }
  }, [isOpen, activeStudent]);

  const loadSessions = async () => {
    const data = await getStudySessions(activeStudent);
    setSessions(data);
  };

  useEffect(() => {
    if (isRunning && !isPaused) {
      timerRef.current = setInterval(() => {
        setTimeLeftSeconds((prev) => {
          if (prev <= 1) {
            if (timerRef.current) clearInterval(timerRef.current);
            setIsRunning(false);
            setIsPaused(false);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning, isPaused]);

  const setPreset = (mins: number) => {
    if (isRunning) return;
    setIsCustom(false);
    setSelectedMinutes(mins);
    setTimeLeftSeconds(mins * 60);
    setInitialSeconds(mins * 60);
    setIsPaused(false);
  };

  const applyCustomMinutes = () => {
    const mins = Math.max(1, Math.min(360, parseInt(customMinutes, 10) || 30));
    setIsCustom(true);
    setSelectedMinutes(mins);
    setTimeLeftSeconds(mins * 60);
    setInitialSeconds(mins * 60);
    setIsPaused(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsPaused(false);
    setTimeLeftSeconds(initialSeconds);
  };

  const handleFinishAndSave = async () => {
    const elapsedSeconds = initialSeconds - timeLeftSeconds;
    const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

    setIsSaving(true);
    try {
      await recordStudySession(activeStudent, {
        durationMinutes: elapsedMinutes,
        subject: selectedSubject,
        chapter: chapter.trim() || 'General Focus',
        blockType: selectedBlock,
      });

      handleReset();
      await loadSessions();
      onSessionFinished?.();
    } catch (err) {
      console.error('Error saving study session:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  const minutesDisplay = Math.floor(timeLeftSeconds / 60);
  const secondsDisplay = timeLeftSeconds % 60;
  const formattedTime = `${String(minutesDisplay).padStart(2, '0')}:${String(secondsDisplay).padStart(2, '0')}`;
  const progressPercent = initialSeconds > 0 ? ((initialSeconds - timeLeftSeconds) / initialSeconds) * 100 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-black/35 backdrop-blur-xs">
      <div className="bg-white w-full sm:max-w-md rounded-t-[28px] sm:rounded-[24px] shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        {/* Grabber on mobile */}
        <div className="sm:hidden pt-2.5 flex justify-center">
          <div className="w-10 h-1 rounded-full bg-[#D1D1D6]" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 py-3.5 border-b border-black/[0.06] flex items-center justify-between">
          <div>
            <p className="text-[12px] font-medium text-[#007AFF]">
              {profile.name} · {profile.exam}
            </p>
            <h3 className="text-[18px] font-bold text-[#1C1C1E] tracking-[-0.02em]">
              Focus Timer
            </h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#636366] transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Segmented Presets */}
          <div>
            <div className="p-[3px] bg-[#767680]/[0.12] rounded-[12px] grid grid-cols-4 gap-[3px]">
              {[
                { label: '25m', mins: 25 },
                { label: '50m', mins: 50 },
                { label: '90m', mins: 90 },
              ].map((preset) => (
                <button
                  key={preset.mins}
                  disabled={isRunning}
                  onClick={() => setPreset(preset.mins)}
                  className={`min-h-[34px] rounded-[9px] text-[13px] font-semibold transition-all disabled:opacity-40 ${
                    !isCustom && selectedMinutes === preset.mins
                      ? 'bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                      : 'text-[#636366] hover:text-[#1C1C1E]'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              <button
                disabled={isRunning}
                onClick={() => {
                  setIsCustom(true);
                  applyCustomMinutes();
                }}
                className={`min-h-[34px] rounded-[9px] text-[13px] font-semibold transition-all disabled:opacity-40 ${
                  isCustom
                    ? 'bg-white text-[#1C1C1E] shadow-[0_1px_2px_rgba(0,0,0,0.08)]'
                    : 'text-[#636366] hover:text-[#1C1C1E]'
                }`}
              >
                Custom
              </button>
            </div>

            {isCustom && !isRunning && (
              <div className="flex items-center gap-2 mt-2.5">
                <input
                  type="number"
                  min="1"
                  max="360"
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(e.target.value)}
                  placeholder="Minutes"
                  className="apple-input w-24 min-h-[38px] px-3 text-[14px] font-semibold tabular-nums"
                />
                <button
                  onClick={applyCustomMinutes}
                  className="px-4 min-h-[38px] rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold"
                >
                  Set Minutes
                </button>
              </div>
            )}
          </div>

          {/* Apple Clock Display */}
          <div className="bg-[#F2F2F7] rounded-[20px] p-6 text-center relative overflow-hidden">
            <div
              className="absolute bottom-0 left-0 top-0 bg-[#007AFF]/12 transition-all duration-1000 ease-linear pointer-events-none"
              style={{ width: `${progressPercent}%` }}
            />
            <div className="relative">
              <span className="text-[54px] font-light tracking-[-0.03em] text-[#1C1C1E] tabular-nums block leading-none">
                {formattedTime}
              </span>
              <div className="text-[12px] font-medium text-[#007AFF] mt-2">
                {isRunning ? (isPaused ? 'Focus Paused' : 'Deep Study Active') : 'Ready to Focus'}
              </div>
            </div>
          </div>

          {/* Block & Subject Selection */}
          <div className="space-y-3 bg-[#F2F2F7]/70 p-3.5 rounded-[16px]">
            <div>
              <label className="text-[12px] font-medium text-[#636366] block mb-1.5">
                Study Block
              </label>
              <div className="p-[3px] bg-[#767680]/[0.12] rounded-[10px] grid grid-cols-3 gap-[3px]">
                {(['MAIN STUDY', 'REVISION', 'QUESTIONS'] as TimerBlockType[]).map((block) => (
                  <button
                    key={block}
                    onClick={() => setSelectedBlock(block)}
                    className={`min-h-[32px] rounded-[7.5px] text-[12px] font-semibold transition-all ${
                      selectedBlock === block
                        ? 'bg-white text-[#1C1C1E] shadow-2xs'
                        : 'text-[#636366]'
                    }`}
                  >
                    {block === 'MAIN STUDY' ? 'Main' : block === 'REVISION' ? 'Revision' : 'Questions'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="text-[12px] font-medium text-[#636366] block mb-1">
                  Subject
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full min-h-[38px] px-2.5 rounded-[10px] bg-white border border-black/[0.08] text-[13px] font-medium text-[#1C1C1E] focus:outline-none focus:border-[#007AFF]"
                >
                  {profile.subjects.map((s) => (
                    <option key={s} value={s} className="bg-white">
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[12px] font-medium text-[#636366] block mb-1">
                  Chapter
                </label>
                <input
                  type="text"
                  value={chapter}
                  onChange={(e) => setChapter(e.target.value)}
                  placeholder="e.g. Thermodynamics"
                  className="w-full min-h-[38px] px-2.5 rounded-[10px] bg-white border border-black/[0.08] text-[13px] text-[#1C1C1E] placeholder:text-[#AEAEB2] focus:outline-none focus:border-[#007AFF]"
                />
              </div>
            </div>
          </div>

          {/* Primary Controls */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              {!isRunning ? (
                <button
                  onClick={() => {
                    setIsRunning(true);
                    setIsPaused(false);
                  }}
                  className="col-span-3 min-h-[46px] rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold flex items-center justify-center gap-2 active:scale-[0.985] transition-all"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Start Focus</span>
                </button>
              ) : isPaused ? (
                <>
                  <button
                    onClick={() => setIsPaused(false)}
                    className="col-span-2 min-h-[46px] rounded-[14px] bg-[#007AFF] hover:bg-[#0066D6] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Resume</span>
                  </button>
                  <button
                    onClick={handleReset}
                    className="min-h-[46px] rounded-[14px] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-[14px] font-semibold flex items-center justify-center gap-1 active:scale-[0.985] transition-all"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setIsPaused(true)}
                    className="col-span-2 min-h-[46px] rounded-[14px] bg-[#FF9500] hover:bg-[#E08600] text-white text-[15px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all"
                  >
                    <Pause className="w-4 h-4 fill-white" />
                    <span>Pause</span>
                  </button>
                  <button
                    onClick={handleReset}
                    className="min-h-[46px] rounded-[14px] bg-[#F2F2F7] hover:bg-[#E5E5EA] text-[#1C1C1E] text-[14px] font-semibold flex items-center justify-center gap-1 active:scale-[0.985] transition-all"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset</span>
                  </button>
                </>
              )}
            </div>

            {initialSeconds > timeLeftSeconds && (
              <button
                disabled={isSaving}
                onClick={handleFinishAndSave}
                className="w-full min-h-[46px] rounded-[14px] bg-[#34C759] hover:bg-[#2DB84E] text-white text-[14px] font-semibold flex items-center justify-center gap-1.5 active:scale-[0.985] transition-all disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{isSaving ? 'Logging Session...' : 'Finish & Credit Study Hours'}</span>
              </button>
            )}
          </div>

          {/* Session History */}
          <div className="pt-3 border-t border-black/[0.06]">
            <p className="text-[12px] font-semibold text-[#8E8E93] mb-2">
              Completed Today ({sessions.length})
            </p>

            {sessions.length === 0 ? (
              <div className="p-4 rounded-[14px] bg-[#F2F2F7]/70 text-center">
                <Clock className="w-5 h-5 text-[#8E8E93] mx-auto mb-1 stroke-[1.6]" />
                <p className="text-[13px] text-[#8E8E93]">
                  No focus sessions logged today yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-black/[0.06] rounded-[14px] bg-[#F2F2F7]/70 px-3.5 max-h-36 overflow-y-auto">
                {sessions.slice(0, 6).map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between text-[13px]">
                    <div className="min-w-0">
                      <span className="font-semibold text-[#1C1C1E]">{s.subject}</span>
                      <span className="text-[#8E8E93] text-[12px]"> · {s.blockType}</span>
                      <span className="text-[12px] text-[#636366] block truncate max-w-[190px]">
                        {s.chapter}
                      </span>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-semibold text-[#007AFF] block tabular-nums">
                        +{s.durationMinutes}m
                      </span>
                      <span className="text-[11px] text-[#8E8E93] tabular-nums">
                        {new Date(s.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
