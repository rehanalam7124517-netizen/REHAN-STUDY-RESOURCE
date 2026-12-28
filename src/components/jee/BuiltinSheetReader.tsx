import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Target,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AiStudyHelperModal } from './AiStudyHelperModal';
import { addMistakeLog } from '../../services/jeeStore';
import type { AiExplainRequest } from '../../services/aiStudyService';
import type {
  BuiltinPracticeSheet,
  PracticeQuestion,
  PracticeSheetSubject,
} from '../../types/practiceSheet';
import {
  clearSheetSession,
  evaluateQuestionResponse,
  evaluateSubjectiveSubParts,
  formatElapsedTime,
  hasAnySubAnswer,
  isQuestionAnswered,
  isQuestionGradable,
  loadSheetSession,
  normalizeMulti,
  parseSubAnswersMap,
  saveSheetSession,
  summarizeSheetSession,
  type SheetProgressMap,
  type SheetSessionState,
} from '../../data/builtinPracticeSheets';
import { VennDiagramSvg } from './VennDiagramSvg';
import { SheetFigureSvg } from './SheetFigureSvg';

type FilterMode = 'ALL' | 'ANSWERED' | 'LEFT' | 'CORRECT' | 'WRONG' | 'SKIPPED';

interface BuiltinSheetReaderProps {
  sheet: BuiltinPracticeSheet;
  onBack: () => void;
  toast: (msg: string, tone?: 'info' | 'success' | 'error') => void;
  onRequestReset?: (onConfirm: () => void) => void;
}

const SUBJECT_BANNER_TONE: Record<PracticeSheetSubject, string> = {
  MATHEMATICS: 'violet',
  PHYSICS: 'blue',
  PHYSICAL_CHEMISTRY: 'teal',
  INORGANIC_CHEMISTRY: 'amber',
  ORGANIC_CHEMISTRY: 'rose',
};

const SUBJECT_SYMBOLS: Record<PracticeSheetSubject, string[]> = {
  MATHEMATICS: ['{ }', '∪', '∩', 'Δ', '⊆', '∅'],
  PHYSICS: ['F=ma', 'ω', 'Δ', '∫', 'λ', 'π'],
  PHYSICAL_CHEMISTRY: ['ΔG', 'pH', 'K', 'mol', 'α', 'E°'],
  INORGANIC_CHEMISTRY: ['sp³', 'μ', 'd²sp³', 'VSEPR', 'Z', 'EN'],
  ORGANIC_CHEMISTRY: ['C=C', 'E/Z', 'R/S', 'σ', 'π', 'Ph'],
};

function getPerformanceMeta(scorePct: number): { label: string; color: string; message: string } {
  if (scorePct >= 85) {
    return {
      label: 'Outstanding!',
      color: '#0D9488',
      message: 'Concept rock-solid hai! Aage ke tough JEE problems ke liye bilkul ready ho.',
    };
  }
  if (scorePct >= 65) {
    return {
      label: 'Strong Grip!',
      color: '#2563EB',
      message: 'Bahut badhiya score — bas galat wale questions ek baar revise kar lo.',
    };
  }
  if (scorePct >= 40) {
    return {
      label: 'Good Attempt!',
      color: '#D97706',
      message: 'Achi shuruat hai! Niche solutions dekh kar apni mistakes pakad lo.',
    };
  }
  return {
    label: 'Revision Needed',
    color: '#E11D48',
    message: 'Tension mat lo — solutions padho aur dobara reattempt karke score boost karo!',
  };
}

