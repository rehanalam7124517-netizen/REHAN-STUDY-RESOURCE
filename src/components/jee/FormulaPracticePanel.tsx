import React, { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Flame,
  RotateCw,
  Shuffle,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  FORMULA_SUBJECT_META,
  JEE_FORMULAS,
  type JeeFormula,
} from '../../data/jeeFormulas';

interface FormulaPracticePanelProps {
  mode: 'flashcards' | 'quiz';
  formulas: JeeFormula[];
  revisedIds: Set<string>;
  onMarkRevised: (id: string) => void;
  toast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

interface QuizQuestion {
  target: JeeFormula;
  options: JeeFormula[];
}

function shuffleArr<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function fireConfetti(burst: 'small' | 'big' = 'small') {
  try {
    if (burst === 'big') {
      void confetti({
        particleCount: 55,
        angle: 60,
        spread: 62,
        origin: { x: 0.15, y: 0.72 },
        colors: ['#2563EB', '#7C3AED', '#0D9488', '#F59E0B', '#E11D48'],
      });
      void confetti({
        particleCount: 55,
        angle: 120,
        spread: 62,
        origin: { x: 0.85, y: 0.72 },
        colors: ['#2563EB', '#7C3AED', '#0D9488', '#F59E0B', '#E11D48'],
      });
    } else {
      void confetti({
        particleCount: 28,
        spread: 52,
        origin: { y: 0.76 },
        colors: ['#10B981', '#2563EB', '#7C3AED', '#F59E0B'],
      });
    }
  } catch {
    // ignore confetti errors in restricted webviews
  }
}

function buildQuestion(pool: JeeFormula[], excludeId?: string): QuizQuestion {
  const candidates = pool.length > 1 && excludeId ? pool.filter((f) => f.id !== excludeId) : pool;
  const target = candidates[Math.floor(Math.random() * candidates.length)];

  // Prefer distractors from same subject for realistic JEE practice
  const sameSubject = JEE_FORMULAS.filter(
    (f) => f.id !== target.id && f.subject === target.subject && f.expr !== target.expr
  );
  const otherPool = JEE_FORMULAS.filter(
    (f) => f.id !== target.id && f.subject !== target.subject && f.expr !== target.expr
  );
  const distractors: JeeFormula[] = [];
  for (const item of [...shuffleArr(sameSubject), ...shuffleArr(otherPool)]) {
    if (distractors.length >= 3) break;
    if (!distractors.some((d) => d.expr === item.expr)) {
      distractors.push(item);
    }
  }
  return {
    target,
    options: shuffleArr([target, ...distractors]),
  };
}

export const FormulaPracticePanel: React.FC<FormulaPracticePanelProps> = ({
  mode,
  formulas,
  revisedIds,
  onMarkRevised,
  toast,
}) => {
  const activePool = useMemo(
    () => (formulas.length >= 1 ? formulas : JEE_FORMULAS),
    [formulas]
  );

  // Flashcard state
  const [deck, setDeck] = useState<JeeFormula[]>(() => activePool);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setDeck(activePool);
    setCardIdx(0);
    setFlipped(false);
  }, [activePool]);

  const currentCard = deck[cardIdx] || deck[0];
  const masteredInDeck = useMemo(
    () => deck.filter((f) => revisedIds.has(f.id)).length,
    [deck, revisedIds]
  );

  const handleShuffleDeck = () => {
    setDeck(shuffleArr(activePool));
    setCardIdx(0);
    setFlipped(false);
    toast('Deck shuffled!', 'info');
  };

  const handleGotIt = () => {
    if (!currentCard) return;
    if (!revisedIds.has(currentCard.id)) {
      onMarkRevised(currentCard.id);
      fireConfetti('small');
      toast(`Marked "${currentCard.title}" revised!`, 'success');
    }
    if (cardIdx < deck.length - 1) {
      setCardIdx((i) => i + 1);
      setFlipped(false);
    } else {
      fireConfetti('big');
      toast('Deck complete! Great revision session.', 'success');
      setCardIdx(0);
      setFlipped(false);
    }
  };

  // Quiz state
  const QUIZ_LENGTH = Math.min(10, Math.max(5, activePool.length));
  const [question, setQuestion] = useState<QuizQuestion>(() => buildQuestion(activePool));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [finished, setFinished] = useState(false);

  const resetQuiz = useCallback(() => {
    setScore(0);
    setStreak(0);
    setAnswered(0);
    setSelectedId(null);
    setFinished(false);
    setQuestion(buildQuestion(activePool));
  }, [activePool]);

  useEffect(() => {
    resetQuiz();
  }, [resetQuiz]);

  const handleSelectOption = (optionId: string) => {
    if (selectedId || finished) return;
    setSelectedId(optionId);
    const correct = optionId === question.target.id;
    const nextAnswered = answered + 1;
    setAnswered(nextAnswered);

    if (correct) {
      const nextStreak = streak + 1;
      setScore((s) => s + 1);
      setStreak(nextStreak);
      if (nextStreak % 5 === 0) {
        fireConfetti('big');
        toast(`${nextStreak} streak! Unstoppable!`, 'success');
      } else {
        fireConfetti('small');
      }
      if (!revisedIds.has(question.target.id)) {
        onMarkRevised(question.target.id);
      }
    } else {
      setStreak(0);
    }
  };

  const handleNextQuestion = () => {
    if (answered >= QUIZ_LENGTH) {
      setFinished(true);
      if (score >= Math.ceil(QUIZ_LENGTH * 0.7)) {
        fireConfetti('big');
      }
      return;
    }
    setSelectedId(null);
    setQuestion(buildQuestion(activePool, question.target.id));
  };

  if (mode === 'flashcards' && currentCard) {
    const meta = FORMULA_SUBJECT_META[currentCard.subject];
    const isRevised = revisedIds.has(currentCard.id);
    const progressPct = Math.round(((cardIdx + 1) / deck.length) * 100);

    return (
      <div className="space-y-3.5">
        {/* Progress & Shuffle Row */}
        <div className="ss-card p-3 flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-[11.5px] font-semibold">
              <span className="text-[var(--text-primary)] tabular-nums">
                Card {cardIdx + 1} of {deck.length}
              </span>
              <span className="text-emerald-600 dark:text-emerald-400 tabular-nums">
                {masteredInDeck}/{deck.length} revised
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${progressPct}%`,
                  background: `linear-gradient(90deg, ${meta.color}, #10B981)`,
                }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={handleShuffleDeck}
            className="ss-btn-secondary h-9 px-3 text-[11.5px] inline-flex items-center gap-1.5 shrink-0"
          >
            <Shuffle size={13} /> Shuffle
          </button>
        </div>

        {/* Interactive Flip Card */}
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className="w-full ss-card ss-card-interactive relative overflow-hidden p-5 sm:p-8 min-h-[230px] sm:min-h-[250px] flex flex-col items-center justify-center text-center gap-3 transition-all active:scale-[0.99]"
          style={{
            background: flipped
              ? `linear-gradient(155deg, ${meta.bg} 0%, var(--surface-card) 82%)`
              : `linear-gradient(155deg, color-mix(in srgb, ${meta.color} 11%, var(--surface-card)) 0%, var(--surface-card) 78%)`,
            borderColor: `color-mix(in srgb, ${meta.color} 34%, transparent)`,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-6 -top-6 w-28 h-28 rounded-full opacity-[0.12]"
            style={{ backgroundColor: meta.color }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-6 -bottom-6 w-24 h-24 rounded-full opacity-[0.10]"
            style={{ backgroundColor: meta.color }}
          />

          <div className="relative z-10 flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider">
            <span style={{ color: meta.color }}>{meta.short}</span>
            <span className="text-[var(--text-muted)]">·</span>
            <span className="text-[var(--text-muted)]">Class {currentCard.classLevel}</span>
            <span className="text-[var(--text-muted)]">·</span>
            <span style={{ color: currentCard.examLevel === 'ADVANCED' ? '#D97706' : 'var(--text-muted)' }}>
              {currentCard.examLevel === 'ADVANCED' ? 'JEE Adv' : 'JEE Main'}
            </span>
            {isRevised && (
              <CheckCircle2 size={13} className="text-emerald-500 ml-0.5" aria-label="Revised" />
            )}
          </div>

          {!flipped ? (
            <div className="relative z-10 space-y-2 max-w-lg">
              <div className="text-[11px] font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                {currentCard.chapter}
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-snug">
                {currentCard.title}
              </h3>
              <p className="text-[12px] text-[var(--text-muted)] pt-2 inline-flex items-center gap-1.5">
                <Sparkles size={12} style={{ color: meta.color }} />
                Tap card to reveal formula
              </p>
            </div>
          ) : (
            <div className="relative z-10 space-y-2.5 max-w-xl">
              <div className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                {currentCard.title}
              </div>
              <div className="font-math text-lg sm:text-2xl font-bold text-[var(--text-primary)] leading-relaxed break-words px-2">
                {currentCard.expr}
              </div>
              {currentCard.note && (
                <p className="text-[12px] text-[var(--text-muted)] leading-snug max-w-md mx-auto">
                  {currentCard.note}
                </p>
              )}
              <p className="text-[10.5px] text-[var(--text-muted)] pt-1">
                Tap again to flip back
              </p>
            </div>
          )}
        </button>

        {/* Action Strip (Single Line) */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => {
              setCardIdx((i) => (i > 0 ? i - 1 : deck.length - 1));
              setFlipped(false);
            }}
            className="ss-btn-secondary h-10 text-[12.5px] inline-flex items-center justify-center gap-1.5"
          >
            <ArrowLeft size={14} /> Prev
          </button>
          <button
            type="button"
            onClick={handleGotIt}
            className="h-10 rounded-full text-[12.5px] font-semibold text-white inline-flex items-center justify-center gap-1.5 shadow-sm transition active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)' }}
          >
            <CheckCircle2 size={14} /> Got It!
          </button>
          <button
            type="button"
            onClick={() => {
              setCardIdx((i) => (i + 1) % deck.length);
              setFlipped(false);
            }}
            className="ss-btn-secondary h-10 text-[12.5px] inline-flex items-center justify-center gap-1.5"
          >
            Next <ArrowRight size={14} />
          </button>
        </div>
      </div>
    );
  }

  // Quiz Mode
  if (finished) {
    const pct = Math.round((score / QUIZ_LENGTH) * 100);
    return (
      <div className="ss-card p-6 sm:p-8 text-center space-y-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ background: 'radial-gradient(circle at center, #7C3AED 0%, transparent 70%)' }}
        />
        <div className="relative z-10 w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 text-amber-500 flex items-center justify-center">
          <Trophy size={28} />
        </div>
        <div className="relative z-10 space-y-1">
          <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
            {pct >= 80 ? 'Sharp Memory!' : pct >= 50 ? 'Solid Effort!' : 'Keep Revising!'}
          </h3>
          <p className="text-[13px] text-[var(--text-muted)]">
            You scored <strong className="text-[var(--text-primary)] font-math">{score}/{QUIZ_LENGTH}</strong> ({pct}%) in this Formula Quick Quiz.
          </p>
        </div>
        <button
          type="button"
          onClick={resetQuiz}
          className="relative z-10 ss-btn-primary h-10 px-6 text-[13px] inline-flex items-center justify-center gap-2 mx-auto"
        >
          <RotateCw size={14} /> Play Another Round
        </button>
      </div>
    );
  }

  const meta = FORMULA_SUBJECT_META[question.target.subject];

  return (
    <div className="space-y-3.5">
      {/* Live Score & Streak Bar */}
      <div className="grid grid-cols-3 gap-2">
        <div className="ss-card p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Question
          </div>
          <div className="font-display text-lg font-bold tabular-nums text-[var(--text-primary)] leading-tight mt-0.5">
            {Math.min(answered + (selectedId ? 0 : 1), QUIZ_LENGTH)}/{QUIZ_LENGTH}
          </div>
        </div>
        <div className="ss-card p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
            Score
          </div>
          <div className="font-display text-lg font-bold tabular-nums text-emerald-600 dark:text-emerald-400 leading-tight mt-0.5">
            {score}
          </div>
        </div>
        <div className="ss-card p-2.5 text-center">
          <div className="text-[10px] font-bold uppercase tracking-wider text-amber-500 inline-flex items-center gap-0.5">
            <Flame size={10} /> Streak
          </div>
          <div className="font-display text-lg font-bold tabular-nums text-amber-500 leading-tight mt-0.5">
            {streak}
          </div>
        </div>
      </div>

      {/* Question Card */}
      <div
        className="ss-card p-4 sm:p-5 space-y-4 relative overflow-hidden"
        style={{
          background: `linear-gradient(155deg, color-mix(in srgb, ${meta.color} 8%, var(--surface-card)) 0%, var(--surface-card) 82%)`,
          borderColor: `color-mix(in srgb, ${meta.color} 24%, transparent)`,
        }}
      >
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10.5px] font-bold uppercase tracking-wider">
            <span className="inline-flex items-center gap-1.5" style={{ color: meta.color }}>
              <Brain size={13} />
              {meta.short} · {question.target.chapter}
            </span>
            <span className="text-[var(--text-muted)]">Class {question.target.classLevel}</span>
          </div>
          <h3 className="font-display text-[17px] sm:text-xl font-bold text-[var(--text-primary)] leading-snug">
            Which formula represents: {question.target.title}?
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {question.options.map((opt, idx) => {
            const isSelected = selectedId === opt.id;
            const isCorrect = opt.id === question.target.id;
            let stateStyle =
              'border-[var(--border-hairline)] bg-[var(--surface-card)] hover:border-[var(--accent-primary)]';
            if (selectedId) {
              if (isCorrect) {
                stateStyle =
                  'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
              } else if (isSelected && !isCorrect) {
                stateStyle = 'border-rose-500 bg-rose-500/12 text-rose-700 dark:text-rose-300';
              } else {
                stateStyle = 'border-[var(--border-hairline)] opacity-55';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={Boolean(selectedId)}
                onClick={() => handleSelectOption(opt.id)}
                className={`p-3 rounded-xl border text-left transition-all flex items-start gap-2.5 ${stateStyle}`}
              >
                <span className="w-5 h-5 rounded-full bg-[var(--surface-subtle)] text-[10.5px] font-bold flex items-center justify-center shrink-0 mt-0.5 text-[var(--text-secondary)]">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="font-math text-[12px] sm:text-[12.5px] font-semibold leading-snug break-words flex-1">
                  {opt.expr}
                </span>
                {selectedId && isCorrect && (
                  <CheckCircle2 size={15} className="text-emerald-500 shrink-0 mt-0.5" />
                )}
                {selectedId && isSelected && !isCorrect && (
                  <XCircle size={15} className="text-rose-500 shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {selectedId && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
            <div className="text-[12px] text-[var(--text-secondary)] leading-snug">
              <strong
                className={
                  selectedId === question.target.id
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }
              >
                {selectedId === question.target.id ? 'Correct! ' : 'Not quite. '}
              </strong>
              {question.target.note || `${question.target.title}: ${question.target.expr}`}
            </div>
            <button
              type="button"
              onClick={handleNextQuestion}
              className="ss-btn-primary h-9 px-4 text-[12px] inline-flex items-center justify-center gap-1.5 shrink-0"
            >
              {answered >= QUIZ_LENGTH ? 'See Results' : 'Next Question'}
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
