import React, { useMemo, useState } from 'react';
import { Bookmark, FileText, Play, Search, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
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

  const videoCount = snapshot.bookmarks.filter((b) => b.targetType === 'LECTURE').length;
  const pdfCount = snapshot.bookmarks.filter((b) => b.targetType === 'PDF').length;

  return (
    <div className="space-y-5">
      <PageBanner
        tone="rose"
        icon={Bookmark}
        title="Saved Bookmarks"
        subtitle="Jump straight back to exact lecture timestamps and highlighted PDF pages."
        statValue={String(videoCount)}
        statLabel="Videos"
        secondaryStatValue={String(pdfCount)}
        secondaryStatLabel="PDF pages"
      />
      <div className="ss-card p-4 flex flex-col sm:flex-row sm:items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved bookmarks..."
            className="ss-input pl-9 pr-3.5 h-9 text-[12.5px] w-full"
          />
        </div>
        <div className="ss-segment grid grid-cols-3 gap-1 w-full sm:flex-1 sm:max-w-sm">
          {(['ALL', 'LECTURE', 'PDF'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilter(t)}
              className={`ss-segment-btn w-full h-8 text-[12px] font-semibold whitespace-nowrap ${
                filter === t ? 'ss-segment-btn-active' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t === 'ALL' ? 'All' : t === 'LECTURE' ? 'Videos' : 'PDFs'}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="ss-card p-10 text-center space-y-2 relative overflow-hidden">
          <svg viewBox="0 0 120 74" className="w-24 h-16 mx-auto opacity-90" aria-hidden="true">
            <defs>
              <linearGradient id="bmEmptyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#EC4899" stopOpacity="0.08" />
              </linearGradient>
            </defs>
            <ellipse cx="60" cy="39" rx="44" ry="26" fill="url(#bmEmptyGrad)" />
            <ellipse cx="60" cy="39" rx="34" ry="12" fill="none" stroke="#F43F5E" strokeWidth="1.4" strokeDasharray="4 4" opacity="0.5" transform="rotate(-14 60 39)" />
            <path d="M46 18 C46 15.8 47.8 14 50 14 H70 C72.2 14 74 15.8 74 18 V58 L60 49 L46 58 Z" fill="none" stroke="#E11D48" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M90 19 L92 24 L97 26 L92 28 L90 33 L88 28 L83 26 L88 24 Z" fill="#F59E0B" />
            <circle cx="29" cy="26" r="2.8" fill="#6366F1" opacity="0.65" />
            <circle cx="94" cy="51" r="2.4" fill="#10B981" opacity="0.65" />
          </svg>
          <p className="font-display text-sm font-semibold">No bookmarks saved</p>
          <p className="text-xs text-[var(--text-muted)]">
            Create timestamp bookmarks inside the Lecture Player or page bookmarks inside the PDF Reader.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((bm) => {
            const sub = snapshot.subjects.find((s) => s.id === bm.subjectId);
            const lec = bm.targetType === 'LECTURE' ? snapshot.lectures.find((l) => l.id === bm.targetId) : null;
            const pdf = bm.targetType === 'PDF' ? snapshot.pdfs.find((p) => p.id === bm.targetId) : null;

            return (
              <div
                key={bm.id}
                className="ss-card ss-card-interactive p-5 flex items-start justify-between gap-4"
                style={{
                  background: `linear-gradient(155deg, color-mix(in srgb, ${bm.targetType === 'LECTURE' ? '#2563EB' : '#E11D48'} 8%, var(--surface-card)) 0%, var(--surface-card) 70%)`,
                }}
              >
                <span
                  className="w-9 h-9 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5"
                  style={{ backgroundColor: bm.targetType === 'LECTURE' ? '#2563EB' : '#E11D48' }}
                >
                  {bm.targetType === 'LECTURE' ? <Play size={14} className="ml-0.5" /> : <FileText size={15} />}
                </span>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] tabular-nums">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--accent-text)]">
                      {bm.targetType === 'LECTURE' ? (
                        <>
                          <Play size={11} /> {formatSeconds(bm.timestampSeconds || 0)}
                        </>
                      ) : (
                        <>
                          <FileText size={11} /> Page {bm.pageNumber || 1}
                        </>
                      )}
                    </span>
                    {sub && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{sub.name}</span>
                      </>
                    )}
                  </div>
                  <h4 className="font-display text-[15px] font-semibold truncate">{bm.title}</h4>
                  <div className="text-xs text-[var(--text-muted)] truncate">
                    {lec ? lec.title : pdf ? pdf.title : 'Saved item'}
                  </div>
                  {bm.notes && (
                    <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap pt-1 leading-relaxed">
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
                    className="ss-btn-primary px-3.5 h-8 text-xs"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void deleteBookmark(bm.id);
                      toast('Bookmark removed.', 'info');
                    }}
                    className="ss-icon-btn w-8 h-8 flex items-center justify-center hover:text-[var(--tone-danger)]"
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