export const BuiltinSheetReader: React.FC<BuiltinSheetReaderProps> = ({
  sheet,
  onBack,
  toast,
  onRequestReset,
}) => {
  const { setActiveHeaderTimer } = useApp();
  const [session, setSession] = useState<SheetSessionState>(() => loadSheetSession(sheet.id));
  // Manual start: timer stays stopped until user explicitly clicks Start Timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [showSolutionsInReview, setShowSolutionsInReview] = useState(true);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [loggedMistakes, setLoggedMistakes] = useState<Record<number, boolean>>({});
  const [aiExplainReq, setAiExplainReq] = useState<{ title: string; req: AiExplainRequest } | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const questionsStartRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const mapSheetSubject = (sub: PracticeSheetSubject): 'PHYSICS' | 'CHEMISTRY' | 'MATHS' => {
    if (sub === 'PHYSICS') return 'PHYSICS';
    if (sub === 'MATHEMATICS') return 'MATHS';
    return 'CHEMISTRY';
  };

  const handleLogMistake = async (q: PracticeQuestion, userAnswerText: string) => {
    if (loggedMistakes[q.num]) return;
    await addMistakeLog({
      subject: mapSheetSubject(sheet.subject),
      errorType: 'CONCEPT',
      topic: `${sheet.title} · Q${q.num}`,
      whatWentWrong: `${q.stem.slice(0, 220)}${userAnswerText ? ` (My answer: ${userAnswerText})` : ''}`,
      fixNote: `Correct: ${q.answerLabel}. ${q.solution.slice(0, 240)}`,
    });
    setLoggedMistakes((prev) => ({ ...prev, [q.num]: true }));
    toast(`Q${q.num} sent to your Mistake Log!`, 'success');
  };

  const summary = useMemo(() => summarizeSheetSession(sheet, session), [sheet, session]);
  const isSubmitted = session.submitted;

  const bannerTone = SUBJECT_BANNER_TONE[sheet.subject] || 'violet';
  const [symA, symB, symC, symD, symE, symF] =
    SUBJECT_SYMBOLS[sheet.subject] || SUBJECT_SYMBOLS.MATHEMATICS;

  const toggleTimer = useCallback(() => {
    if (sessionRef.current.submitted) return;
    setTimerRunning((prev) => !prev);
  }, []);

  // Push live timer readout directly into sticky top app header
  useEffect(() => {
    setActiveHeaderTimer({
      formatted: formatElapsedTime(session.elapsedSeconds),
      running: timerRunning && !isSubmitted,
      submitted: isSubmitted,
      onToggle: toggleTimer,
    });
  }, [session.elapsedSeconds, timerRunning, isSubmitted, toggleTimer, setActiveHeaderTimer]);

  // Clear header timer when leaving the practice sheet
  useEffect(() => {
    return () => {
      setActiveHeaderTimer(null);
      saveSheetSession(sheet.id, sessionRef.current);
    };
  }, [setActiveHeaderTimer, sheet.id]);

  // Live timer ticks only after user taps Start
  useEffect(() => {
    if (isSubmitted || !timerRunning) return;
    const id = window.setInterval(() => {
      setSession((prev) => {
        if (prev.submitted) return prev;
        const next: SheetSessionState = {
          ...prev,
          elapsedSeconds: prev.elapsedSeconds + 1,
        };
        if (next.elapsedSeconds % 5 === 0) {
          saveSheetSession(sheet.id, next);
        }
        return next;
      });
    }, 1000);

    return () => {
      window.clearInterval(id);
      saveSheetSession(sheet.id, sessionRef.current);
    };
  }, [isSubmitted, timerRunning, sheet.id]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) saveSheetSession(sheet.id, sessionRef.current);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [sheet.id]);

  const updateAnswers = (updater: (prev: SheetProgressMap) => SheetProgressMap) => {
    if (session.submitted) return;
    setSession((prev) => {
      const next: SheetSessionState = {
        ...prev,
        answers: updater(prev.answers),
      };
      saveSheetSession(sheet.id, next);
      return next;
    });
  };

  const handleSelectMcq = (q: PracticeQuestion, optionId: string) => {
    if (isSubmitted) return;
    updateAnswers((prev) => {
      if (prev[q.num]?.selected === optionId) {
        const copy = { ...prev };
        delete copy[q.num];
        return copy;
      }
      return {
        ...prev,
        [q.num]: { selected: optionId, checked: true },
      };
    });
  };

  const handleToggleMulti = (q: PracticeQuestion, optionId: string) => {
    if (isSubmitted) return;
    updateAnswers((prev) => {
      const raw = prev[q.num]?.selected || '';
      const current = raw ? raw.split(',').filter(Boolean) : [];
      const exists = current.includes(optionId);
      const updated = exists ? current.filter((x) => x !== optionId) : [...current, optionId].sort();
      if (!updated.length) {
        const copy = { ...prev };
        delete copy[q.num];
        return copy;
      }
      return {
        ...prev,
        [q.num]: { selected: updated.join(','), checked: true },
      };
    });
  };

  const handleChangeNumerical = (q: PracticeQuestion, value: string) => {
    if (isSubmitted) return;
    updateAnswers((prev) => {
      if (!value.trim()) {
        const copy = { ...prev };
        delete copy[q.num];
        return copy;
      }
      return {
        ...prev,
        [q.num]: { selected: value, checked: true },
      };
    });
  };

  const handleToggleSubjectiveMark = (q: PracticeQuestion) => {
    if (isSubmitted) return;
    updateAnswers((prev) => {
      if (prev[q.num]?.selected === 'PROVED') {
        const copy = { ...prev };
        delete copy[q.num];
        return copy;
      }
      return {
        ...prev,
        [q.num]: { selected: 'PROVED', checked: true },
      };
    });
  };

  const handleChangeSubPart = (q: PracticeQuestion, idx: number, value: string) => {
    if (isSubmitted) return;
    updateAnswers((prev) => {
      const map = { ...parseSubAnswersMap(prev[q.num]?.selected) };
      if (!value.trim()) {
        delete map[idx];
      } else {
        map[idx] = value;
      }
      const serialized = JSON.stringify(map);
      if (!hasAnySubAnswer(serialized)) {
        const copy = { ...prev };
        delete copy[q.num];
        return copy;
      }
      return {
        ...prev,
        [q.num]: { selected: serialized, checked: true },
      };
    });
  };

  const finalizeSubmit = () => {
    setConfirmSubmitOpen(false);
    setTimerRunning(false);

    const gradedAnswers: SheetProgressMap = {};
    let correctCount = 0;
    let gradedCount = 0;

    for (const q of sheet.questions) {
      const prevEntry = session.answers[q.num];
      const hasVal = isQuestionAnswered(q, prevEntry);
      if (isQuestionGradable(q)) gradedCount += 1;

      if (hasVal) {
        const correct = evaluateQuestionResponse(q, prevEntry?.selected);
        if (correct) correctCount += 1;
        gradedAnswers[q.num] = {
          selected: prevEntry?.selected,
          checked: true,
          correct,
        };
      }
    }

    const next: SheetSessionState = {
      answers: gradedAnswers,
      elapsedSeconds: session.elapsedSeconds,
      submitted: true,
      submittedAt: Date.now(),
    };
    setSession(next);
    saveSheetSession(sheet.id, next);
    setShowSolutionsInReview(true);
    setFilter('ALL');

    const scorePct = gradedCount ? Math.round((correctCount / gradedCount) * 100) : 0;
    toast(`Sheet submitted! Score: ${correctCount}/${gradedCount} (${scorePct}%)`, 'success');

    if (scorePct >= 50) {
      try {
        void confetti({
          particleCount: 65,
          spread: 72,
          origin: { y: 0.6 },
          colors: ['#7C3AED', '#2563EB', '#0D9488', '#F59E0B', '#EC4899'],
        });
      } catch {
        // Ignore confetti errors
      }
    }

    window.setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleSubmitClick = () => {
    const leftCount = Math.max(0, summary.total - summary.attempted);
    if (leftCount > 0) {
      setConfirmSubmitOpen(true);
      return;
    }
    finalizeSubmit();
  };

  const doReset = () => {
    clearSheetSession(sheet.id);
    setSession({
      answers: {},
      elapsedSeconds: 0,
      submitted: false,
    });
    setTimerRunning(false);
    setFilter('ALL');
    setConfirmSubmitOpen(false);
    toast('Sheet reset — tap Start Timer whenever ready!', 'info');
  };

  const handleResetClick = () => {
    if (onRequestReset) {
      onRequestReset(doReset);
    } else {
      doReset();
    }
  };

  const visibleQuestions = useMemo(() => {
    return sheet.questions.filter((q) => {
      const entry = session.answers[q.num];
      const hasAnswer = isQuestionAnswered(q, entry);
      const isGraded = isQuestionGradable(q);
      if (filter === 'ALL') return true;
      if (filter === 'ANSWERED') return hasAnswer;
      if (filter === 'LEFT') return !hasAnswer;
      if (filter === 'CORRECT') return isSubmitted && isGraded && hasAnswer && entry?.correct === true;
      if (filter === 'WRONG') return isSubmitted && isGraded && hasAnswer && entry?.correct === false;
      if (filter === 'SKIPPED') return isSubmitted && isGraded && !hasAnswer;
      return true;
    });
  }, [sheet.questions, session.answers, filter, isSubmitted]);

  const leftCount = Math.max(0, summary.total - summary.attempted);
  const scorePct = summary.gradedTotal
    ? Math.round((summary.correct / summary.gradedTotal) * 100)
    : 0;
  const perfMeta = getPerformanceMeta(scorePct);
  const avgSecPerQ =
    summary.attempted > 0 ? Math.round(summary.elapsedSeconds / summary.attempted) : 0;

  return (
    <div className="w-full px-3 sm:px-5 lg:px-8 space-y-6 pb-14">
      {/* Rich decorated hero banner — background kept, Submit moved to bottom */}
      <header
        className={`ss-banner ss-banner-${bannerTone} ss-banner-sheen relative overflow-hidden rounded-[22px] p-4 sm:p-6 lg:p-7 text-white shadow-lg space-y-5 w-full`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/80 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 bottom-0 h-px bg-gradient-to-r from-transparent via-[#99F6E4]/65 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-14 -top-14 w-48 h-48 rounded-full bg-white/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-16 w-56 h-56 rounded-full bg-white/20 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 -top-10 -translate-x-1/2 w-64 h-24 rounded-full bg-[#FDE68A]/18 blur-2xl"
        />

        {/* Subtle corner geometric framing ticks */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none select-none absolute left-3 top-3 w-4 h-4 text-white/45"
        >
          <path d="M1 11V1h10" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="pointer-events-none select-none absolute right-3 bottom-3 w-4 h-4 text-[#FDE68A]/55"
        >
          <path d="M23 13v10H13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>

        {/* Academic geometric SVG collage */}
        <svg
          aria-hidden="true"
          viewBox="0 0 720 200"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.26]"
        >
          <defs>
            <pattern id="ss-hero-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="white" fillOpacity="0.4" />
            </pattern>
          </defs>
          <rect x="0" y="0" width="220" height="200" fill="url(#ss-hero-dots)" opacity="0.45" />
          <g fill="none" stroke="white" strokeWidth="1.2">
            <line x1="0" y1="100" x2="720" y2="100" strokeDasharray="3 9" strokeOpacity="0.32" />
            <line x1="210" y1="0" x2="210" y2="200" strokeDasharray="3 9" strokeOpacity="0.24" />
            <line x1="510" y1="0" x2="510" y2="200" strokeDasharray="3 9" strokeOpacity="0.24" />
            <circle cx="52" cy="142" r="22" strokeOpacity="0.48" />
            <circle cx="76" cy="142" r="22" strokeOpacity="0.48" strokeDasharray="4 3" />
            <path
              d="M120,162 Q175,112 230,162 T340,162 T450,162"
              stroke="#99F6E4"
              strokeOpacity="0.6"
              strokeWidth="1.4"
            />
            <path
              d="M140,48 Q195,90 250,48"
              stroke="#FDE68A"
              strokeOpacity="0.4"
              strokeWidth="1.1"
              strokeDasharray="4 4"
            />
            <circle cx="595" cy="96" r="78" strokeDasharray="2 7" strokeOpacity="0.36" />
            <circle cx="595" cy="96" r="64" strokeDasharray="5 6" strokeOpacity="0.58" />
            <circle cx="574" cy="96" r="36" strokeWidth="1.4" />
            <circle cx="618" cy="96" r="36" strokeWidth="1.4" strokeDasharray="5 4" />
            <ellipse cx="596" cy="96" rx="86" ry="28" transform="rotate(-18 596 96)" strokeOpacity="0.65" />
            <ellipse cx="596" cy="96" rx="86" ry="28" transform="rotate(22 596 96)" stroke="#99F6E4" strokeOpacity="0.35" strokeDasharray="4 5" />
            <circle cx="596" cy="96" r="6" fill="#99F6E4" fillOpacity="0.95" stroke="none" />
            <polyline points="260,34 316,18 386,44 452,24" strokeDasharray="4 5" strokeOpacity="0.45" />
            <circle cx="316" cy="18" r="3" fill="#FDE68A" fillOpacity="0.95" stroke="none" />
            <circle cx="386" cy="44" r="3" fill="#99F6E4" fillOpacity="0.95" stroke="none" />
            <circle cx="452" cy="24" r="2.5" fill="#F9A8D4" fillOpacity="0.95" stroke="none" />
            <circle cx="662" cy="152" r="3.5" fill="white" fillOpacity="0.95" stroke="none" />
          </g>
          <path fill="#FDE68A" className="ss-twinkle" d="M352 72l2.4 5.8 5.8 2.4-5.8 2.4-2.4 5.8-2.4-5.8-5.8-2.4 5.8-2.4z" />
          <path fill="white" className="ss-twinkle" d="M668 30l2.2 5 5 2.2-5 2.2-2.2 5-2.2-5-5-2.2 5-2.2z" />
          <path fill="#99F6E4" d="M138 42l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" />
          <path fill="#F9A8D4" d="M478 142l2 4.4 4.4 2-4.4 2-2 4.4-2-4.4-4.4-2 4.4-2z" />
          <path fill="#FDE68A" d="M88 32l1.6 3.8 3.8 1.6-3.8 1.6-1.6 3.8-1.6-3.8-3.8-1.6 3.8-1.6z" />
          <text x="168" y="38" fill="white" fillOpacity="0.78" fontSize="17" fontWeight="800">{symA}</text>
          <text x="530" y="42" fill="#FDE68A" fillOpacity="0.92" fontSize="19" fontWeight="800">{symB}</text>
          <text x="646" y="138" fill="#99F6E4" fillOpacity="0.9" fontSize="19" fontWeight="800">{symC}</text>
          <text x="466" y="88" fill="white" fillOpacity="0.8" fontSize="18" fontWeight="800">{symD}</text>
          <text x="278" y="176" fill="#FDE68A" fillOpacity="0.8" fontSize="16" fontWeight="700">{symE}</text>
          <text x="394" y="176" fill="white" fillOpacity="0.75" fontSize="17" fontWeight="700">{symF}</text>
          <text x="34" y="72" fill="#99F6E4" fillOpacity="0.5" fontSize="22" fontWeight="800">∑</text>
          <text x="424" y="130" fill="#FDE68A" fillOpacity="0.45" fontSize="21" fontWeight="800">∫</text>
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none select-none absolute -right-6 -top-6 w-32 h-32 opacity-[0.2] ss-spin-slow hidden sm:block"
        >
          <circle cx="60" cy="60" r="46" fill="none" stroke="white" strokeWidth="1.2" strokeDasharray="5 7" />
          <circle cx="60" cy="60" r="32" fill="none" stroke="#99F6E4" strokeWidth="0.9" strokeDasharray="2 5" />
          <circle cx="60" cy="14" r="3" fill="#FDE68A" />
          <circle cx="106" cy="60" r="2.5" fill="#99F6E4" />
        </svg>

        {/* Top row: back + subject pill + title */}
        <div className="relative z-10 flex items-start gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/18 hover:bg-white/28 border border-white/40 text-white flex items-center justify-center shrink-0 mt-0.5 transition-colors shadow-sm"
            aria-label="Back to sheets"
          >
            <ArrowLeft size={17} />
          </button>

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 border border-white/35 text-[11px] font-bold text-white tracking-wide">
                <Sparkles size={11} className="text-[#FDE68A]" /> {sheet.subjectLabel}
              </span>
              <span className="text-[11px] font-semibold text-white/90 tabular-nums">
                {summary.total} Questions · {isSubmitted ? 'Result Ready' : 'Full-Page Sheet'}
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-[26px] lg:text-[28px] font-extrabold tracking-tight leading-tight text-white">
              {sheet.title}
            </h2>
            <p className="text-xs sm:text-[13.5px] text-white/90 leading-relaxed max-w-3xl">
              {isSubmitted
                ? 'All answers and step-by-step solutions are now revealed below.'
                : 'Tap Start Timer when you begin. Type final answers for solve/numerical questions — Submit button is at the bottom!'}
            </p>
          </div>
        </div>

        {/* KPI bar + Start/Pause Timer control (NO Submit here) */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          {!isSubmitted ? (
            <div className="inline-flex items-center justify-between sm:justify-start gap-4 sm:gap-5 px-4 py-2.5 rounded-2xl bg-white/16 border border-white/30 tabular-nums w-full sm:w-fit">
              <div>
                <p className="text-base sm:text-lg font-extrabold text-white leading-none">
                  {summary.attempted}
                  <span className="text-[11px] font-semibold text-white/80">/{summary.total}</span>
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85 mt-1">
                  Answered
                </p>
              </div>
              <div className="h-7 w-px bg-white/30" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#FDE68A] leading-none">
                  {leftCount}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85 mt-1">
                  Remaining
                </p>
              </div>
              <div className="h-7 w-px bg-white/30" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#99F6E4] leading-none font-mono">
                  {formatElapsedTime(session.elapsedSeconds)}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85 mt-1">
                  {timerRunning ? 'Running' : 'Stopped'}
                </p>
              </div>
            </div>
          ) : (
            <div className="inline-flex items-center justify-between sm:justify-start gap-4 sm:gap-5 px-4 py-2.5 rounded-2xl bg-white/16 border border-white/30 tabular-nums w-full sm:w-fit">
              <div>
                <p className="text-base sm:text-lg font-extrabold text-white leading-none">
                  {summary.correct}
                  <span className="text-[11px] font-semibold text-white/80">
                    /{summary.gradedTotal}
                  </span>
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85 mt-1">
                  Score
                </p>
              </div>
              <div className="h-7 w-px bg-white/30" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#99F6E4] leading-none">
                  {summary.accuracy}%
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85 mt-1">
                  Accuracy
                </p>
              </div>
              <div className="h-7 w-px bg-white/30" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#FECDD3] leading-none">
                  {summary.wrong}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85 mt-1">
                  Wrong
                </p>
              </div>
              <div className="hidden sm:block h-7 w-px bg-white/30" aria-hidden="true" />
              <div className="hidden sm:block">
                <p className="text-base sm:text-lg font-extrabold text-[#FDE68A] leading-none font-mono">
                  {formatElapsedTime(session.elapsedSeconds)}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/85 mt-1">
                  Time
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {!isSubmitted ? (
              <button
                type="button"
                onClick={toggleTimer}
                className={`h-9 px-4 rounded-full text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors border shadow-sm flex-1 sm:flex-none ${
                  timerRunning
                    ? 'bg-white/20 hover:bg-white/30 text-white border-white/40'
                    : 'bg-white text-slate-900 hover:bg-[#FDE68A] border-white'
                }`}
              >
                {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                {timerRunning
                  ? 'Pause Timer'
                  : session.elapsedSeconds > 0
                    ? 'Resume Timer'
                    : 'Start Timer'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSolutionsInReview((prev) => !prev)}
                className={`h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors border ${
                  showSolutionsInReview
                    ? 'bg-white text-slate-900 border-white shadow-sm'
                    : 'bg-white/18 hover:bg-white/28 text-white border-white/35'
                }`}
              >
                {showSolutionsInReview ? <EyeOff size={13} /> : <Eye size={13} />}
                {showSolutionsInReview ? 'Hide Solutions' : 'Show Solutions'}
              </button>
            )}

            {(summary.attempted > 0 || session.elapsedSeconds > 0 || isSubmitted) && (
              <button
                type="button"
                onClick={handleResetClick}
                className="h-9 px-3.5 rounded-full bg-rose-500/28 hover:bg-rose-500/48 border border-rose-200/50 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={13} /> {isSubmitted ? 'Reattempt' : 'Reset'}
              </button>
            )}
          </div>
        </div>

        {/* Luminous progress track */}
        <div className="relative z-10 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-white/90 tabular-nums">
            <span>{isSubmitted ? 'Final Score' : 'Sheet Attempted'}</span>
            <span className="text-[#FDE68A] font-bold">
              {isSubmitted ? `${scorePct}%` : `${summary.pct}%`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/22 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${isSubmitted ? scorePct : summary.pct}%`,
                background: 'linear-gradient(90deg, #FDE68A, #99F6E4, #FFFFFF)',
              }}
            />
          </div>
        </div>
      </header>

      {/* Overall Result Summary Card (shown automatically after submit) */}
      {isSubmitted && (
        <section
          ref={resultRef}
          className="ss-card relative overflow-hidden p-5 sm:p-6 space-y-5 border-[1.5px] border-slate-300 dark:border-slate-600"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[4px]"
            style={{
              background: `linear-gradient(90deg, ${perfMeta.color}, #2563EB, #7C3AED)`,
            }}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 120 90"
            className="pointer-events-none select-none absolute right-2 top-2 w-28 h-20 opacity-[0.18]"
          >
            <circle cx="88" cy="28" r="24" fill="none" stroke={perfMeta.color} strokeWidth="1.6" strokeDasharray="4 4" />
            <path fill="#F59E0B" className="ss-twinkle" d="M62 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
            <path fill="#2563EB" d="M104 52l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8z" />
            <circle cx="76" cy="64" r="3" fill="#0D9488" />
          </svg>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md ring-4 ring-violet-500/12"
                style={{
                  background: `linear-gradient(135deg, ${perfMeta.color}, #2563EB)`,
                }}
              >
                <Award size={24} />
              </div>
              <div className="space-y-1">
                <span
                  className="text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: perfMeta.color }}
                >
                  Overall Result · {perfMeta.label}
                </span>
                <h3 className="font-display text-2xl font-extrabold tabular-nums leading-tight">
                  {summary.correct} / {summary.gradedTotal}{' '}
                  <span className="text-base font-bold text-[var(--text-muted)]">
                    ({scorePct}%)
                  </span>
                </h3>
                <p className="text-xs sm:text-[13px] text-[var(--text-secondary)]">
                  {perfMeta.message}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              <button
                type="button"
                onClick={() => {
                  setFilter('WRONG');
                  questionsStartRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                disabled={summary.wrong === 0}
                className="ss-btn-secondary h-9 px-3.5 text-xs inline-flex items-center gap-1.5 border-[1.5px] border-slate-300 dark:border-slate-500 disabled:opacity-40"
              >
                <XCircle size={13} className="text-rose-500" /> Review Wrong ({summary.wrong})
              </button>
              <button
                type="button"
                onClick={handleResetClick}
                className="ss-btn-primary h-9 px-4 text-xs inline-flex items-center gap-1.5"
              >
                <RotateCcw size={13} /> Reattempt
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-xl border-[1.5px] border-emerald-500/50 bg-emerald-500/[0.06] px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 size={13} /> Correct
              </p>
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {summary.correct}
              </p>
            </div>
            <div className="rounded-xl border-[1.5px] border-rose-500/50 bg-rose-500/[0.06] px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                <XCircle size={13} /> Wrong
              </p>
              <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
                {summary.wrong}
              </p>
            </div>
            <div className="rounded-xl border-[1.5px] border-slate-300 dark:border-slate-600 px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1">
                <Target size={13} /> Accuracy
              </p>
              <p className="text-xl font-extrabold text-[var(--text-primary)] mt-0.5">
                {summary.accuracy}%
              </p>
            </div>
            <div className="rounded-xl border-[1.5px] border-slate-300 dark:border-slate-600 px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-bold text-[var(--text-secondary)] flex items-center gap-1">
                <Clock size={13} /> Total Time
              </p>
              <p className="text-xl font-extrabold text-[var(--text-primary)] mt-0.5 font-mono">
                {formatElapsedTime(summary.elapsedSeconds)}
              </p>
              {avgSecPerQ > 0 && (
                <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
                  ~{avgSecPerQ}s / Q avg
                </p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-700">
              <div
                className="h-full bg-emerald-500 transition-all duration-500"
                style={{
                  width: `${summary.gradedTotal ? (summary.correct / summary.gradedTotal) * 100 : 0}%`,
                }}
              />
              <div
                className="h-full bg-rose-500 transition-all duration-500"
                style={{
                  width: `${summary.gradedTotal ? (summary.wrong / summary.gradedTotal) * 100 : 0}%`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
              <span>
                Total Graded: <strong className="text-[var(--text-primary)]">{summary.gradedTotal}</strong> Qs
              </span>
              <span>Skipped: {summary.skipped}</span>
            </div>
          </div>
        </section>
      )}

      {/* Clean underline filter tabs with crisp darker baseline */}
      <nav
        ref={questionsStartRef}
        aria-label="Filter questions"
        className="flex items-center gap-5 sm:gap-7 border-b-[1.5px] border-slate-300 dark:border-slate-600 overflow-x-auto no-scrollbar px-0.5"
      >
        {(isSubmitted
          ? [
              { id: 'ALL', label: 'All', count: summary.total },
              { id: 'CORRECT', label: 'Right', count: summary.correct },
              { id: 'WRONG', label: 'Wrong', count: summary.wrong },
              { id: 'SKIPPED', label: 'Skipped', count: summary.skipped },
            ]
          : [
              { id: 'ALL', label: 'All', count: summary.total },
              { id: 'ANSWERED', label: 'Answered', count: summary.attempted },
              { id: 'LEFT', label: 'Left', count: leftCount },
            ]
        ).map((tab) => {
          const id = tab.id as FilterMode;
          const active = filter === id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(id)}
              className={`relative pb-2.5 px-1 text-xs sm:text-[13.5px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[11px] tabular-nums ${active ? 'font-extrabold' : 'opacity-75'}`}
                style={active ? { color: sheet.subjectColor } : undefined}
              >
                {tab.count}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[3px] rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${sheet.subjectColor}, #2563EB)`,
                  }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Full-wide, background-free continuous question stream with sharp dark outlines */}
      {visibleQuestions.length === 0 ? (
        <div className="py-16 text-center space-y-2.5">
          <svg viewBox="0 0 90 64" className="mx-auto w-24 h-16 opacity-85" aria-hidden="true">
            <circle cx="36" cy="32" r="20" fill="none" stroke={sheet.subjectColor} strokeWidth="2.2" />
            <circle cx="54" cy="32" r="20" fill="none" stroke="#2563EB" strokeWidth="2.2" strokeDasharray="4 3" />
            <circle cx="45" cy="32" r="4" fill="#0D9488" />
          </svg>
          <p className="font-display text-sm font-bold">No questions match this filter</p>
          <p className="text-xs text-[var(--text-muted)]">
            Tap &ldquo;All&rdquo; above to view the complete chapter sheet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-300 dark:divide-slate-600">
          {(() => {
            let lastSection = '';
            let lastPassage = '';

            return visibleQuestions.map((q) => {
              const entry = session.answers[q.num];
              const hasAnswer = isQuestionAnswered(q, entry);
              const isMulti = q.kind === 'MULTI';
              const isNumerical = q.kind === 'NUMERICAL';
              const isSubjective = q.kind === 'SUBJECTIVE';
              const correctIds = normalizeMulti(q.answer).split(',');
              const hasDiagramOptions = Boolean(q.options?.some((o) => o.diagram));
              const showSectionHeader = q.section !== lastSection;
              lastSection = q.section;

              const showPassage = Boolean(q.passage && q.passage !== lastPassage);
              if (q.passage) lastPassage = q.passage;

              const selectedMulti =
                isMulti && entry?.selected ? entry.selected.split(',').filter(Boolean) : [];
              const numValue = isNumerical ? entry?.selected || '' : '';
              const subMap = isSubjective ? parseSubAnswersMap(entry?.selected) : {};
              const subEval = isSubjective
                ? evaluateSubjectiveSubParts(q, entry?.selected)
                : null;
              const showSolution = isSubmitted && showSolutionsInReview;

              const universalLabel = q.num === 29 ? 'X' : 'U';
              const solidDiagram = q.num === 30;

              const evaluatedCorrect =
                isSubmitted && hasAnswer ? entry?.correct === true : undefined;

              const badgeClass =
                isSubmitted && hasAnswer
                  ? evaluatedCorrect
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                  : 'text-white';

              const badgeStyle =
                isSubmitted && hasAnswer
                  ? undefined
                  : !isSubmitted && hasAnswer
                    ? { backgroundColor: sheet.subjectColor }
                    : { background: `linear-gradient(135deg, ${sheet.subjectColor}, #2563EB)` };

              return (
                <React.Fragment key={q.num}>
                  {showSectionHeader && (
                    <div className="pt-8 pb-3.5 first:pt-2 border-t-0">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm ring-2 ring-violet-500/20"
                          style={{
                            background: `linear-gradient(135deg, ${sheet.subjectColor}, #2563EB)`,
                          }}
                          aria-hidden="true"
                        >
                          <Sparkles size={13} />
                        </span>
                        <h3 className="font-display text-xs sm:text-[13.5px] font-extrabold uppercase tracking-[0.14em] text-[var(--text-primary)]">
                          {q.section}
                        </h3>
                        <div className="flex items-center gap-2 flex-1">
                          <div
                            className="h-[2px] flex-1 rounded-full opacity-65"
                            style={{
                              background: `linear-gradient(90deg, ${sheet.subjectColor}, #2563EB, #0D9488, transparent)`,
                            }}
                          />
                          <span
                            className="text-[10px] font-bold opacity-85"
                            style={{ color: sheet.subjectColor }}
                            aria-hidden="true"
                          >
                            ◆
                          </span>
                          <span
                            className="text-xs font-bold opacity-80 hidden sm:inline"
                            style={{ color: '#2563EB' }}
                            aria-hidden="true"
                          >
                            ✦
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {showPassage && q.passage && (
                    <div
                      className="my-4 pl-4 sm:pl-5 py-3 border-l-[4px] border-t-0 space-y-1.5"
                      style={{
                        borderLeftColor: sheet.subjectColor,
                        borderImage: `linear-gradient(180deg, ${sheet.subjectColor}, #2563EB, #0D9488) 1`,
                      }}
                    >
                      <div
                        className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                        style={{ color: sheet.subjectColor }}
                      >
                        <BookOpen size={13} /> Comprehension Passage · Q39 – Q40
                        <span aria-hidden="true" className="text-[#F59E0B]">✦</span>
                      </div>
                      <p className="text-[14px] sm:text-[15px] leading-relaxed text-[var(--text-secondary)] italic">
                        {q.passage}
                      </p>
                    </div>
                  )}

                  {/* Open, full-wide question — ZERO background box */}
                  <article id={`sheet-q-${q.num}`} className="relative py-5 sm:py-6 space-y-4">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-[7px] right-2 text-[9px] text-violet-500/45 dark:text-violet-300/40 select-none"
                    >
                      ◆
                    </span>
                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <span
                        className={`w-8 h-8 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums mt-0.5 shadow-sm ring-2 ring-offset-2 ring-offset-[var(--surface-canvas)] ${
                          isSubmitted && hasAnswer
                            ? evaluatedCorrect
                              ? 'ring-emerald-500/35'
                              : 'ring-rose-500/35'
                            : 'ring-violet-500/25'
                        } ${badgeClass}`}
                        style={badgeStyle}
                      >
                        {isSubmitted && hasAnswer && evaluatedCorrect ? (
                          <Check size={14} strokeWidth={3} />
                        ) : (
                          q.displayNum || q.num
                        )}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {isMulti && (
                            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              Multi-Correct
                            </span>
                          )}
                          {isNumerical && (
                            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                              Final Answer
                            </span>
                          )}
                          {isSubjective && (
                            <span
                              className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider"
                              style={{ color: sheet.subjectColor }}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: sheet.subjectColor }}
                              />
                              {q.subAnswers?.length
                                ? `Write Final Answer · ${q.subAnswers.length} Parts`
                                : 'Subjective · Prove / Solve'}
                            </span>
                          )}
                          {!isSubmitted && hasAnswer && (
                            <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                              • Saved
                            </span>
                          )}
                          {isSubmitted && !hasAnswer && (
                            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                              • Skipped
                            </span>
                          )}
                        </div>
                        <p className="text-[15px] sm:text-[16px] leading-relaxed font-semibold text-[var(--text-primary)]">
                          {q.stem}
                        </p>
                      </div>
                    </div>

                    {/* Transparent floating Venn diagram with crisp dark outlines */}
                    {q.diagram && (
                      <div className="flex justify-center py-2">
                        <VennDiagramSvg
                          variant={q.diagram}
                          universalLabel={universalLabel}
                          solid={solidDiagram}
                          className="w-full max-w-[280px]"
                        />
                      </div>
                    )}

                    {/* Non-Venn inline SVG figure (number line, etc.) */}
                    {q.figure && (
                      <div className="flex justify-center py-2">
                        <SheetFigureSvg variant={q.figure} className="w-full max-w-[380px]" />
                      </div>
                    )}

                    {/* Crisp Match-the-Column table (2 or 3 columns) */}
                    {q.table && (
                      <div className="overflow-x-auto w-full">
                        <table className="w-full border-collapse border-[1.5px] border-slate-400 dark:border-slate-500 text-xs sm:text-[13.5px]">
                          <thead>
                            <tr className="bg-slate-100 dark:bg-slate-800/70">
                              <th className="border-[1.5px] border-slate-400 dark:border-slate-500 px-3 py-2 text-left font-bold text-[var(--text-primary)]">
                                {q.table.headers[0]}
                              </th>
                              <th className="border-[1.5px] border-slate-400 dark:border-slate-500 px-3 py-2 text-left font-bold text-[var(--text-primary)]">
                                {q.table.headers[1]}
                              </th>
                              {q.table.headers[2] && (
                                <th className="border-[1.5px] border-slate-400 dark:border-slate-500 px-3 py-2 text-left font-bold text-[var(--text-primary)]">
                                  {q.table.headers[2]}
                                </th>
                              )}
                            </tr>
                          </thead>
                          <tbody>
                            {q.table.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                <td className="border-[1.5px] border-slate-300 dark:border-slate-600 px-3 py-2 font-medium text-[var(--text-primary)] align-middle">
                                  {row.left}
                                </td>
                                <td className="border-[1.5px] border-slate-300 dark:border-slate-600 px-3 py-2 font-medium text-[var(--text-primary)] align-middle">
                                  {row.rightFigure ? (
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                      <span className="font-bold">{row.right}</span>
                                      <SheetFigureSvg variant={row.rightFigure} />
                                    </div>
                                  ) : (
                                    row.right
                                  )}
                                </td>
                                {q.table?.headers[2] && (
                                  <td className="border-[1.5px] border-slate-300 dark:border-slate-600 px-3 py-2 font-medium text-[var(--text-primary)] align-middle">
                                    {row.third || ''}
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {/* Full-wide open bordered options with darker crisp outlines */}
                    {(q.kind === 'MCQ' || q.kind === 'MULTI') && q.options && (
                      <div
                        className={`w-full grid grid-cols-1 md:grid-cols-2 ${
                          hasDiagramOptions ? 'gap-3.5' : 'gap-2.5 sm:gap-3'
                        }`}
                      >
                        {q.options.map((opt) => {
                          const isPicked = isMulti
                            ? selectedMulti.includes(opt.id)
                            : entry?.selected === opt.id;
                          const isCorrectOption = correctIds.includes(opt.id);

                          let stateClasses =
                            'bg-transparent border-slate-300 dark:border-slate-500 hover:border-[#6D28D9] dark:hover:border-violet-400 text-[var(--text-primary)]';

                          if (isSubmitted) {
                            if (isCorrectOption) {
                              stateClasses =
                                'bg-emerald-500/[0.08] border-emerald-600 border-l-[4px] dark:border-emerald-400 text-emerald-900 dark:text-emerald-200';
                            } else if (isPicked && !isCorrectOption) {
                              stateClasses =
                                'bg-rose-500/[0.08] border-rose-600 border-l-[4px] dark:border-rose-400 text-rose-900 dark:text-rose-200';
                            } else {
                              stateClasses =
                                'bg-transparent border-slate-300/70 dark:border-slate-600 opacity-60 text-[var(--text-secondary)]';
                            }
                          } else if (isPicked) {
                            stateClasses =
                              'bg-[#7C3AED]/[0.09] border-[#6D28D9] border-l-[4px] dark:border-violet-400 text-[var(--text-primary)] shadow-sm';
                          }

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isSubmitted}
                              onClick={() =>
                                isMulti ? handleToggleMulti(q, opt.id) : handleSelectMcq(q, opt.id)
                              }
                              className={`w-full text-left rounded-xl border-[1.5px] px-3.5 py-2.5 transition-all hover:shadow-sm flex flex-col gap-2.5 disabled:cursor-default ${stateClasses}`}
                            >
                              <div className="flex items-start gap-2.5 w-full">
                                <span
                                  className={`w-5 h-5 ${
                                    isMulti ? 'rounded-md' : 'rounded-full'
                                  } text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 uppercase border-[1.5px] transition-colors ${
                                    isSubmitted && isCorrectOption
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : isSubmitted && isPicked && !isCorrectOption
                                        ? 'bg-rose-600 border-rose-600 text-white'
                                        : isPicked
                                          ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                                          : 'border-slate-400 dark:border-slate-400 text-[var(--text-primary)]'
                                  }`}
                                >
                                  {isSubmitted && isCorrectOption ? (
                                    <Check size={11} strokeWidth={3} />
                                  ) : (
                                    opt.id
                                  )}
                                </span>
                                <span className="text-[13.5px] sm:text-[14px] leading-snug flex-1 font-medium">
                                  {opt.text}
                                </span>
                              </div>
                              {opt.diagram && (
                                <div className="flex justify-center w-full py-1">
                                  <VennDiagramSvg
                                    variant={opt.diagram}
                                    universalLabel={universalLabel}
                                    solid={solidDiagram}
                                    className="w-full max-w-[195px]"
                                  />
                                </div>
                              )}
                              {opt.figure && (
                                <div className="flex justify-center w-full py-1">
                                  <SheetFigureSvg
                                    variant={opt.figure}
                                    className="w-full max-w-[175px]"
                                  />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Final answer input — accepts numbers, letters, fractions & expressions */}
                    {isNumerical && (
                      <div className="space-y-2 w-full">
                        <input
                          type="text"
                          inputMode="text"
                          autoComplete="off"
                          autoCorrect="off"
                          autoCapitalize="none"
                          spellCheck={false}
                          disabled={isSubmitted}
                          value={numValue}
                          onChange={(e) => handleChangeNumerical(q, e.target.value)}
                          placeholder="Type final answer (number, letter, or expression)"
                          className={`w-full h-11 sm:h-12 px-4 text-[15px] font-semibold rounded-xl border-[1.5px] bg-white/95 dark:bg-slate-900/90 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:outline-none tabular-nums disabled:opacity-85 shadow-sm transition-all ${
                            isSubmitted
                              ? !hasAnswer
                                ? 'border-slate-300 dark:border-slate-600'
                                : evaluatedCorrect
                                  ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50/90 dark:bg-emerald-950/30'
                                  : 'border-rose-600 dark:border-rose-400 bg-rose-50/90 dark:bg-rose-950/30'
                              : 'border-slate-300 dark:border-slate-600 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#7C3AED]/20 dark:focus:border-violet-400'
                          }`}
                          aria-label={`Final answer for question ${q.num}`}
                        />
                        {isSubmitted && (
                          <span
                            className={`text-xs font-bold ${
                              !hasAnswer
                                ? 'text-[var(--text-muted)]'
                                : evaluatedCorrect
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                            }`}
                          >
                            {!hasAnswer
                              ? 'Not attempted'
                              : evaluatedCorrect
                                ? 'Correct!'
                                : `Your answer: ${numValue}`}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Solve / Subjective sub-part final answer inputs — crisp opaque boxes for numbers, letters & expressions */}
                    {isSubjective && q.subAnswers && q.subAnswers.length > 0 && (
                      <div className="space-y-3 w-full">
                        <p className="text-xs font-medium text-[var(--text-secondary)]">
                          Numbers, letters, sets, ya expressions likh sakte ho (e.g.{' '}
                          <span className="font-mono font-bold text-[var(--text-primary)]">
                            5, 6, 7, 8
                          </span>
                          ,{' '}
                          <span className="font-mono font-bold text-[var(--text-primary)]">
                            a, b
                          </span>
                          , ya{' '}
                          <span className="font-mono font-bold text-[var(--text-primary)]">
                            sp3
                          </span>
                          ) — Submit ke baad auto-check ho jayega!
                        </p>
                        <div className="grid grid-cols-1 gap-2.5 w-full">
                          {q.subAnswers.map((sub, idx) => {
                            const val = subMap[idx] || '';
                            const subCorrect = isSubmitted && subEval ? subEval.results[idx] : undefined;
                            const hasSubVal = val.trim().length > 0;

                            return (
                              <div key={sub.label} className="w-full flex flex-col gap-1">
                                <div className="flex items-center justify-between gap-2 px-0.5">
                                  <label
                                    htmlFor={`q${q.num}-sub-${idx}`}
                                    className="text-[13px] font-bold text-[var(--text-primary)]"
                                  >
                                    {sub.label}
                                  </label>
                                  {isSubmitted && (
                                    <span
                                      className={`text-[11px] font-bold ${
                                        subCorrect
                                          ? 'text-emerald-700 dark:text-emerald-400'
                                          : hasSubVal
                                            ? 'text-rose-700 dark:text-rose-400'
                                            : 'text-[var(--text-muted)]'
                                      }`}
                                    >
                                      {subCorrect ? '✓ Right' : hasSubVal ? '✗ Wrong' : 'Skipped'}
                                    </span>
                                  )}
                                </div>
                                <input
                                  id={`q${q.num}-sub-${idx}`}
                                  type="text"
                                  inputMode="text"
                                  autoComplete="off"
                                  autoCorrect="off"
                                  autoCapitalize="none"
                                  spellCheck={false}
                                  disabled={isSubmitted}
                                  value={val}
                                  onChange={(e) => handleChangeSubPart(q, idx, e.target.value)}
                                  placeholder="Type final answer..."
                                  className={`w-full h-11 px-3.5 text-[14.5px] font-semibold rounded-xl border-[1.5px] bg-white/95 dark:bg-slate-900/90 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-normal focus:outline-none tabular-nums disabled:opacity-85 shadow-sm transition-all ${
                                    isSubmitted
                                      ? subCorrect
                                        ? 'border-emerald-600 dark:border-emerald-400 bg-emerald-50/90 dark:bg-emerald-950/30'
                                        : hasSubVal
                                          ? 'border-rose-600 dark:border-rose-400 bg-rose-50/90 dark:bg-rose-950/30'
                                          : 'border-slate-300 dark:border-slate-600'
                                      : 'border-slate-300 dark:border-slate-600 focus:border-[#6D28D9] focus:ring-2 focus:ring-[#7C3AED]/20 dark:focus:border-violet-400'
                                  }`}
                                />
                                {isSubmitted && !subCorrect && (
                                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums px-0.5">
                                    Correct: {sub.value}
                                  </p>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Subjective / Prove-That toggle when there are no sub-part inputs */}
                    {isSubjective && (!q.subAnswers || q.subAnswers.length === 0) && !isSubmitted && (
                      <div className="w-full">
                        <button
                          type="button"
                          onClick={() => handleToggleSubjectiveMark(q)}
                          className={`w-full h-11 px-5 rounded-xl border-[1.5px] text-xs sm:text-[13.5px] font-bold inline-flex items-center justify-center gap-2 transition-colors ${
                            hasAnswer
                              ? 'bg-[#6D28D9] border-[#6D28D9] text-white shadow-sm'
                              : 'bg-transparent border-slate-400 dark:border-slate-500 text-[var(--text-primary)] hover:border-[#6D28D9] dark:hover:border-violet-400'
                          }`}
                        >
                          <Check size={15} />
                          {hasAnswer ? 'Marked Proved / Solved ✓' : 'Mark Solved / Proved on Paper'}
                        </button>
                      </div>
                    )}

                    {/* Revealed solution callout ONLY after Submit */}
                    {showSolution && (
                      <div
                        className={`border-l-[3.5px] pl-4 py-2 space-y-2 text-[13px] sm:text-[13.5px] leading-relaxed ${
                          !hasAnswer
                            ? 'border-slate-400 dark:border-slate-500'
                            : evaluatedCorrect
                              ? 'border-emerald-600'
                              : 'border-rose-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          {isSubjective && (!q.subAnswers || q.subAnswers.length === 0) ? (
                            <span style={{ color: sheet.subjectColor }}>
                              {hasAnswer ? '✓ Marked Solved · ' : 'Self-Check · '}
                              {q.answerLabel}
                            </span>
                          ) : !hasAnswer ? (
                            <span className="text-[var(--text-secondary)]">
                              Skipped · Answer: {q.answerLabel}
                            </span>
                          ) : evaluatedCorrect ? (
                            <>
                              <CheckCircle2 size={14} className="text-emerald-600 shrink-0" />
                              <span className="text-emerald-700 dark:text-emerald-300">
                                Correct! Answer: {q.answerLabel}
                              </span>
                            </>
                          ) : (
                            <>
                              <XCircle size={14} className="text-rose-600 shrink-0" />
                              <span className="text-rose-700 dark:text-rose-300">
                                Wrong · Correct Answer: {q.answerLabel}
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-[var(--text-secondary)]">{q.solution}</p>

                        {isSubmitted && hasAnswer && !evaluatedCorrect && !(isSubjective && (!q.subAnswers || q.subAnswers.length === 0)) && (
                          <div className="flex flex-wrap items-center gap-2 pt-1.5">
                            <button
                              type="button"
                              disabled={Boolean(loggedMistakes[q.num])}
                              onClick={() => void handleLogMistake(q, entry?.selected || '')}
                              className={`h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 border transition ${
                                loggedMistakes[q.num]
                                  ? 'bg-emerald-500/12 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 cursor-default'
                                  : 'bg-rose-500/10 hover:bg-rose-500/18 border-rose-500/30 text-rose-700 dark:text-rose-300'
                              }`}
                            >
                              {loggedMistakes[q.num] ? (
                                <>
                                  <Check size={12.5} /> Logged in Mistakes
                                </>
                              ) : (
                                <>
                                  <AlertCircle size={12.5} /> Send to Mistake Log
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setAiExplainReq({
                                  title: `${sheet.title} · Q${q.num}`,
                                  req: {
                                    mode: 'question',
                                    subject: sheet.subjectLabel,
                                    topic: sheet.title,
                                    question: q.stem,
                                    userAnswer: entry?.selected || undefined,
                                    correctAnswer: q.answerLabel,
                                    content: q.solution,
                                  },
                                })
                              }
                              className="h-8 px-3 rounded-lg text-[11.5px] font-bold inline-flex items-center gap-1.5 border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/18 text-violet-700 dark:text-violet-300 transition"
                            >
                              <Sparkles size={12.5} /> Explain with AI
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </article>
                </React.Fragment>
              );
            });
          })()}
        </div>
      )}

      {/* Submit button EXCLUSIVELY at the very bottom */}
      {!isSubmitted && (
        <div className="relative pt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2"
          >
            <span className="text-[10px] text-[#7C3AED]">◆</span>
            <div className="h-[2px] flex-1 rounded-full bg-gradient-to-r from-[#7C3AED] via-[#2563EB] to-[#0D9488] opacity-70" />
            <span className="text-[10px] text-[#0D9488]">◆</span>
          </div>
          <div className="space-y-0.5">
            <p className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] tabular-nums">
              {summary.attempted} of {summary.total} questions answered ·{' '}
              <span className="font-mono">{formatElapsedTime(session.elapsedSeconds)}</span>
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {leftCount === 0
                ? 'Saare questions complete! Submit karo aur final result + solutions dekho.'
                : `${leftCount} question(s) baaki hain. Chaaho toh abhi bhi submit kar sakte ho.`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSubmitClick}
            className="ss-btn-primary w-full sm:w-auto sm:min-w-[290px] h-12 px-8 text-[14.5px] font-bold inline-flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-violet-600/25"
          >
            <Send size={16} /> Submit Sheet & View Result
          </button>
        </div>
      )}

      {/* Inline confirm modal when submitting with unanswered questions */}
      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4"
          onClick={() => setConfirmSubmitOpen(false)}
        >
          <div
            className="ss-card ss-modal-enter relative overflow-hidden max-w-sm w-full p-6 space-y-4 shadow-2xl border-[1.5px] border-slate-300 dark:border-slate-600"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3.5px]"
              style={{
                background: `linear-gradient(90deg, ${sheet.subjectColor}, #2563EB, #0D9488)`,
              }}
            />
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold">Submit Sheet Now?</h3>
              <p className="text-xs sm:text-[13px] text-[var(--text-secondary)] leading-relaxed tabular-nums">
                You have answered <strong>{summary.attempted}</strong> out of{' '}
                <strong>{summary.total}</strong> questions ({leftCount} left). Submitting will stop
                the timer, reveal all answers, and show your final result.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="ss-btn-secondary h-10 text-xs font-semibold border-[1.5px] border-slate-300 dark:border-slate-500"
              >
                Keep Solving
              </button>
              <button
                type="button"
                onClick={finalizeSubmit}
                className="ss-btn-primary h-10 text-xs font-bold inline-flex items-center justify-center gap-1.5"
              >
                <Send size={13} /> Submit Now
              </button>
            </div>
          </div>
        </div>
      )}

      {aiExplainReq && (
        <AiStudyHelperModal
          title={aiExplainReq.title}
          request={aiExplainReq.req}
          saveButtonLabel="Save to Mistake Log"
          onSaveFixNote={async (text) => {
            const qNumMatch = aiExplainReq.title.match(/Q(\d+)$/);
            const qNum = qNumMatch ? Number(qNumMatch[1]) : undefined;
            await addMistakeLog({
              subject: mapSheetSubject(sheet.subject),
              errorType: 'CONCEPT',
              topic: aiExplainReq.title,
              whatWentWrong: aiExplainReq.req.question?.slice(0, 240) || 'Wrong practice answer',
              fixNote: text,
            });
            if (qNum !== undefined) {
              setLoggedMistakes((prev) => ({ ...prev, [qNum]: true }));
            }
            toast('Saved AI explanation to Mistake Log!', 'success');
          }}
          onClose={() => setAiExplainReq(null)}
        />
      )}
    </div>
  );
};
