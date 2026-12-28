import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { useApp } from './AppContext';
import { getTodayStr } from '../data/jeeDefaults';
import { logStudySession } from '../services/jeeStore';
import {
  AMBIENT_SOUND_OPTIONS,
  ambientAudio,
  type AmbientSoundId,
} from '../services/ambientAudio';
import type { StudySessionType } from '../types/jee';

export type PomodoroPhase = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';

export interface PomodoroPrefs {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLong: number;
  autoStartBreak: boolean;
  autoLogFirestore: boolean;
  soundId: AmbientSoundId;
  volume: number;
}

const PREFS_STORAGE_KEY = 'studysync_pomodoro_prefs_v1';

const DEFAULT_PREFS: PomodoroPrefs = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLong: 4,
  autoStartBreak: false,
  autoLogFirestore: true,
  soundId: 'off',
  volume: 0.35,
};

export const PHASE_META: Record<
  PomodoroPhase,
  { label: string; short: string; color: string; endColor: string }
> = {
  FOCUS: { label: 'Focus Session', short: 'Focus', color: '#2563EB', endColor: '#4F46E5' },
  SHORT_BREAK: { label: 'Short Break', short: 'Short Break', color: '#0D9488', endColor: '#0284C7' },
  LONG_BREAK: { label: 'Long Break', short: 'Long Break', color: '#7C3AED', endColor: '#C026D3' },
};

