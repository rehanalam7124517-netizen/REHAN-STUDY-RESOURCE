import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  FileText,
  Link2,
  Pencil,
  Search,
  Share2,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import { ProSelect } from '../../components/jee/ProSelect';
import { SharedLibraryPanel } from '../../components/jee/SharedLibraryPanel';
import {
  addExternalPdf,
  deletePdf,
  updatePdf,
  uploadPdfFile,
} from '../../services/jeeStore';
import { isSafeHttpUrl, publishPdfToShared } from '../../services/sharedLibraryService';
import {
  PDF_CATEGORY_LABELS,
  VISIBLE_PDF_CATEGORIES,
  type PdfCategory,
  type PdfDocument,
} from '../../types/jee';

const CATEGORIES = VISIBLE_PDF_CATEGORIES;

export const PdfLibraryView: React.FC = () => {
  const { user, snapshot, openPdfReader, requestConfirm, toast } = useApp();
  const [viewMode, setViewMode] = useState<'MINE' | 'SHARED'>('MINE');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | PdfCategory>('ALL');
  const [search, setSearch] = useState('');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [editingPdf, setEditingPdf] = useState<PdfDocument | null>(null);

  const handleSharePdf = async (pdf: PdfDocument) => {
    if (!pdf.url || !isSafeHttpUrl(pdf.url)) {
      toast('Only cloud-uploaded or http(s) link PDFs can be shared with all users.', 'info');
      return;
    }
    try {
      await publishPdfToShared(pdf, snapshot.subjects[0]?.id || 'sub_physics');
      toast('PDF shared with all users!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not share PDF.', 'error');
    }
  };

  const [uploadCategory, setUploadCategory] = useState<PdfCategory>('DPP');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [urlTitle, setUrlTitle] = useState('');
  const [urlLink, setUrlLink] = useState('');
  const [urlCategory, setUrlCategory] = useState<PdfCategory>('DPP');
  const [urlSubject, setUrlSubject] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return snapshot.pdfs
      .filter((p) => {
        if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
        if (q && !`${p.title} ${PDF_CATEGORY_LABELS[p.category]}`.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (b.isBookmarked ? 1 : 0) - (a.isBookmarked ? 1 : 0) || b.updatedAt.localeCompare(a.updatedAt));
  }, [snapshot.pdfs, categoryFilter, search]);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const res = await uploadPdfFile(file, {
        title: file.name.replace(/\.pdf$/i, ''),
        category: uploadCategory,
      });
      toast(res.warning || 'PDF uploaded to library.', res.warning ? 'info' : 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'PDF upload failed.', 'error');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleAddExternal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addExternalPdf({
        title: urlTitle,
        url: urlLink,
        category: urlCategory,
        subjectId: urlSubject || undefined,
      });
      setUrlTitle('');
      setUrlLink('');
      setShowUrlModal(false);
      toast('External PDF link saved.', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Invalid URL.', 'error');
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const bookmarkedCount = snapshot.pdfs.filter((p) => p.isBookmarked).length;
  const pdfColors = ['#D97706', '#2563EB', '#7C3AED', '#0D9488', '#E11D48', '#0284C7'];

  return (
    <div className="space-y-5">
      <PageBanner
        tone="amber"
        icon={FileText}
        title="PDF Library"
        subtitle="Keep DPPs, notes, PYQs, and formula sheets organized in one crisp reader."
        statValue={String(snapshot.pdfs.length)}
        statLabel="Documents"
        secondaryStatValue={String(bookmarkedCount)}
        secondaryStatLabel="Pinned"
      />
      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFileUpload(f);
        }}
      />

      <div className="ss-segment grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => setViewMode('MINE')}
          className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'MINE' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <FileText size={14} /> My PDFs ({snapshot.pdfs.length})
        </button>
        <button
          type="button"
          onClick={() => setViewMode('SHARED')}
          className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
            viewMode === 'SHARED' ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
          }`}
        >
          <Users size={14} /> Shared Library
        </button>
      </div>

      {viewMode === 'SHARED' ? (
        <SharedLibraryPanel itemType="PDF" />
      ) : (
        <>
      {/* Toolbar */}
      <div className="ss-card relative overflow-visible p-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#D97706] via-[#E11D48] to-[#7C3AED]"
        />
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search DPPs, notes, PYQs..."
            className="ss-input pl-9 pr-3.5 h-10 text-[13px] w-full"
          />
        </div>

        <div className="grid grid-cols-[1.2fr_0.9fr_1fr] gap-2 w-full lg:w-auto lg:flex-1 lg:max-w-xl">
          <ProSelect
            value={uploadCategory}
            onChange={(v) => setUploadCategory(v as PdfCategory)}
            ariaLabel="Category for new upload"
            options={CATEGORIES.map((c, idx) => ({
              value: c,
              label: PDF_CATEGORY_LABELS[c],
              color: pdfColors[idx % pdfColors.length],
            }))}
          />

          <button
            type="button"
            onClick={() => setShowUrlModal(true)}
            className="ss-btn-secondary px-2.5 h-9 text-[12px] w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Link2 size={13} className="shrink-0" /> <span className="truncate">Link</span>
          </button>
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="ss-btn-primary px-2.5 h-9 text-[12px] w-full min-w-0 inline-flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Upload size={13} className="shrink-0" /> <span className="truncate">{uploading ? 'Saving...' : 'Upload'}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Strip (Full-Width Single Line) */}
      <div className="grid grid-cols-5 gap-1.5 w-full">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          className={`w-full px-1.5 h-8 rounded-full text-[11px] sm:text-xs font-semibold transition-all border whitespace-nowrap truncate ${
            categoryFilter === 'ALL'
              ? 'ss-active-pill border-transparent'
              : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
          }`}
        >
          All · {snapshot.pdfs.length}
        </button>
        {CATEGORIES.map((cat, idx) => {
          const count = snapshot.pdfs.filter((p) => p.category === cat).length;
          const active = categoryFilter === cat;
          const chipColor = pdfColors[idx % pdfColors.length];
          const shortLabel = cat === 'OTHER' ? 'Other' : PDF_CATEGORY_LABELS[cat];
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`w-full px-1.5 h-8 rounded-full text-[11px] sm:text-xs font-semibold transition-all border whitespace-nowrap truncate ${
                active
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
              style={active ? { backgroundColor: chipColor } : undefined}
            >
              {shortLabel} · {count}
            </button>
          );
        })}
      </div>

      {/* PDF Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-3 ss-card relative overflow-hidden p-10 sm:p-12 text-center space-y-2.5">
            <svg viewBox="0 0 120 80" className="mx-auto w-28 h-20 opacity-90" aria-hidden="true">
              <circle cx="60" cy="40" r="30" fill="var(--hue-amber-bg)" />
              <rect x="40" y="18" width="38" height="46" rx="6" fill="#D97706" />
              <polygon points="66,18 78,30 66,30" fill="#FDE68A" />
              <line x1="48" y1="38" x2="70" y2="38" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="48" y1="47" x2="64" y2="47" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" />
              <path fill="#2563EB" d="M22 20l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" />
              <circle cx="98" cy="56" r="4" fill="#E11D48" />
              <circle cx="96" cy="24" r="3" fill="#0D9488" />
            </svg>
            <p className="font-display text-[15px] font-bold">No PDFs in this category</p>
            <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
              Upload DPPs, notes, or PYQs (max 25 MB), or attach an external PDF link.
            </p>
          </div>
        ) : (
          filtered.map((pdf) => {
            const catIdx = Math.max(0, CATEGORIES.indexOf(pdf.category));
            const pdfColor = pdfColors[catIdx % pdfColors.length];
            return (
            <div
              key={pdf.id}
              className="ss-card ss-card-interactive relative overflow-hidden p-5 flex flex-col gap-4"
              style={{
                background: `linear-gradient(155deg, color-mix(in srgb, ${pdfColor} 10%, var(--surface-card)) 0%, var(--surface-card) 68%)`,
                borderColor: `color-mix(in srgb, ${pdfColor} 22%, transparent)`,
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px]"
                style={{
                  background: `linear-gradient(90deg, ${pdfColor}, color-mix(in srgb, ${pdfColor} 45%, #F59E0B), transparent)`,
                }}
              />
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-2xl text-white flex items-center justify-center shrink-0 shadow-md"
                  style={{
                    background: `linear-gradient(135deg, ${pdfColor} 0%, color-mix(in srgb, ${pdfColor} 72%, #0F172A) 100%)`,
                    boxShadow: `0 5px 14px color-mix(in srgb, ${pdfColor} 30%, transparent)`,
                  }}
                >
                  <FileText size={18} />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h4 className="text-[14.5px] font-semibold truncate">{pdf.title}</h4>
                  <div className="text-xs text-[var(--text-muted)]">
                    {PDF_CATEGORY_LABELS[pdf.category]} · {pdf.sourceType}
                    {pdf.fileSizeBytes ? ` · ${formatSize(pdf.fileSizeBytes)}` : ''}
                  </div>
                  <div className="text-xs text-[var(--text-muted)] tabular-nums">
                    Page {pdf.lastReadPage}
                    {pdf.totalPages ? ` / ${pdf.totalPages}` : ''}
                    {pdf.totalPages > 0 && (
                      <span className="ml-1.5 font-semibold" style={{ color: pdfColor }}>
                        · {Math.min(100, Math.round((pdf.lastReadPage / pdf.totalPages) * 100))}%
                      </span>
                    )}
                  </div>
                  {pdf.totalPages > 0 && (
                    <div className="h-1.5 rounded-full bg-[var(--surface-subtle)] overflow-hidden mt-1.5">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.max(3, Math.round((pdf.lastReadPage / pdf.totalPages) * 100)))}%`,
                          backgroundColor: pdfColor,
                        }}
                      />
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void updatePdf({ ...pdf, isBookmarked: !pdf.isBookmarked })}
                  className={`ss-icon-btn w-8 h-8 flex items-center justify-center shrink-0 ${
                    pdf.isBookmarked ? 'text-[var(--tone-warning)]' : 'text-[var(--text-muted)]'
                  }`}
                  aria-label="Toggle bookmark"
                >
                  <Bookmark size={16} fill={pdf.isBookmarked ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="flex items-center gap-2 mt-auto pt-3 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={() => openPdfReader(pdf.id, pdf.lastReadPage)}
                  className="ss-btn-primary px-4 h-9 text-xs flex-1"
                >
                  {pdf.lastReadPage > 1 ? `Resume p.${pdf.lastReadPage}` : 'Open Reader'}
                </button>
                {pdf.url && isSafeHttpUrl(pdf.url) && (
                  <button
                    type="button"
                    disabled={!user}
                    onClick={() => void handleSharePdf(pdf)}
                    className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--accent-text)] disabled:opacity-40"
                    aria-label="Share PDF with all users"
                    title={user ? 'Share with all users' : 'Sign in to share'}
                  >
                    <Share2 size={15} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingPdf(pdf)}
                  className="ss-icon-btn w-9 h-9 flex items-center justify-center"
                  aria-label="Edit PDF details"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    requestConfirm({
                      title: 'Delete PDF?',
                      message: `Remove "${pdf.title}" from your library?`,
                      confirmLabel: 'Delete',
                      danger: true,
                      onConfirm: async () => {
                        await deletePdf(pdf.id);
                        toast('PDF removed.', 'info');
                      },
                    })
                  }
                  className="ss-icon-btn w-9 h-9 flex items-center justify-center hover:text-[var(--tone-danger)]"
                  aria-label="Delete PDF"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            );
          })
        )}
      </div>

      {/* Add External Link Modal */}
      {showUrlModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowUrlModal(false)}
        >
          <form
            onSubmit={(e) => void handleAddExternal(e)}
            onClick={(e) => e.stopPropagation()}
            className="ss-card ss-modal-enter relative overflow-visible max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#D97706] via-[#E11D48] to-[#7C3AED]"
            />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Add External PDF Link</h3>
              <button
                type="button"
                onClick={() => setShowUrlModal(false)}
                className="ss-icon-btn w-8 h-8 flex items-center justify-center"
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Document title"
              value={urlTitle}
              onChange={(e) => setUrlTitle(e.target.value)}
              className="ss-input px-3.5 h-10 text-sm w-full"
            />
            <input
              type="url"
              required
              placeholder="https://example.com/dpp.pdf"
              value={urlLink}
              onChange={(e) => setUrlLink(e.target.value)}
              className="ss-input px-3.5 h-10 text-xs w-full"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <ProSelect
                value={urlCategory}
                onChange={(v) => setUrlCategory(v as PdfCategory)}
                ariaLabel="PDF category"
                size="md"
                options={CATEGORIES.map((c, idx) => ({
                  value: c,
                  label: PDF_CATEGORY_LABELS[c],
                  color: pdfColors[idx % pdfColors.length],
                }))}
              />
              <ProSelect
                value={urlSubject}
                onChange={setUrlSubject}
                ariaLabel="PDF subject"
                size="md"
                options={[
                  { value: '', label: 'Subject (optional)' },
                  ...snapshot.subjects.map((s) => ({
                    value: s.id,
                    label: s.name,
                    color: s.color,
                  })),
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button type="button" onClick={() => setShowUrlModal(false)} className="ss-btn-secondary h-10 text-xs">
                Cancel
              </button>
              <button type="submit" className="ss-btn-primary h-10 text-xs">
                Save PDF
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Rename / Re-categorize / Link Modal */}
      {editingPdf && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setEditingPdf(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ss-card ss-modal-enter relative overflow-visible max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] rounded-t-[inherit] bg-gradient-to-r from-[#D97706] via-[#2563EB] to-[#0D9488]"
            />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold">Edit PDF Details</h3>
              <button
                type="button"
                onClick={() => setEditingPdf(null)}
                className="ss-icon-btn w-8 h-8 flex items-center justify-center"
                aria-label="Close"
              >
                <X size={17} />
              </button>
            </div>
            <input
              type="text"
              value={editingPdf.title}
              onChange={(e) => setEditingPdf({ ...editingPdf, title: e.target.value })}
              className="ss-input px-3.5 h-10 text-sm w-full"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <ProSelect
                value={editingPdf.category}
                onChange={(v) => setEditingPdf({ ...editingPdf, category: v as PdfCategory })}
                ariaLabel="PDF category"
                size="md"
                options={CATEGORIES.map((c, idx) => ({
                  value: c,
                  label: PDF_CATEGORY_LABELS[c],
                  color: pdfColors[idx % pdfColors.length],
                }))}
              />
              <ProSelect
                value={editingPdf.subjectId || ''}
                onChange={(v) => setEditingPdf({ ...editingPdf, subjectId: v || undefined })}
                ariaLabel="PDF subject"
                size="md"
                options={[
                  { value: '', label: 'No subject' },
                  ...snapshot.subjects.map((s) => ({
                    value: s.id,
                    label: s.name,
                    color: s.color,
                  })),
                ]}
              />
            </div>
            <ProSelect
              value={editingPdf.lectureId || ''}
              onChange={(v) => setEditingPdf({ ...editingPdf, lectureId: v || undefined })}
              ariaLabel="Linked lecture"
              size="md"
              options={[
                { value: '', label: 'No linked lecture' },
                ...snapshot.lectures.map((l) => ({
                  value: l.id,
                  label: l.title,
                })),
              ]}
            />
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button type="button" onClick={() => setEditingPdf(null)} className="ss-btn-secondary h-10 text-xs">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void updatePdf(editingPdf);
                  setEditingPdf(null);
                  toast('PDF details updated.', 'success');
                }}
                className="ss-btn-primary h-10 text-xs"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
};
