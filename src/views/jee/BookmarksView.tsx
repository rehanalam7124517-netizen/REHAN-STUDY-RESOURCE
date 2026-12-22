import React, { useMemo, useState } from 'react';
import { FileText, Play, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatSeconds } from '../../data/jeeDefaults';
import { deleteBookmark } from '../../services/jeeStore';

export const BookmarksView: React.FC = () => {
  const { snapshot, openLecturePlayer, openPdfReader, toast } = useApp();
  const [filter, setFilter] = useState<'ALL' | 'LECTURE' | 'PDF'>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...snapshot.bookmarks]
      .filter((b) => {
        if (filter !== 'ALL' && b.targetType !== filter) return false;
        if (q && !`${b.title} ${b.notes || ''}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [snapshot.bookmarks, filter, search]);

  return (
    <div className="space-y-4">
      <div className="ss-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] w-full">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved bookmarks..."
            className="ss-input pl-9 pr-3 h-10 text-xs w-full"
          />
        </div>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] w-full sm:w-auto">
          {(['ALL', 'LECTURE', 'PDF'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`w-full px-3 h-9 rounded-[11px] text-xs font-semibold transition ${
                filter === t
                  ? 'bg-[var(--surface-card)] text-[#0071E3] dark:text-[#0A84FF] shadow-sm'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {t === 'ALL' ? 'All' : t === 'LECTURE' ? 'Videos' : 'PDFs'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ss-card p-10 text-center text-sm text-[var(--text-muted)]">
          No bookmarks saved yet. Create timestamp bookmarks inside the Lecture Player or page bookmarks inside the PDF Reader.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filtered.map((bm) => {
            const sub = snapshot.subjects.find((s) => s.id === bm.subjectId);
            const lec = bm.targetType === 'LECTURE' ? snapshot.lectures.find((l) => l.id === bm.targetId) : null;
            const pdf = bm.targetType === 'PDF' ? snapshot.pdfs.find((p) => p.id === bm.targetId) : null;

            return (
              <div key={bm.id} className="ss-card p-4 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded inline-flex items-center gap-1 ${
                        bm.targetType === 'LECTURE'
                          ? 'bg-blue-500/15 text-blue-500'
                          : 'bg-indigo-500/15 text-indigo-500'
                      }`}
                    >
                      {bm.targetType === 'LECTURE' ? (
                        <>
                          <Play size={10} /> {formatSeconds(bm.timestampSeconds || 0)}
                        </>
                      ) : (
                        <>
                          <FileText size={10} /> Page {bm.pageNumber || 1}
                        </>
                      )}
                    </span>
                    {sub && <span className="text-[11px] text-[var(--text-muted)]">{sub.name}</span>}
                  </div>
                  <h4 className="text-sm font-semibold truncate">{bm.title}</h4>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    {lec ? lec.title : pdf ? pdf.title : 'Saved item'}
                  </div>
                  {bm.notes && (
                    <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap pt-1">
                      {bm.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (bm.targetType === 'LECTURE') {
                        openLecturePlayer(bm.targetId, bm.timestampSeconds || 0);
                      } else {
                        openPdfReader(bm.targetId, bm.pageNumber || 1);
                      }
                    }}
                    className="ss-btn-primary px-3 h-8 text-xs"
                  >
                    Jump
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void deleteBookmark(bm.id);
                      toast('Bookmark removed.', 'info');
                    }}
                    className="p-1 text-[var(--text-muted)] hover:text-red-500"
                    aria-label="Delete bookmark"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
