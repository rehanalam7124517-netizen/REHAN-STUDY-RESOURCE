import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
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
import type {
  BuiltinPracticeSheet,
  PracticeQuestion,
  PracticeSheetSubject,
} from '../../types/practiceSheet';
import {
  clearSheetSession,
  evaluateQuestionResponse,
  formatElapsedTime,
  loadSheetSession,
  normalizeMulti,
  saveSheetSession,
  summarizeSheetSession,
  type SheetProgressMap,
  type SheetSessionState,
} from '../../data/builtinPracticeSheets';
import { VennDiagramSvg } from './VennDiagramSvg';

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
  CHEMISTRY: 'teal',
};

const SUBJECT_SYMBOLS: Record<PracticeSheetSubject, string[]> = {
  MATHEMATICS: ['{ }', '∪', '∩', 'Δ', '⊆', '∅'],
  PHYSICS: ['F=ma', 'ω', 'Δ', '∫', 'λ', 'π'],
  CHEMISTRY: ['ΔG', 'pH', 'K', 'e⁻', 'α', 'β'],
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
  const [session, setSession] = useState<SheetSessionState>(() => loadSheetSession(sheet.id));
  const [paused, setPaused] = useState(false);
  const [filter, setFilter] = useState<FilterMode>('ALL');
  const [showSolutionsInReview, setShowSolutionsInReview] = useState(true);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const resultRef = useRef<HTMLDivElement | null>(null);
  const questionsStartRef = useRef<HTMLDivElement | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const summary = useMemo(() => summarizeSheetSession(sheet, session), [sheet, session]);
  const isSubmitted = session.submitted;

  const bannerTone = SUBJECT_BANNER_TONE[sheet.subject] || 'violet';
  const [symA, symB, symC, symD, symE, symF] =
    SUBJECT_SYMBOLS[sheet.subject] || SUBJECT_SYMBOLS.MATHEMATICS;

  // Live timer (runs while sheet is NOT submitted and NOT paused)
  useEffect(() => {
    if (isSubmitted || paused) return;
    const id = window.setInterval(() => {
      setSession((prev) => {
        if (prev.submitted) return prev;
        const next: SheetSessionState = {
          ...prev,
          elapsedSeconds: prev.elapsedSeconds + 1,
        };
        // Persist every 5s to avoid excessive localStorage writes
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
  }, [isSubmitted, paused, sheet.id]);

  // Save elapsed time cleanly when leaving/unmounting or tab hidden
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) saveSheetSession(sheet.id, sessionRef.current);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      saveSheetSession(sheet.id, sessionRef.current);
    };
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
      // Allow tapping again to unselect before submitting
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

  const handleToggleSubjectiveDone = (q: PracticeQuestion) => {
    if (isSubmitted) return;
    updateAnswers((prev) => {
      if (prev[q.num]?.selected === 'done') {
        const copy = { ...prev };
        delete copy[q.num];
        return copy;
      }
      return {
        ...prev,
        [q.num]: { selected: 'done', checked: true },
      };
    });
  };

  const finalizeSubmit = () => {
    setConfirmSubmitOpen(false);
    setPaused(true);

    const gradedAnswers: SheetProgressMap = {};
    let correctCount = 0;
    let gradedCount = 0;

    for (const q of sheet.questions) {
      const prevEntry = session.answers[q.num];
      const hasVal = Boolean(prevEntry?.selected && prevEntry.selected.trim().length > 0);
      if (q.kind !== 'SUBJECTIVE') gradedCount += 1;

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
    setPaused(false);
    setFilter('ALL');
    setConfirmSubmitOpen(false);
    toast('Sheet reset — timer restarted!', 'info');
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
      const hasAnswer = Boolean(entry?.selected && entry.selected.trim().length > 0);
      if (filter === 'ALL') return true;
      if (filter === 'ANSWERED') return hasAnswer;
      if (filter === 'LEFT') return !hasAnswer;
      if (filter === 'CORRECT') return isSubmitted && q.kind !== 'SUBJECTIVE' && hasAnswer && entry?.correct === true;
      if (filter === 'WRONG') return isSubmitted && q.kind !== 'SUBJECTIVE' && hasAnswer && entry?.correct === false;
      if (filter === 'SKIPPED') return isSubmitted && q.kind !== 'SUBJECTIVE' && !hasAnswer;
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
    <div className="space-y-6 pb-12">
      {/* Rich decorated subject gradient hero banner with live timer */}
      <header
        className={`ss-banner ss-banner-${bannerTone} ss-banner-sheen relative overflow-hidden rounded-[22px] p-4 sm:p-6 text-white shadow-lg space-y-5`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/75 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-14 -top-14 w-44 h-44 rounded-full bg-white/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -bottom-16 w-52 h-52 rounded-full bg-white/18 blur-2xl"
        />

        {/* Academic geometric SVG collage */}
        <svg
          aria-hidden="true"
          viewBox="0 0 720 200"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none select-none absolute inset-0 w-full h-full opacity-[0.22]"
        >
          <g fill="none" stroke="white" strokeWidth="1.15">
            <line x1="0" y1="100" x2="720" y2="100" strokeDasharray="3 9" strokeOpacity="0.32" />
            <line x1="210" y1="0" x2="210" y2="200" strokeDasharray="3 9" strokeOpacity="0.24" />
            <line x1="510" y1="0" x2="510" y2="200" strokeDasharray="3 9" strokeOpacity="0.24" />
            <circle cx="52" cy="142" r="22" strokeOpacity="0.45" />
            <circle cx="76" cy="142" r="22" strokeOpacity="0.45" strokeDasharray="4 3" />
            <path
              d="M140,162 Q190,118 240,162 T340,162 T440,162"
              stroke="#99F6E4"
              strokeOpacity="0.55"
              strokeWidth="1.3"
            />
            <circle cx="595" cy="96" r="64" strokeDasharray="5 6" strokeOpacity="0.55" />
            <circle cx="574" cy="96" r="36" strokeWidth="1.4" />
            <circle cx="618" cy="96" r="36" strokeWidth="1.4" strokeDasharray="5 4" />
            <ellipse cx="596" cy="96" rx="82" ry="26" transform="rotate(-18 596 96)" strokeOpacity="0.6" />
            <circle cx="596" cy="96" r="6" fill="#99F6E4" fillOpacity="0.9" stroke="none" />
            <polyline points="260,34 316,18 386,44 452,24" strokeDasharray="4 5" strokeOpacity="0.42" />
            <circle cx="316" cy="18" r="3" fill="#FDE68A" fillOpacity="0.95" stroke="none" />
            <circle cx="386" cy="44" r="3" fill="#99F6E4" fillOpacity="0.9" stroke="none" />
            <circle cx="452" cy="24" r="2.5" fill="#F9A8D4" fillOpacity="0.9" stroke="none" />
            <circle cx="662" cy="152" r="3.5" fill="white" fillOpacity="0.9" stroke="none" />
          </g>
          <path fill="#FDE68A" d="M352 72l2.4 5.8 5.8 2.4-5.8 2.4-2.4 5.8-2.4-5.8-5.8-2.4 5.8-2.4z" />
          <path fill="white" d="M668 30l2.2 5 5 2.2-5 2.2-2.2 5-2.2-5-5-2.2 5-2.2z" />
          <path fill="#99F6E4" d="M138 42l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" />
          <path fill="#F9A8D4" d="M478 142l2 4.4 4.4 2-4.4 2-2 4.4-2-4.4-4.4-2 4.4-2z" />
          <text x="168" y="38" fill="white" fillOpacity="0.72" fontSize="17" fontWeight="800">{symA}</text>
          <text x="530" y="42" fill="#FDE68A" fillOpacity="0.9" fontSize="19" fontWeight="800">{symB}</text>
          <text x="646" y="138" fill="#99F6E4" fillOpacity="0.88" fontSize="19" fontWeight="800">{symC}</text>
          <text x="466" y="88" fill="white" fillOpacity="0.78" fontSize="18" fontWeight="800">{symD}</text>
          <text x="278" y="176" fill="#FDE68A" fillOpacity="0.75" fontSize="16" fontWeight="700">{symE}</text>
          <text x="394" y="176" fill="white" fillOpacity="0.7" fontSize="17" fontWeight="700">{symF}</text>
        </svg>

        <svg
          aria-hidden="true"
          viewBox="0 0 120 120"
          className="pointer-events-none select-none absolute -right-6 -top-6 w-32 h-32 opacity-[0.16] ss-spin-slow hidden sm:block"
        >
          <circle cx="60" cy="60" r="46" fill="none" stroke="white" strokeWidth="1.2" strokeDasharray="5 7" />
          <circle cx="60" cy="14" r="3" fill="#FDE68A" />
          <circle cx="106" cy="60" r="2.5" fill="#99F6E4" />
        </svg>

        {/* Top row: back + title + live timer pill */}
        <div className="relative z-10 flex items-start justify-between gap-3 flex-wrap">
          <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
            <button
              type="button"
              onClick={onBack}
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/18 hover:bg-white/28 border border-white/35 text-white flex items-center justify-center shrink-0 mt-0.5 transition-colors shadow-sm"
              aria-label="Back to sheets"
            >
              <ArrowLeft size={17} />
            </button>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 border border-white/30 text-[11px] font-bold text-white tracking-wide">
                  <Sparkles size={11} className="text-[#FDE68A]" /> {sheet.subjectLabel}
                </span>
                <span className="text-[11px] font-semibold text-white/85 tabular-nums">
                  {summary.total} Questions · {isSubmitted ? 'Result Ready' : 'Test Mode'}
                </span>
              </div>
              <h2 className="font-display text-xl sm:text-[26px] font-extrabold tracking-tight leading-tight text-white">
                {sheet.title}
              </h2>
              <p className="text-xs sm:text-[13px] text-white/88 leading-relaxed max-w-2xl">
                {isSubmitted
                  ? 'All answers and step-by-step solutions are now revealed below.'
                  : 'Answers stay hidden until you submit — solve at your pace while the timer tracks your speed.'}
              </p>
            </div>
          </div>

          {/* Live Timer badge */}
          <div className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-white/18 border border-white/30 text-white shrink-0 shadow-sm">
            <Clock size={15} className={isSubmitted || paused ? 'text-white/75' : 'text-[#FDE68A]'} />
            <span className="font-mono text-sm sm:text-base font-extrabold tabular-nums tracking-wide">
              {formatElapsedTime(session.elapsedSeconds)}
            </span>
            {!isSubmitted && (
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="ml-1 w-6 h-6 rounded-full bg-white/20 hover:bg-white/35 flex items-center justify-center transition-colors"
                aria-label={paused ? 'Resume timer' : 'Pause timer'}
                title={paused ? 'Resume timer' : 'Pause timer'}
              >
                {paused ? <Play size={11} /> : <Pause size={11} />}
              </button>
            )}
          </div>
        </div>

        {/* KPI bar + primary action controls */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          {!isSubmitted ? (
            <div className="inline-flex items-center gap-4 sm:gap-5 px-4 py-2.5 rounded-2xl bg-white/14 border border-white/24 tabular-nums w-fit">
              <div>
                <p className="text-base sm:text-lg font-extrabold text-white leading-none">
                  {summary.attempted}
                  <span className="text-[11px] font-semibold text-white/75">/{summary.total}</span>
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80 mt-1">
                  Answered
                </p>
              </div>
              <div className="h-7 w-px bg-white/25" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#FDE68A] leading-none">
                  {leftCount}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80 mt-1">
                  Remaining
                </p>
              </div>
              <div className="h-7 w-px bg-white/25" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#99F6E4] leading-none">
                  {paused ? 'Paused' : 'Live'}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80 mt-1">
                  Timer
                </p>
              </div>
            </div>
          ) : (
            <div className="inline-flex items-center gap-4 sm:gap-5 px-4 py-2.5 rounded-2xl bg-white/14 border border-white/24 tabular-nums w-fit">
              <div>
                <p className="text-base sm:text-lg font-extrabold text-white leading-none">
                  {summary.correct}
                  <span className="text-[11px] font-semibold text-white/75">
                    /{summary.gradedTotal}
                  </span>
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80 mt-1">
                  Score
                </p>
              </div>
              <div className="h-7 w-px bg-white/25" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#99F6E4] leading-none">
                  {summary.accuracy}%
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80 mt-1">
                  Accuracy
                </p>
              </div>
              <div className="h-7 w-px bg-white/25" aria-hidden="true" />
              <div>
                <p className="text-base sm:text-lg font-extrabold text-[#FECDD3] leading-none">
                  {summary.wrong}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80 mt-1">
                  Wrong
                </p>
              </div>
              <div className="hidden sm:block h-7 w-px bg-white/25" aria-hidden="true" />
              <div className="hidden sm:block">
                <p className="text-base sm:text-lg font-extrabold text-[#FDE68A] leading-none">
                  {summary.skipped}
                </p>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-white/80 mt-1">
                  Skipped
                </p>
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            {!isSubmitted ? (
              <button
                type="button"
                onClick={handleSubmitClick}
                className="h-9 px-4 rounded-full bg-white text-slate-900 hover:bg-[#FDE68A] text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors shadow-sm"
              >
                <Send size={13} /> Submit & See Result
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSolutionsInReview((prev) => !prev)}
                className={`h-9 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-colors border ${
                  showSolutionsInReview
                    ? 'bg-white text-slate-900 border-white shadow-sm'
                    : 'bg-white/16 hover:bg-white/26 text-white border-white/30'
                }`}
              >
                {showSolutionsInReview ? <EyeOff size={13} /> : <Eye size={13} />}
                {showSolutionsInReview ? 'Hide Solutions' : 'Show Solutions'}
              </button>
            )}

            {(summary.attempted > 0 || session.elapsedSeconds > 10 || isSubmitted) && (
              <button
                type="button"
                onClick={handleResetClick}
                className="h-9 px-3.5 rounded-full bg-rose-500/25 hover:bg-rose-500/45 border border-rose-200/40 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw size={13} /> {isSubmitted ? 'Reattempt' : 'Reset'}
              </button>
            )}
          </div>
        </div>

        {/* Luminous progress track */}
        <div className="relative z-10 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-white/85 tabular-nums">
            <span>{isSubmitted ? 'Final Score' : 'Sheet Attempted'}</span>
            <span className="text-[#FDE68A] font-bold">
              {isSubmitted ? `${scorePct}%` : `${summary.pct}%`}
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-white/20 overflow-hidden">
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
          className="ss-card relative overflow-hidden p-5 sm:p-6 space-y-5"
          style={{
            borderColor: `color-mix(in srgb, ${perfMeta.color} 35%, transparent)`,
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[4px]"
            style={{
              background: `linear-gradient(90deg, ${perfMeta.color}, #2563EB, #7C3AED)`,
            }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md"
                style={{
                  background: `linear-gradient(135deg, ${perfMeta.color}, #2563EB)`,
                }}
              >
                <Award size={24} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: perfMeta.color }}
                  >
                    Overall Result · {perfMeta.label}
                  </span>
                </div>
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
                className="ss-btn-secondary h-9 px-3.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-40"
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

          {/* 4 clean metric columns */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.05] px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 size={13} /> Correct
              </p>
              <p className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {summary.correct}
              </p>
            </div>
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/[0.05] px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 flex items-center gap-1">
                <XCircle size={13} /> Wrong
              </p>
              <p className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-0.5">
                {summary.wrong}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-semibold text-[var(--text-muted)] flex items-center gap-1">
                <Target size={13} /> Accuracy
              </p>
              <p className="text-xl font-extrabold text-[var(--text-primary)] mt-0.5">
                {summary.accuracy}%
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-2.5 tabular-nums">
              <p className="text-[11px] font-semibold text-[var(--text-muted)] flex items-center gap-1">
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

          {/* Segmented breakdown bar */}
          <div className="space-y-1.5">
            <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[var(--border-hairline)]">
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
            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] tabular-nums">
              <span>
                Graded: <strong className="text-[var(--text-primary)]">{summary.gradedTotal}</strong> Qs
                {summary.total > summary.gradedTotal && ' (+1 subjective self-check)'}
              </span>
              <span>Skipped: {summary.skipped}</span>
            </div>
          </div>
        </section>
      )}

      {/* Clean underline filter tabs — zero box background */}
      <nav
        ref={questionsStartRef}
        aria-label="Filter questions"
        className="flex items-center gap-4 sm:gap-6 border-b border-[var(--border-hairline)] overflow-x-auto no-scrollbar px-0.5"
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
              className={`relative pb-2.5 px-1 text-xs sm:text-[13px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[11px] tabular-nums ${active ? 'font-extrabold' : 'opacity-70'}`}
                style={active ? { color: sheet.subjectColor } : undefined}
              >
                {tab.count}
              </span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${sheet.subjectColor}, #2563EB)`,
                  }}
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Open, background-free continuous question stream */}
      {visibleQuestions.length === 0 ? (
        <div className="py-16 text-center space-y-2.5">
          <svg viewBox="0 0 90 64" className="mx-auto w-24 h-16 opacity-80" aria-hidden="true">
            <circle cx="36" cy="32" r="20" fill="none" stroke={sheet.subjectColor} strokeWidth="2" />
            <circle cx="54" cy="32" r="20" fill="none" stroke="#2563EB" strokeWidth="2" strokeDasharray="4 3" />
            <circle cx="45" cy="32" r="4" fill="#0D9488" />
          </svg>
          <p className="font-display text-sm font-bold">No questions match this filter</p>
          <p className="text-xs text-[var(--text-muted)]">
            Tap &ldquo;All&rdquo; above to view the complete chapter sheet.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)]">
          {(() => {
            let lastSection = '';
            let lastPassage = '';

            return visibleQuestions.map((q) => {
              const entry = session.answers[q.num];
              const hasAnswer = Boolean(entry?.selected && entry.selected.trim().length > 0);
              const isMulti = q.kind === 'MULTI';
              const isNumerical = q.kind === 'NUMERICAL';
              const isSubjective = q.kind === 'SUBJECTIVE';
              const correctIds = normalizeMulti(q.answer).split(',');
              const hasDiagramOptions = Boolean(q.options?.some((o) => o.diagram));
              const showSectionHeader = q.section !== lastSection;
              lastSection = q.section;

              const showPassage = Boolean(q.passage && q.passage !== lastPassage);
              if (q.passage) lastPassage = q.passage;

              const selectedMulti = isMulti && entry?.selected ? entry.selected.split(',').filter(Boolean) : [];
              const numValue = isNumerical ? entry?.selected || '' : '';
              const showSolution = isSubmitted && showSolutionsInReview;

              const universalLabel = q.num === 29 ? 'X' : 'U';
              const solidDiagram = q.num === 30;

              const evaluatedCorrect = isSubmitted && !isSubjective && hasAnswer ? entry?.correct === true : undefined;

              const badgeClass =
                isSubmitted && !isSubjective && hasAnswer
                  ? evaluatedCorrect
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                  : 'text-white';

              const badgeStyle =
                isSubmitted && !isSubjective && hasAnswer
                  ? undefined
                  : !isSubmitted && hasAnswer
                    ? { backgroundColor: sheet.subjectColor }
                    : { background: `linear-gradient(135deg, ${sheet.subjectColor}, #2563EB)` };

              return (
                <React.Fragment key={q.num}>
                  {showSectionHeader && (
                    <div className="pt-8 pb-3 first:pt-2 border-t-0">
                      <div className="flex items-center gap-3">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0 shadow-sm"
                          style={{
                            background: `linear-gradient(135deg, ${sheet.subjectColor}, #2563EB)`,
                          }}
                          aria-hidden="true"
                        >
                          <Sparkles size={13} />
                        </span>
                        <h3 className="font-display text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.14em] text-[var(--text-primary)]">
                          {q.section}
                        </h3>
                        <div
                          className="h-[1.5px] flex-1 rounded-full opacity-40"
                          style={{
                            background: `linear-gradient(90deg, ${sheet.subjectColor}, #2563EB, transparent)`,
                          }}
                        />
                        <span
                          className="text-[11px] font-bold opacity-60 hidden sm:inline"
                          style={{ color: sheet.subjectColor }}
                          aria-hidden="true"
                        >
                          ✦
                        </span>
                      </div>
                    </div>
                  )}

                  {showPassage && q.passage && (
                    <div
                      className="my-4 pl-4 sm:pl-5 py-3 border-l-[3px] border-t-0 space-y-1.5"
                      style={{ borderLeftColor: sheet.subjectColor }}
                    >
                      <div
                        className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider"
                        style={{ color: sheet.subjectColor }}
                      >
                        <BookOpen size={13} /> Comprehension Passage · Q39 – Q40
                      </div>
                      <p className="text-[13.5px] sm:text-[14.5px] leading-relaxed text-[var(--text-secondary)] italic">
                        {q.passage}
                      </p>
                    </div>
                  )}

                  {/* Completely open question — ZERO background box */}
                  <article id={`sheet-q-${q.num}`} className="py-5 sm:py-6 space-y-4">
                    <div className="flex items-start gap-3 sm:gap-3.5">
                      <span
                        className={`w-8 h-8 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums mt-0.5 shadow-sm ${badgeClass}`}
                        style={badgeStyle}
                      >
                        {isSubmitted && !isSubjective && hasAnswer && evaluatedCorrect ? (
                          <Check size={14} strokeWidth={3} />
                        ) : (
                          q.num
                        )}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5 pt-0.5">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {isMulti && (
                            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              Multi-Correct
                            </span>
                          )}
                          {isNumerical && (
                            <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                              <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                              Numerical Type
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
                              Subjective · 7 Sub-parts
                            </span>
                          )}
                          {!isSubmitted && hasAnswer && (
                            <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                              • Saved
                            </span>
                          )}
                          {isSubmitted && !isSubjective && !hasAnswer && (
                            <span className="text-[10.5px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                              • Skipped
                            </span>
                          )}
                        </div>
                        <p className="text-[14.5px] sm:text-[15.5px] leading-relaxed font-semibold text-[var(--text-primary)]">
                          {q.stem}
                        </p>
                      </div>
                    </div>

                    {/* Transparent floating Venn diagram */}
                    {q.diagram && (
                      <div className="flex justify-center py-2 sm:pl-11">
                        <VennDiagramSvg
                          variant={q.diagram}
                          universalLabel={universalLabel}
                          solid={solidDiagram}
                          className="w-full max-w-[245px]"
                        />
                      </div>
                    )}

                    {/* Open bordered options — answers NEVER revealed before Submit */}
                    {(q.kind === 'MCQ' || q.kind === 'MULTI') && q.options && (
                      <div
                        className={`sm:pl-11 grid grid-cols-1 sm:grid-cols-2 ${
                          hasDiagramOptions ? 'gap-3' : 'gap-2.5'
                        }`}
                      >
                        {q.options.map((opt) => {
                          const isPicked = isMulti
                            ? selectedMulti.includes(opt.id)
                            : entry?.selected === opt.id;
                          const isCorrectOption = correctIds.includes(opt.id);

                          let stateClasses =
                            'bg-transparent border-[var(--border-hairline)] hover:border-[#7C3AED]/65 text-[var(--text-primary)]';

                          if (isSubmitted) {
                            if (isCorrectOption) {
                              stateClasses =
                                'bg-emerald-500/[0.06] border-emerald-500/75 text-emerald-900 dark:text-emerald-200';
                            } else if (isPicked && !isCorrectOption) {
                              stateClasses =
                                'bg-rose-500/[0.06] border-rose-500/75 text-rose-900 dark:text-rose-200';
                            } else {
                              stateClasses =
                                'bg-transparent border-[var(--border-hairline)] opacity-55 text-[var(--text-secondary)]';
                            }
                          } else if (isPicked) {
                            stateClasses =
                              'bg-[#7C3AED]/[0.07] border-[#7C3AED] text-[var(--text-primary)]';
                          }

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={isSubmitted}
                              onClick={() =>
                                isMulti ? handleToggleMulti(q, opt.id) : handleSelectMcq(q, opt.id)
                              }
                              className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-all flex flex-col gap-2.5 disabled:cursor-default ${stateClasses}`}
                            >
                              <div className="flex items-start gap-2.5 w-full">
                                <span
                                  className={`w-5 h-5 ${
                                    isMulti ? 'rounded-md' : 'rounded-full'
                                  } text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 uppercase border transition-colors ${
                                    isSubmitted && isCorrectOption
                                      ? 'bg-emerald-600 border-emerald-600 text-white'
                                      : isSubmitted && isPicked && !isCorrectOption
                                        ? 'bg-rose-600 border-rose-600 text-white'
                                        : isPicked
                                          ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                                          : 'border-[var(--border-strong,var(--border-hairline))] text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {isSubmitted && isCorrectOption ? (
                                    <Check size={11} strokeWidth={3} />
                                  ) : (
                                    opt.id
                                  )}
                                </span>
                                <span className="text-[13.5px] leading-snug flex-1 font-medium">
                                  {opt.text}
                                </span>
                              </div>
                              {opt.diagram && (
                                <div className="flex justify-center w-full py-1">
                                  <VennDiagramSvg
                                    variant={opt.diagram}
                                    universalLabel={universalLabel}
                                    solid={solidDiagram}
                                    className="w-full max-w-[185px]"
                                  />
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Numerical input (silent save before submit) */}
                    {isNumerical && (
                      <div className="sm:pl-11 flex flex-wrap items-center gap-2.5">
                        <input
                          type="text"
                          inputMode="decimal"
                          disabled={isSubmitted}
                          value={numValue}
                          onChange={(e) => handleChangeNumerical(q, e.target.value)}
                          placeholder="Type your answer..."
                          className="ss-input h-9 px-3 text-sm w-48 tabular-nums bg-transparent disabled:opacity-80"
                          aria-label={`Answer for question ${q.num}`}
                        />
                        {isSubmitted && (
                          <span
                            className={`text-xs font-bold ${
                              !hasAnswer
                                ? 'text-[var(--text-muted)]'
                                : evaluatedCorrect
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-rose-600 dark:text-rose-400'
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

                    {/* Subjective self-mark button (answers reveal after submit) */}
                    {isSubjective && !isSubmitted && (
                      <div className="sm:pl-11 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleSubjectiveDone(q)}
                          className={`h-9 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                            hasAnswer
                              ? 'bg-[#7C3AED] border-[#7C3AED] text-white'
                              : 'bg-transparent border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[#7C3AED]/60'
                          }`}
                        >
                          <Check size={13} />
                          {hasAnswer ? 'Marked Solved on Paper' : 'Mark Solved on Paper'}
                        </button>
                      </div>
                    )}

                    {/* Revealed solution callout ONLY after Submit */}
                    {showSolution && (
                      <div
                        className={`sm:ml-11 border-l-[3px] pl-3.5 py-2 space-y-2 text-[13px] leading-relaxed ${
                          isSubjective
                            ? 'border-[#7C3AED]/75'
                            : !hasAnswer
                              ? 'border-[var(--border-strong,var(--border-hairline))]'
                              : evaluatedCorrect
                                ? 'border-emerald-500'
                                : 'border-rose-500'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold text-xs">
                          {isSubjective ? (
                            <span style={{ color: sheet.subjectColor }}>
                              Self-Check Answer: {q.answerLabel}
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

                        {q.subAnswers && q.subAnswers.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-0.5">
                            {q.subAnswers.map((sub) => (
                              <div
                                key={sub.label}
                                className="border-b border-dashed border-[var(--border-hairline)] pb-1 text-xs flex items-center justify-between gap-2 tabular-nums"
                              >
                                <span className="font-bold text-[var(--text-primary)]">
                                  {sub.label}
                                </span>
                                <span className="text-[var(--text-secondary)]">{sub.value}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <p className="text-[var(--text-secondary)]">{q.solution}</p>
                      </div>
                    )}
                  </article>
                </React.Fragment>
              );
            });
          })()}
        </div>
      )}

      {/* Bottom Finish & Submit CTA */}
      {!isSubmitted && (
        <div className="pt-6 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="font-display text-sm sm:text-base font-bold text-[var(--text-primary)] tabular-nums">
              {summary.attempted} of {summary.total} questions answered ·{' '}
              <span className="font-mono">{formatElapsedTime(session.elapsedSeconds)}</span>
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              {leftCount === 0
                ? 'All questions answered! Submit now to reveal answers and your final result.'
                : `${leftCount} question(s) remaining. You can still submit anytime to view results.`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSubmitClick}
            className="ss-btn-primary h-11 px-6 text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0"
          >
            <Send size={15} /> Submit Sheet & View Result
          </button>
        </div>
      )}

      {/* Clean inline submit confirmation modal when some questions are still unanswered */}
      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 flex items-center justify-center p-4"
          onClick={() => setConfirmSubmitOpen(false)}
        >
          <div
            className="ss-card ss-modal-enter relative overflow-hidden max-w-sm w-full p-6 space-y-4 shadow-2xl"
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
                className="ss-btn-secondary h-10 text-xs font-semibold"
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
    </div>
  );
};
