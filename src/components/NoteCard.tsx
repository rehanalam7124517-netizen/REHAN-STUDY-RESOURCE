import React, { useState } from 'react';
import { Pin, Trash2, Edit2, Bookmark } from 'lucide-react';
import type { NoteItem, NoteType } from '../types';

interface NoteCardProps {
  note: NoteItem;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onEdit,
  onDelete,
  onTogglePin,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);

  const getTypeLabel = (type: NoteType) => {
    switch (type) {
      case 'IMPORTANT':
        return { text: 'Important', color: 'text-[#C93400]' };
      case 'FORMULA':
        return { text: 'Formula', color: 'text-[#007AFF]' };
      case 'MISTAKE':
        return { text: 'Mistake', color: 'text-[#FF3B30]' };
      case 'REVISION':
        return { text: 'Revision', color: 'text-[#5856D6]' };
      default:
        return { text: 'Note', color: 'text-[#636366]' };
    }
  };

  const label = getTypeLabel(note.noteType);

  return (
    <article
      className={`apple-card p-4 sm:p-5 transition-colors ${
        note.isPinned ? 'ring-1 ring-[#FF9500]/40' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-2.5">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap text-[12px] mb-1">
            <span className={`font-semibold ${label.color}`}>{label.text}</span>
            <span className="text-[#C7C7CC]" aria-hidden="true">·</span>
            <span className="font-semibold text-[#1C1C1E]">{note.subject}</span>
            {note.chapter && (
              <>
                <span className="text-[#C7C7CC]" aria-hidden="true">·</span>
                <span className="text-[#8E8E93] truncate max-w-[160px]">{note.chapter}</span>
              </>
            )}
          </div>

          <h4 className="text-[16px] font-semibold text-[#1C1C1E] leading-snug">
            {note.title}
          </h4>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onTogglePin}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              note.isPinned
                ? 'text-[#FF9500] bg-[#FF9500]/12'
                : 'text-[#8E8E93] hover:text-[#1C1C1E] hover:bg-[#F2F2F7]'
            }`}
            title={note.isPinned ? 'Unpin note' : 'Pin note'}
          >
            <Pin className={`w-4 h-4 ${note.isPinned ? 'fill-[#FF9500]' : ''}`} />
          </button>

          <button
            onClick={onEdit}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#007AFF] hover:bg-[#F2F2F7] transition-colors"
            title="Edit Note"
          >
            <Edit2 className="w-4 h-4" />
          </button>

          {confirmDelete ? (
            <button
              onClick={() => {
                setConfirmDelete(false);
                onDelete();
              }}
              onBlur={() => setConfirmDelete(false)}
              className="px-2.5 h-8 rounded-full bg-[#FF3B30] text-white text-[11px] font-semibold transition-all"
            >
              Delete
            </button>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#F2F2F7] transition-colors"
              title="Delete Note"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <div className="text-[14px] text-[#3A3A3C] whitespace-pre-wrap leading-relaxed bg-[#F2F2F7]/75 p-3.5 rounded-[14px]">
        {note.content}
      </div>

      <div className="mt-3 flex items-center justify-between text-[11px] text-[#8E8E93]">
        <span className="tabular-nums">Updated {new Date(note.updatedAt).toLocaleDateString()}</span>
        {note.isPinned && (
          <span className="text-[#C93400] font-semibold inline-flex items-center gap-1">
            <Bookmark className="w-3 h-3 fill-[#FF9500] text-[#FF9500]" /> Pinned
          </span>
        )}
      </div>
    </article>
  );
};
