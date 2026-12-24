import React, { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  FileText,
  Link2,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PageBanner } from '../../components/jee/PageBanner';
import {
  addExternalPdf,
  deletePdf,
  updatePdf,
  uploadPdfFile,
} from '../../services/jeeStore';
import { PDF_CATEGORY_LABELS, type PdfCategory, type PdfDocument } from '../../types/jee';

const CATEGORIES = Object.keys(PDF_CATEGORY_LABELS) as PdfCategory[];

export const PdfLibraryView: React.FC = () => {
  const { snapshot, openPdfReader, requestConfirm, toast } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | PdfCategory>('ALL');
  const [search, setSearch] = useState('');
  const [showUrlModal, setShowUrlModal] = useState(false);
  const [editingPdf, setEditingPdf] = useState<PdfDocument | null>(null);

  const [uploadCategory, setUploadCategory] = useState<PdfCategory>('PHYSICS_MODULES');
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
        subtitle="Keep modules, DPPs, PYQs, and formula sheets organized in one crisp reader."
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

      {/* Toolbar */}
      <div className="ss-card p-4 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-0">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search modules, DPPs, PYQs..."
            className="ss-input pl-9 pr-3.5 h-10 text-[13px] w-full"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as PdfCategory)}
            className="ss-input px-3 h-10 text-[13px] w-full sm:w-52"
            aria-label="Category for new upload"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                Upload as: {PDF_CATEGORY_LABELS[c]}
              </option>
            ))}
          </select>

          <div className="grid grid-cols-2 gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowUrlModal(true)}
              className="ss-btn-secondary px-4 h-10 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Link2 size={14} /> Add Link
            </button>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="ss-btn-primary px-4 h-10 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Upload size={14} /> {uploading ? 'Uploading...' : 'Upload PDF'}
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setCategoryFilter('ALL')}
          className={`px-4 h-8 rounded-full text-xs font-semibold shrink-0 transition-all border whitespace-nowrap ${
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
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-4 h-8 rounded-full text-xs font-semibold shrink-0 transition-all border whitespace-nowrap ${
                active
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
              style={active ? { backgroundColor: chipColor } : undefined}
            >
              {PDF_CATEGORY_LABELS[cat]} · {count}
            </button>
          );
        })}
      </div>

      {/* PDF Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="sm:col-span-2 lg:col-span-3 ss-card p-12 text-center space-y-1.5">
            <p className="font-display text-sm font-semibold">No PDFs in this category</p>
            <p className="text-xs text-[var(--text-muted)]">
              Upload PDFs (max 25 MB) or attach external module links.
            </p>
          </div>
        ) : (
          filtered.map((pdf) => {
            const catIdx = Math.max(0, CATEGORIES.indexOf(pdf.category));
            const pdfColor = pdfColors[catIdx % pdfColors.length];
            return (
            <div
              key={pdf.id}
              className="ss-card ss-card-interactive p-5 flex flex-col gap-4"
              style={{
                background: `linear-gradient(155deg, color-mix(in srgb, ${pdfColor} 9%, var(--surface-card)) 0%, var(--surface-card) 68%)`,
                borderColor: `color-mix(in srgb, ${pdfColor} 20%, transparent)`,
              }}
            >
              <div className="flex items-start gap-3">
                <div
                  className="w-10 h-10 rounded-full text-white flex items-center justify-center shrink-0 shadow-sm"
                  style={{ backgroundColor: pdfColor }}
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
                  </div>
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
                  Open Reader
                </button>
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
            className="ss-card max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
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
              placeholder="https://example.com/module.pdf"
              value={urlLink}
              onChange={(e) => setUrlLink(e.target.value)}
              className="ss-input px-3.5 h-10 text-xs w-full"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={urlCategory}
                onChange={(e) => setUrlCategory(e.target.value as PdfCategory)}
                className="ss-input px-3 h-10 text-xs w-full"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {PDF_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
              <select
                value={urlSubject}
                onChange={(e) => setUrlSubject(e.target.value)}
                className="ss-input px-3 h-10 text-xs w-full"
              >
                <option value="">Subject (optional)</option>
                {snapshot.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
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
            className="ss-card max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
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
              <select
                value={editingPdf.category}
                onChange={(e) => setEditingPdf({ ...editingPdf, category: e.target.value as PdfCategory })}
                className="ss-input px-3 h-10 text-xs w-full"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {PDF_CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
              <select
                value={editingPdf.subjectId || ''}
                onChange={(e) => setEditingPdf({ ...editingPdf, subjectId: e.target.value || undefined })}
                className="ss-input px-3 h-10 text-xs w-full"
              >
                <option value="">No subject</option>
                {snapshot.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <select
              value={editingPdf.lectureId || ''}
              onChange={(e) => setEditingPdf({ ...editingPdf, lectureId: e.target.value || undefined })}
              className="ss-input px-3 h-10 text-xs w-full"
            >
              <option value="">No linked lecture</option>
              {snapshot.lectures.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title}
                </option>
              ))}
            </select>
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
    </div>
  );
};
