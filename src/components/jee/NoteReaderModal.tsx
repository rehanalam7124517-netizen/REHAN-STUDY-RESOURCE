import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Edit3,
  Pin,
  RotateCw,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AiStudyHelperModal } from './AiStudyHelperModal';
import { NoteContentRenderer } from './NoteContentRenderer';
import type { JeeNote, JeeNoteType, Subject } from '../../types/jee';

interface NoteReaderModalProps {
  note: JeeNote;
  subject?: Subject;
  chapterTitle?: string;
  lectureTitle?: string;
  typeColor: string;
  canShare: boolean;
  onClose: () => void;
  onEdit: (note: JeeNote) => void;
  onTogglePin: (note: JeeNote) => void;
  onScheduleRevision: (note: JeeNote) => void;
  onShare: (note: JeeNote) => void;
  onDelete: (note: JeeNote) => void;
}

const NOTE_TYPE_LABEL: Record<JeeNoteType, string> = {
  NORMAL: 'Chapter Note',
  IMPORTANT: 'Important',
  FORMULA: 'Formula Sheet',
  MISTAKE: 'Mistake Note',
  REVISION: 'Revision Note',
};

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function estimateReadMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 180));
}

export const NoteReaderModal: React.FC<NoteReaderModalProps> = ({
  note,
  subject,
  chapterTitle,
  lectureTitle,
  typeColor,
  canShare,
  onClose,
  onEdit,
  onTogglePin,
  onScheduleRevision,
  onShare,
  onDelete,
}) => {
  const [copied, setCopied] = useState(false);
  const [showAi, setShowAi] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const accent = subject?.color || typeColor;
  const wordCount = note.content.trim().split(/\s+/).filter(Boolean).length;
  const readMins = estimateReadMinutes(note.content);
  const updatedLabel = formatShortDate(note.updatedAt);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`${note.title}\n\n${note.content}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-2 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={note.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="ss-card ss-modal-enter relative w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl border border-[var(--border-strong)]"
      >
        {/* Top accent hairline */}
        <div
          aria-hidden="true"
          className="h-[3px] w-full shrink-0"
          style={{
            background: `linear-gradient(90deg, ${accent}, ${typeColor})`,
          }}
        />

        {/* Reader Header */}
        <div
          className="px-4 sm:px-7 py-4 border-b border-[var(--border-hairline)] shrink-0"
          style={{
            background: `linear-gradient(135deg, color-mix(in srgb, ${accent} 9%, var(--surface-card)) 0%, var(--surface-card) 72%)`,
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
                <span className="font-semibold" style={{ color: accent }}>
                  {subject?.name || 'Subject'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{NOTE_TYPE_LABEL[note.noteType]}</span>
                {chapterTitle && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--text-secondary)]">{chapterTitle}</span>
                  </>
                )}
                {note.isPinned && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[var(--tone-warning)] font-medium">
                      <Pin size={11.5} /> Pinned
                    </span>
                  </>
                )}
                {note.markedForRevision && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--tone-success)] font-medium">
                      Revision marked
                    </span>
                  </>
                )}
              </div>

              <h2
                className="font-display text-[20px] sm:text-[24px] font-bold tracking-tight text-[var(--text-primary)] leading-snug"
                style={{ textWrap: 'balance' }}
              >
                {note.title}
              </h2>

              <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] tabular-nums">
                <span>{wordCount} words</span>
                <span aria-hidden="true">·</span>
                <span>{readMins} min read</span>
                {updatedLabel && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Updated {updatedLabel}</span>
                  </>
                )}
                {lectureTitle && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate max-w-[260px]">{lectureTitle}</span>
                  </>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="ss-icon-btn w-9 h-9 flex items-center justify-center shrink-0"
              aria-label="Close reader"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Formatted Notebook Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-9 py-6 sm:py-8 bg-[var(--surface-card)]">
          <div className="max-w-3xl mx-auto">
            <NoteContentRenderer content={note.content} accentColor={accent} />
          </div>
        </div>

        {/* Reader Footer Actions */}
        <div className="px-4 sm:px-7 py-3 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55 flex items-center justify-between gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => onTogglePin(note)}
              className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Pin size={13.5} className={note.isPinned ? 'text-[var(--tone-warning)]' : ''} />
              {note.isPinned ? 'Unpin' : 'Pin'}
            </button>
            <button
              type="button"
              onClick={() => onScheduleRevision(note)}
              className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCw size={13.5} /> Revise Tomorrow
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {copied ? <Check size={13.5} className="text-[var(--tone-success)]" /> : <Copy size={13.5} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={() => setShowAi(true)}
              className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 text-violet-700 dark:text-violet-300 border-violet-500/30 bg-violet-500/8 hover:bg-violet-500/15"
            >
              <Sparkles size={13.5} /> Explain with AI
            </button>
            <button
              type="button"
              disabled={!canShare}
              onClick={() => onShare(note)}
              title={canShare ? 'Share with all users' : 'Sign in to share'}
              className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-45"
            >
              <Share2 size={13.5} /> Share
            </button>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onDelete(note)}
              className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--tone-danger)]"
              aria-label="Delete note"
              title="Delete note"
            >
              <Trash2 size={15} />
            </button>
            <button
              type="button"
              onClick={() => onEdit(note)}
              className="ss-btn-primary h-9 px-4 text-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Edit3 size={13.5} /> Edit Note
            </button>
          </div>
        </div>
      </div>

      {showAi && (
        <AiStudyHelperModal
          title={note.title}
          request={{
            mode: 'note',
            subject: subject?.name || 'JEE Subject',
            topic: chapterTitle ? `${chapterTitle} — ${note.title}` : note.title,
            content: note.content,
          }}
          onClose={() => setShowAi(false)}
        />
      )}
    </div>
  );
};
