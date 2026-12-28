import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  Copy,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import {
  requestAiExplanation,
  type AiExplainRequest,
  type AiExplainResponse,
} from '../../services/aiStudyService';

interface AiStudyHelperModalProps {
  request: AiExplainRequest;
  title?: string;
  onClose: () => void;
  onSaveFixNote?: (text: string) => void | Promise<void>;
  saveButtonLabel?: string;
}

export const AiStudyHelperModal: React.FC<AiStudyHelperModalProps> = ({
  request,
  title,
  onClose,
  onSaveFixNote,
  saveButtonLabel = 'Save as Fix Note',
}) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiExplainResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);

  const runExplain = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setSaved(false);
    try {
      const data = await requestAiExplanation(request);
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate AI explanation.');
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void runExplain();
  }, [runExplain]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopy = async () => {
    if (!result) return;
    const text = [
      title || request.topic,
      '',
      `Explanation:\n${result.explanation}`,
      '',
      `Key Takeaway:\n${result.keyTakeaway}`,
      '',
      `Quick Tip:\n${result.quickTip}`,
      '',
      `Self-Check:\n${result.practiceHint}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleSave = async () => {
    if (!result || !onSaveFixNote) return;
    const combined = `${result.keyTakeaway} (${result.quickTip})`.trim();
    await onSaveFixNote(combined);
    setSaved(true);
  };

  const modeBadge =
    request.mode === 'mistake'
      ? 'Mistake Fixer'
      : request.mode === 'question'
        ? 'Question Tutor'
        : 'Note Breakdown';

  return (
    <div
      className="fixed inset-0 z-[90] bg-slate-950/60 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Gemini Study Helper"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ss-card ss-modal-enter relative w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-[var(--border-strong)]"
      >
        <div
          aria-hidden="true"
          className="h-[3px] w-full shrink-0 bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#0D9488]"
        />

        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-hairline)] flex items-start justify-between gap-3 shrink-0 bg-[var(--surface-card)]">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-violet-500/12 text-violet-700 dark:text-violet-300">
                <Sparkles size={11} /> {modeBadge}
              </span>
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                {request.subject}
              </span>
            </div>
            <h3 className="font-display text-[16px] sm:text-[17px] font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
              {title || request.topic || 'Concept Explanation'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI helper"
            className="ss-icon-btn w-8 h-8 flex items-center justify-center shrink-0"
          >
            <X size={17} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-3.5 bg-[var(--surface-card)]">
          {loading && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-11 h-11 rounded-2xl bg-violet-500/12 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                <Loader2 size={22} className="animate-spin" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Thinking through the concept...
                </p>
                <p className="text-xs text-[var(--text-muted)]">
                  Crafting a crisp JEE/NEET revision explanation
                </p>
              </div>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-rose-700 dark:text-rose-300">
                <AlertTriangle size={17} className="shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="font-semibold">Could not generate explanation</p>
                  <p>{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void runExplain()}
                className="ss-btn-secondary h-8.5 px-3 text-xs inline-flex items-center gap-1.5"
              >
                <RefreshCw size={13} /> Try Again
              </button>
            </div>
          )}

          {!loading && result && (
            <div className="space-y-3">
              <div className="rounded-xl bg-[var(--surface-subtle)]/70 border border-[var(--border-hairline)] p-3.5 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Step-by-Step Explanation
                </div>
                <p className="text-[13px] leading-relaxed text-[var(--text-primary)] whitespace-pre-line">
                  {result.explanation}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3.5 space-y-1">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  <Target size={12.5} /> Key Takeaway
                </div>
                <p className="text-[13px] font-medium leading-relaxed text-emerald-950 dark:text-emerald-100">
                  {result.keyTakeaway}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                    <Lightbulb size={12} /> Exam Tip
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                    {result.quickTip}
                  </p>
                </div>

                <div className="rounded-xl bg-blue-500/10 border border-blue-500/25 p-3 space-y-1">
                  <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-300">
                    <Sparkles size={12} /> Quick Self-Check
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-primary)]">
                    {result.practiceHint}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!result}
              onClick={() => void handleCopy()}
              className="ss-btn-secondary h-8.5 px-3 text-xs inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              {copied ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void runExplain()}
              className="ss-btn-secondary h-8.5 px-3 text-xs inline-flex items-center gap-1.5 disabled:opacity-45"
            >
              <RefreshCw size={13} /> Regenerate
            </button>
          </div>

          <div className="flex items-center gap-2">
            {onSaveFixNote && result && (
              <button
                type="button"
                disabled={saved}
                onClick={() => void handleSave()}
                className="ss-btn-primary h-8.5 px-3.5 text-xs inline-flex items-center gap-1.5 disabled:opacity-65"
              >
                {saved ? <Check size={13} /> : <BookmarkCheck size={13} />}
                {saved ? 'Saved!' : saveButtonLabel}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="ss-btn-secondary h-8.5 px-3 text-xs"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
