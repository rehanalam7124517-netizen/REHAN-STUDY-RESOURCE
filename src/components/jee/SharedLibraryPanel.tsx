import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ClipboardList,
  Download,
  FileText,
  Globe,
  Loader2,
  Play,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getTodayStr } from '../../data/jeeDefaults';
import {
  addExternalPdf,
  addPracticeSet,
  addSmartLecture,
  createChapter,
  saveNote,
} from '../../services/jeeStore';
import {
  deleteSharedItem,
  isSafeHttpUrl,
  listSharedItems,
} from '../../services/sharedLibraryService';
import {
  PDF_CATEGORY_LABELS,
  type PdfCategory,
  type SharedItemType,
  type SharedLibraryItem,
} from '../../types/jee';

interface SharedLibraryPanelProps {
  itemType: SharedItemType;
  onWatchSharedLecture?: (lectureId: string) => void;
}

export const SharedLibraryPanel: React.FC<SharedLibraryPanelProps> = ({
  itemType,
  onWatchSharedLecture,
}) => {
  const {
    user,
    snapshot,
    openAuthModal,
    openLecturePlayer,
    openPdfReader,
    requestConfirm,
    toast,
  } = useApp();

  const [items, setItems] = useState<SharedLibraryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadItems = useCallback(async () => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    try {
      const rows = await listSharedItems(itemType, 200);
      setItems(rows);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not load shared library.', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, itemType, toast]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (subjectFilter !== 'ALL' && item.subjectId !== subjectFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.chapterTitle || ''} ${item.content || ''} ${item.authorName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, subjectFilter, search]);

  const resolveChapterId = async (subjectId: string, chapterTitle?: string): Promise<string> => {
    const clean = (chapterTitle || '').trim();
    const existingForSub = snapshot.chapters.filter((c) => c.subjectId === subjectId);
    if (clean) {
      const match = existingForSub.find((c) => c.title.toLowerCase() === clean.toLowerCase());
      if (match) return match.id;
      const created = await createChapter(subjectId, clean);
      return created.id;
    }
    if (existingForSub[0]) return existingForSub[0].id;
    const created = await createChapter(subjectId, 'Shared');
    return created.id;
  };

  const handleImportLecture = async (item: SharedLibraryItem) => {
    const url = (item.url || '').trim();
    if (!url || !isSafeHttpUrl(url)) {
      toast('This shared lecture does not have a valid http(s) link.', 'error');
      return;
    }
    setBusyId(item.id);
    try {
      // Reuse existing lecture if user already has the exact same link/title
      const existingMatch = snapshot.lectures.find(
        (l) =>
          (l.youtubeUrl && l.youtubeUrl.trim() === url) ||
          (l.subjectId === item.subjectId &&
            l.title.trim().toLowerCase() === item.title.trim().toLowerCase())
      );
      if (existingMatch) {
        toast('Opening your saved copy of this lecture.', 'info');
        if (onWatchSharedLecture) onWatchSharedLecture(existingMatch.id);
        else openLecturePlayer(existingMatch.id);
        return;
      }

      const chapterId = await resolveChapterId(item.subjectId, item.chapterTitle);
      const res = await addSmartLecture(
        {
          subjectId: item.subjectId,
          chapterId,
          title: item.title,
          youtubeUrl: url,
          scheduledDate: getTodayStr(),
          durationMinutes: item.durationMinutes || 60,
          notes: item.content,
          videoSourceType: item.videoSourceType === 'DIRECT_URL' ? 'DIRECT_URL' : 'YOUTUBE',
          createLinkedPractice: false,
        },
        true
      );
      toast('Added to your queue — opening player!', 'success');
      if (onWatchSharedLecture) onWatchSharedLecture(res.lecture.id);
      else openLecturePlayer(res.lecture.id);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not add lecture.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleImportNote = async (item: SharedLibraryItem) => {
    setBusyId(item.id);
    try {
      const chapterId = item.chapterTitle
        ? await resolveChapterId(item.subjectId, item.chapterTitle)
        : undefined;
      await saveNote({
        title: item.title,
        subjectId: item.subjectId,
        chapterId,
        noteType: item.noteType || 'NORMAL',
        content: item.content || '',
        isPinned: false,
        markedForRevision: false,
      });
      toast('Saved to My Notes!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save note.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleImportPractice = async (item: SharedLibraryItem) => {
    setBusyId(item.id);
    try {
      const safeUrl = item.url && isSafeHttpUrl(item.url) ? item.url : '';
      const chapterId = await resolveChapterId(item.subjectId, item.chapterTitle);
      await addPracticeSet({
        subjectId: item.subjectId,
        chapterId,
        title: item.title,
        pdfUrl: safeUrl,
        totalQuestions: Math.max(1, item.totalQuestions || 25),
        completedQuestions: 0,
        lastOpenedPage: 1,
        status: 'PENDING',
      });
      toast('Saved to My Practice Sets!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save practice set.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleImportPdf = async (item: SharedLibraryItem) => {
    const safeUrl = (item.url || '').trim();
    if (!safeUrl || !isSafeHttpUrl(safeUrl)) {
      toast('This shared PDF does not have a valid http(s) link.', 'error');
      return;
    }
    setBusyId(item.id);
    try {
      const existing = snapshot.pdfs.find((p) => p.url && p.url.trim() === safeUrl);
      if (existing) {
        toast('Opening your saved copy of this PDF.', 'info');
        openPdfReader(existing.id, existing.lastReadPage || 1);
        return;
      }
      const created = await addExternalPdf({
        title: item.title,
        url: safeUrl,
        category: (item.pdfCategory || 'DPP') as PdfCategory,
        subjectId: item.subjectId,
      });
      toast('Saved to My PDFs — opening reader!', 'success');
      openPdfReader(created.id, 1);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save PDF.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const typeMeta = {
    LECTURE: { label: 'Lectures', icon: Video, accent: '#2563EB', gradient: 'from-[#2563EB] via-[#7C3AED] to-[#0D9488]' },
    NOTE: { label: 'Notes', icon: BookOpen, accent: '#0D9488', gradient: 'from-[#10B981] via-[#0D9488] to-[#2563EB]' },
    PRACTICE: { label: 'Practice Sets', icon: ClipboardList, accent: '#7C3AED', gradient: 'from-[#7C3AED] via-[#C026D3] to-[#2563EB]' },
    PDF: { label: 'PDFs', icon: FileText, accent: '#D97706', gradient: 'from-[#D97706] via-[#E11D48] to-[#7C3AED]' },
  }[itemType];

  if (!user) {
    return (
      <div className="ss-card relative overflow-hidden p-8 text-center space-y-3">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${typeMeta.gradient}`}
        />
        <div
          className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center text-white shadow-md"
          style={{ backgroundColor: typeMeta.accent }}
        >
          <Users size={22} />
        </div>
        <h3 className="font-display text-base font-bold">Sign in to browse Shared {typeMeta.label}</h3>
        <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto leading-relaxed">
          Shared {typeMeta.label.toLowerCase()} are stored in Firebase so every student can study together while keeping personal progress private.
        </p>
        <button
          type="button"
          onClick={openAuthModal}
          className="ss-btn-primary px-5 h-9 text-xs inline-flex items-center justify-center gap-1.5"
        >
          <Globe size={14} /> Sign In Now
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="ss-card relative overflow-hidden p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r ${typeMeta.gradient}`}
        />
        <div className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search shared ${typeMeta.label.toLowerCase()}...`}
            className="ss-input pl-9 pr-3.5 h-9 text-xs w-full"
          />
        </div>
        <button
          type="button"
          disabled={loading}
          onClick={() => void loadItems()}
          className="ss-btn-secondary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 shrink-0"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Subject filter pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        <button
          type="button"
          onClick={() => setSubjectFilter('ALL')}
          className={`px-3 h-8 rounded-full text-xs font-semibold shrink-0 border transition ${
            subjectFilter === 'ALL'
              ? 'ss-active-pill border-transparent'
              : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
          }`}
        >
          All · {items.length}
        </button>
        {snapshot.subjects.map((sub) => {
          const count = items.filter((i) => i.subjectId === sub.id).length;
          const active = subjectFilter === sub.id;
          return (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSubjectFilter(sub.id)}
              className={`px-3 h-8 rounded-full text-xs font-semibold shrink-0 border inline-flex items-center gap-1.5 transition ${
                active
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--text-secondary)]'
              }`}
              style={active ? { backgroundColor: sub.color } : undefined}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: active ? 'white' : sub.color }}
              />
              {sub.name} · {count}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="ss-group relative overflow-hidden">
        <div
          data-ss-ribbon="true"
          aria-hidden="true"
          className={`pointer-events-none h-[2.5px] w-full bg-gradient-to-r ${typeMeta.gradient} opacity-80`}
        />
        {loading && items.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Loader2 size={24} className="animate-spin mx-auto text-[var(--accent-text)]" />
            <p className="text-xs text-[var(--text-muted)]">Loading shared {typeMeta.label.toLowerCase()}...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2.5">
            <svg viewBox="0 0 120 76" className="mx-auto w-24 h-16 opacity-90" aria-hidden="true">
              <circle cx="60" cy="38" r="28" fill="var(--hue-blue-bg)" className="ss-pulse-soft" />
              <circle cx="48" cy="38" r="10" fill={typeMeta.accent} opacity="0.9" />
              <circle cx="72" cy="38" r="10" fill="#0D9488" opacity="0.85" />
              <circle cx="60" cy="24" r="7" fill="#7C3AED" opacity="0.9" />
              <path fill="#F59E0B" className="ss-twinkle" d="M96 16l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" />
            </svg>
            <p className="font-display text-sm font-bold">No shared {typeMeta.label.toLowerCase()} yet</p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              Tap the Share icon on any item in your list (or keep auto-share enabled when adding) so every user can access it.
            </p>
          </div>
        ) : (
          filtered.map((item) => {
            const sub = snapshot.subjects.find((s) => s.id === item.subjectId);
            const subColor = sub?.color || typeMeta.accent;
            const isOwner = user.uid === item.ownerId;
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/55 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span
                    className="w-8.5 h-8.5 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 shadow-sm"
                    style={{ backgroundColor: subColor }}
                  >
                    {(sub?.shortName || typeMeta.label)[0]}
                  </span>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                      {item.title}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--text-secondary)]">
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: subColor }} />
                        {sub?.name || 'Subject'}
                      </span>
                      {item.chapterTitle && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.chapterTitle}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>by {item.authorName || 'Student'}</span>
                      {item.itemType === 'LECTURE' && item.durationMinutes ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.durationMinutes} min</span>
                        </>
                      ) : null}
                      {item.itemType === 'NOTE' && item.noteType ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{item.noteType.charAt(0) + item.noteType.slice(1).toLowerCase()}</span>
                        </>
                      ) : null}
                      {item.itemType === 'PRACTICE' && item.totalQuestions ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{item.totalQuestions} Qs</span>
                        </>
                      ) : null}
                      {item.itemType === 'PDF' && item.pdfCategory ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{PDF_CATEGORY_LABELS[item.pdfCategory]}</span>
                        </>
                      ) : null}
                    </div>
                    {item.itemType === 'NOTE' && item.content && (
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-2 whitespace-pre-wrap leading-relaxed pt-0.5">
                        {item.content}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 pt-1 sm:pt-0">
                  {item.itemType === 'LECTURE' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleImportLecture(item)}
                      className="ss-btn-primary flex-1 sm:flex-none px-3.5 h-9 text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />}
                      Add &amp; Play
                    </button>
                  )}
                  {item.itemType === 'NOTE' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleImportNote(item)}
                      className="ss-btn-primary flex-1 sm:flex-none px-3.5 h-9 text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                      Save to My Notes
                    </button>
                  )}
                  {item.itemType === 'PRACTICE' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleImportPractice(item)}
                      className="ss-btn-primary flex-1 sm:flex-none px-3.5 h-9 text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      {isBusy ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                      Save to My Sets
                    </button>
                  )}
                  {item.itemType === 'PDF' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleImportPdf(item)}
                      className="ss-btn-primary flex-1 sm:flex-none px-3.5 h-9 text-xs inline-flex items-center justify-center gap-1.5"
                    >
                      {isBusy ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
                      Save &amp; Open
                    </button>
                  )}
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() =>
                        requestConfirm({
                          title: 'Remove from Shared Library?',
                          message: `This will remove "${item.title}" from the shared library for all users. Your personal copy stays safe.`,
                          confirmLabel: 'Remove',
                          danger: true,
                          onConfirm: async () => {
                            await deleteSharedItem(item.id);
                            setItems((prev) => prev.filter((x) => x.id !== item.id));
                            toast('Removed from Shared Library.', 'info');
                          },
                        })
                      }
                      className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--tone-danger)]"
                      aria-label="Remove from shared library"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