function loadPrefs(): PomodoroPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<PomodoroPrefs>;
    return {
      focusMinutes: Math.max(5, Math.min(120, Number(parsed.focusMinutes) || DEFAULT_PREFS.focusMinutes)),
      shortBreakMinutes: Math.max(1, Math.min(30, Number(parsed.shortBreakMinutes) || DEFAULT_PREFS.shortBreakMinutes)),
      longBreakMinutes: Math.max(5, Math.min(45, Number(parsed.longBreakMinutes) || DEFAULT_PREFS.longBreakMinutes)),
      cyclesBeforeLong: Math.max(2, Math.min(6, Number(parsed.cyclesBeforeLong) || DEFAULT_PREFS.cyclesBeforeLong)),
      autoStartBreak: Boolean(parsed.autoStartBreak),
      autoLogFirestore: parsed.autoLogFirestore !== false,
      soundId: AMBIENT_SOUND_OPTIONS.some((o) => o.id === parsed.soundId)
        ? (parsed.soundId as AmbientSoundId)
        : 'off',
      volume: Math.max(0, Math.min(1, typeof parsed.volume === 'number' ? parsed.volume : DEFAULT_PREFS.volume)),
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function formatTimeHHMM(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

interface PomodoroContextValue {
  prefs: PomodoroPrefs;
  setPrefs: React.Dispatch<React.SetStateAction<PomodoroPrefs>>;
  phase: PomodoroPhase;
  secondsLeft: number;
  totalSeconds: number;
  progress: number;
  running: boolean;
  hasElapsed: boolean;
  elapsedFocusSeconds: number;
  completedInRound: number;
  muted: boolean;
  setMuted: React.Dispatch<React.SetStateAction<boolean>>;
  logging: boolean;
  subjectId: string;
  setSubjectId: React.Dispatch<React.SetStateAction<string>>;
  sessionType: StudySessionType;
  setSessionType: React.Dispatch<React.SetStateAction<StudySessionType>>;
  toggleRun: () => void;
  resetTimer: () => void;
  switchPhase: (next: PomodoroPhase) => void;
  applyProfile: (focus: number, short: number, long: number) => void;
  manualLog: () => Promise<void>;
  updateInterval: (field: 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'cyclesBeforeLong', value: number) => void;
  selectSound: (soundId: AmbientSoundId) => void;
}

const PomodoroContext = createContext<PomodoroContextValue | null>(null);

export const PomodoroProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { snapshot, toast } = useApp();

  const [prefs, setPrefs] = useState<PomodoroPrefs>(loadPrefs);
  const [phase, setPhase] = useState<PomodoroPhase>('FOCUS');
  const [secondsLeft, setSecondsLeft] = useState(() => loadPrefs().focusMinutes * 60);
  const [running, setRunning] = useState(false);
  const [completedInRound, setCompletedInRound] = useState(0);
  const [muted, setMuted] = useState(false);
  const [logging, setLogging] = useState(false);
  const [elapsedFocusSeconds, setElapsedFocusSeconds] = useState(0);

  const [subjectId, setSubjectId] = useState(snapshot.subjects[0]?.id || 'sub_physics');
  const [sessionType, setSessionType] = useState<StudySessionType>('SELF_STUDY');

  const sessionStartRef = useRef<Date | null>(null);
  const elapsedFocusSecRef = useRef(0);
  const completionGuardRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    if (snapshot.subjects.length > 0 && !snapshot.subjects.some((s) => s.id === subjectId)) {
      setSubjectId(snapshot.subjects[0].id);
    }
  }, [snapshot.subjects, subjectId]);

  const phaseDurationMinutes =
    phase === 'FOCUS'
      ? prefs.focusMinutes
      : phase === 'SHORT_BREAK'
        ? prefs.shortBreakMinutes
        : prefs.longBreakMinutes;

  const totalSeconds = phaseDurationMinutes * 60;
  const progress = Math.max(0, Math.min(1, 1 - secondsLeft / Math.max(1, totalSeconds)));
  const hasElapsed = secondsLeft < totalSeconds && secondsLeft > 0;

  // Ambient audio lifecycle synced with global running state
  useEffect(() => {
    if (running && phase === 'FOCUS' && prefs.soundId !== 'off' && !muted) {
      ambientAudio.play(prefs.soundId, prefs.volume);
    } else if (!running || muted || prefs.soundId === 'off' || phase !== 'FOCUS') {
      ambientAudio.stop();
    }
  }, [running, phase, prefs.soundId, prefs.volume, muted]);

  useEffect(() => {
    ambientAudio.setVolume(muted ? 0 : prefs.volume);
  }, [muted, prefs.volume]);

  useEffect(() => {
    return () => {
      ambientAudio.stop();
    };
  }, []);

  const persistFocusMinutes = useCallback(
    async (minutesToLog: number, reason: 'auto' | 'manual') => {
      const clamped = Math.max(1, Math.min(720, Math.round(minutesToLog)));
      const started = sessionStartRef.current || new Date(Date.now() - clamped * 60_000);
      setLogging(true);
      try {
        await logStudySession({
          date: getTodayStr(),
          subjectId,
          durationMinutes: clamped,
          sessionType,
          startedAt: formatTimeHHMM(started),
          startHour: started.getHours(),
          notes:
            reason === 'auto'
              ? `Completed ${clamped}m Pomodoro focus session`
              : `Logged ${clamped}m from Pomodoro timer`,
        });
        const subName = snapshot.subjects.find((s) => s.id === subjectId)?.shortName || 'Study';
        toast(`Saved ${clamped}m ${subName} session to your study log & Firestore.`, 'success');
      } catch (err) {
        console.warn('Failed to log Pomodoro session:', err);
        toast('Could not save Pomodoro session right now.', 'error');
      } finally {
        setLogging(false);
        sessionStartRef.current = null;
        elapsedFocusSecRef.current = 0;
        setElapsedFocusSeconds(0);
      }
    },
    [sessionType, snapshot.subjects, subjectId, toast]
  );

  const handlePhaseCompleted = useCallback(
    (finishedPhase: PomodoroPhase) => {
      if (completionGuardRef.current) return;
      completionGuardRef.current = true;
      setRunning(false);
      ambientAudio.stop();

      ambientAudio.playChime(finishedPhase === 'FOCUS' ? 'focus_done' : 'break_done');

      if (finishedPhase === 'FOCUS') {
        try {
          void confetti({
            particleCount: 55,
            spread: 68,
            origin: { y: 0.68 },
            colors: ['#2563EB', '#4F46E5', '#0D9488', '#F59E0B', '#EC4899'],
          });
        } catch {
          // ignore confetti errors
        }

        const completedMinutes = Math.max(
          1,
          Math.round(Math.max(elapsedFocusSecRef.current, prefs.focusMinutes * 60) / 60)
        );
        if (prefs.autoLogFirestore) {
          void persistFocusMinutes(completedMinutes, 'auto');
        } else {
          sessionStartRef.current = null;
          elapsedFocusSecRef.current = 0;
          setElapsedFocusSeconds(0);
          toast(`Focus block complete (${completedMinutes}m)!`, 'success');
        }

        const nextCount = completedInRound + 1;
        const isLongBreak = nextCount >= prefs.cyclesBeforeLong;
        setCompletedInRound(isLongBreak ? 0 : nextCount);

        const nextPhase: PomodoroPhase = isLongBreak ? 'LONG_BREAK' : 'SHORT_BREAK';
        const nextDur = (isLongBreak ? prefs.longBreakMinutes : prefs.shortBreakMinutes) * 60;
        setPhase(nextPhase);
        setSecondsLeft(nextDur);
        if (prefs.autoStartBreak) {
          window.setTimeout(() => {
            completionGuardRef.current = false;
            setRunning(true);
          }, 250);
          return;
        }
      } else {
        setPhase('FOCUS');
        setSecondsLeft(prefs.focusMinutes * 60);
        toast('Break finished. Ready for your next focus block!', 'info');
      }

      window.setTimeout(() => {
        completionGuardRef.current = false;
      }, 250);
    },
    [completedInRound, persistFocusMinutes, prefs, toast]
  );

  // Global countdown tick persists across view navigation
  useEffect(() => {
    if (!running) return;
    if (phase === 'FOCUS' && !sessionStartRef.current) {
      sessionStartRef.current = new Date();
    }
    const id = window.setInterval(() => {
      if (phase === 'FOCUS') {
        elapsedFocusSecRef.current += 1;
        setElapsedFocusSeconds(elapsedFocusSecRef.current);
      }
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => handlePhaseCompleted(phase), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase, handlePhaseCompleted]);

  const toggleRun = useCallback(() => {
    setRunning((prev) => {
      const next = !prev;
      if (next && phase === 'FOCUS' && !sessionStartRef.current) {
        sessionStartRef.current = new Date();
      }
      return next;
    });
  }, [phase]);

  const switchPhase = useCallback(
    (next: PomodoroPhase) => {
      setRunning(false);
      ambientAudio.stop();
      setPhase(next);
      const dur =
        next === 'FOCUS'
          ? prefs.focusMinutes
          : next === 'SHORT_BREAK'
            ? prefs.shortBreakMinutes
            : prefs.longBreakMinutes;
      setSecondsLeft(dur * 60);
      if (next !== 'FOCUS') {
        sessionStartRef.current = null;
        elapsedFocusSecRef.current = 0;
        setElapsedFocusSeconds(0);
      }
    },
    [prefs.focusMinutes, prefs.longBreakMinutes, prefs.shortBreakMinutes]
  );

  const applyProfile = useCallback(
    (focus: number, short: number, long: number) => {
      setRunning(false);
      ambientAudio.stop();
      setPrefs((p) => ({ ...p, focusMinutes: focus, shortBreakMinutes: short, longBreakMinutes: long }));
      const nextDur = phase === 'FOCUS' ? focus : phase === 'SHORT_BREAK' ? short : long;
      setSecondsLeft(nextDur * 60);
    },
    [phase]
  );

  const resetTimer = useCallback(() => {
    setRunning(false);
    ambientAudio.stop();
    setSecondsLeft(totalSeconds);
    sessionStartRef.current = null;
    elapsedFocusSecRef.current = 0;
    setElapsedFocusSeconds(0);
  }, [totalSeconds]);

  const manualLog = useCallback(async () => {
    const mins = Math.floor(elapsedFocusSecRef.current / 60);
    if (mins < 1) {
      toast('Run at least 1 minute of focus before logging.', 'info');
      return;
    }
    setRunning(false);
    ambientAudio.stop();
    await persistFocusMinutes(mins, 'manual');
    setSecondsLeft(totalSeconds);
  }, [persistFocusMinutes, toast, totalSeconds]);

  const updateInterval = useCallback(
    (
      field: 'focusMinutes' | 'shortBreakMinutes' | 'longBreakMinutes' | 'cyclesBeforeLong',
      value: number
    ) => {
      const clamped =
        field === 'focusMinutes'
          ? Math.max(5, Math.min(120, value || 25))
          : field === 'shortBreakMinutes'
            ? Math.max(1, Math.min(30, value || 5))
            : field === 'longBreakMinutes'
              ? Math.max(5, Math.min(45, value || 15))
              : Math.max(2, Math.min(6, value || 4));
      setPrefs((p) => ({ ...p, [field]: clamped }));
      if (!running) {
        if (field === 'focusMinutes' && phase === 'FOCUS') setSecondsLeft(clamped * 60);
        if (field === 'shortBreakMinutes' && phase === 'SHORT_BREAK') setSecondsLeft(clamped * 60);
        if (field === 'longBreakMinutes' && phase === 'LONG_BREAK') setSecondsLeft(clamped * 60);
      }
    },
    [phase, running]
  );

  const selectSound = useCallback(
    (soundId: AmbientSoundId) => {
      setMuted(false);
      setPrefs((p) => ({ ...p, soundId }));
      if (soundId !== 'off' && running && phase === 'FOCUS') {
        ambientAudio.play(soundId, prefs.volume);
      } else if (soundId === 'off') {
        ambientAudio.stop();
      }
    },
    [phase, prefs.volume, running]
  );

  return (
    <PomodoroContext.Provider
      value={{
        prefs,
        setPrefs,
        phase,
        secondsLeft,
        totalSeconds,
        progress,
        running,
        hasElapsed,
        elapsedFocusSeconds,
        completedInRound,
        muted,
        setMuted,
        logging,
        subjectId,
        setSubjectId,
        sessionType,
        setSessionType,
        toggleRun,
        resetTimer,
        switchPhase,
        applyProfile,
        manualLog,
        updateInterval,
        selectSound,
      }}
    >
      {children}
    </PomodoroContext.Provider>
  );
};

export function usePomodoro() {
  const ctx = useContext(PomodoroContext);
  if (!ctx) throw new Error('usePomodoro must be used inside PomodoroProvider');
  return ctx;
}
