import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  HardDrive,
  Link2,
  Loader2,
  Play,
  RefreshCw,
  Save,
  Sparkles,
  Users,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { extractYouTubeVideoId, getTodayStr } from '../../data/jeeDefaults';
import { idbSaveVideoBlob } from '../../db/indexedDb';
import { addSmartLecture, createChapter } from '../../services/jeeStore';
import { isSafeHttpUrl, publishLectureToShared } from '../../services/sharedLibraryService';
import {
  fetchDirectUrlMetadata,
  fetchYouTubeMetadata,
  formatExactSecondsLabel,
  formatMinutesLabel,
  readLocalVideoMetadata,
  type AutoFilledLectureMeta,
} from '../../services/videoMetadata';

interface AddLectureWizardProps {
  onClose: () => void;
  defaultSubjectId?: string;
}

const MAX_OFFLINE_VIDEO_BYTES = 250 * 1024 * 1024; // 250 MB safety limit for IndexedDB
const DIRECT_VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i;

export const AddLectureWizard: React.FC<AddLectureWizardProps> = ({
  onClose,
  defaultSubjectId,
}) => {
  const { user, snapshot, subjectMetrics, openLecturePlayer, toast } = useApp();

  // Source & Link
  const [videoMode, setVideoMode] = useState<'YOUTUBE' | 'DIRECT_URL' | 'LOCAL_VIDEO'>('YOUTUBE');
  const [videoUrl, setVideoUrl] = useState('');
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [downloadedBlob, setDownloadedBlob] = useState<{ blob: Blob; name: string; size: number } | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Auto-fill state
  const [fetchingMeta, setFetchingMeta] = useState(false);
  const [autoMeta, setAutoMeta] = useState<AutoFilledLectureMeta | null>(null);
  const [metaNotice, setMetaNotice] = useState<string | null>(null);
  const [showEditDetails, setShowEditDetails] = useState(false);
  const lastFetchedKeyRef = useRef<string>('');
  const fetchSeqRef = useRef<number>(0);

  // Auto-filled / editable fields
  const [title, setTitle] = useState('');
  const [chapterInput, setChapterInput] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [scheduledDate, setScheduledDate] = useState(getTodayStr());
  const [notes, setNotes] = useState('');
  const [subjectId, setSubjectId] = useState(
    defaultSubjectId || snapshot.subjects[0]?.id || 'sub_physics'
  );
  const [createPractice, setCreatePractice] = useState(true);
  const [practicePdfUrl, setPracticePdfUrl] = useState('');
  const [sharePublicly, setSharePublicly] = useState(Boolean(user?.emailVerified));
  const [saving, setSaving] = useState(false);

  const ytId = useMemo(() => extractYouTubeVideoId(videoUrl), [videoUrl]);

  const allExistingChapterTitles = useMemo(
    () => snapshot.chapters.map((c) => c.title),
    [snapshot.chapters]
  );

  const existingChaptersForSubject = useMemo(
    () => snapshot.chapters.filter((c) => c.subjectId === subjectId),
    [snapshot.chapters, subjectId]
  );

  const applyAutoMeta = useCallback(
    (meta: AutoFilledLectureMeta) => {
      setAutoMeta(meta);
      const filled: string[] = [];

      if (meta.title) {
        setTitle(meta.title);
        filled.push('Title');
      }
      if (meta.chapterName) {
        setChapterInput(meta.chapterName);
        filled.push('Chapter');
      }
      if (meta.durationMinutes && meta.durationMinutes > 0) {
        setDurationMinutes(meta.durationMinutes);
        const label = meta.durationSeconds
          ? formatExactSecondsLabel(meta.durationSeconds)
          : formatMinutesLabel(meta.durationMinutes);
        filled.push(`Timing (${label})`);
      } else {
        setDurationMinutes(60);
      }
      if (meta.subjectId && snapshot.subjects.some((s) => s.id === meta.subjectId)) {
        setSubjectId(meta.subjectId);
        const subName = snapshot.subjects.find((s) => s.id === meta.subjectId)?.name;
        if (subName) filled.push(subName);
      }

      if (filled.length > 0 && meta.title) {
        setMetaNotice(`Auto-filled: ${filled.join(' · ')}`);
        setShowEditDetails(false);
      } else {
        setMetaNotice('Could not read title automatically — enter it below.');
        setShowEditDetails(true);
      }
    },
    [snapshot.subjects]
  );

  const runFetchFromUrl = useCallback(
    async (raw: string, forceMode?: 'YOUTUBE' | 'DIRECT_URL') => {
      const trimmed = raw.trim();
      if (!trimmed || !isSafeHttpUrl(trimmed)) return;

      const detectedYt = extractYouTubeVideoId(trimmed);
      const mode: 'YOUTUBE' | 'DIRECT_URL' = detectedYt
        ? 'YOUTUBE'
        : forceMode || 'DIRECT_URL';

      if (detectedYt && videoMode !== 'YOUTUBE') {
        setVideoMode('YOUTUBE');
      } else if (!detectedYt && videoMode === 'YOUTUBE' && DIRECT_VIDEO_EXT_RE.test(trimmed)) {
        setVideoMode('DIRECT_URL');
      }

      const key = `${mode}:${detectedYt || trimmed}`;
      const seq = ++fetchSeqRef.current;
      lastFetchedKeyRef.current = key;
      setFetchingMeta(true);
      setMetaNotice(null);

      try {
        const meta =
          mode === 'YOUTUBE'
            ? await fetchYouTubeMetadata(trimmed, allExistingChapterTitles)
            : await fetchDirectUrlMetadata(trimmed, allExistingChapterTitles);

        if (seq !== fetchSeqRef.current) return;
        if (meta) {
          applyAutoMeta(meta);
        } else {
          setMetaNotice('Could not read details from this link — fill them below.');
          setShowEditDetails(true);
        }
      } catch {
        if (seq === fetchSeqRef.current) {
          setMetaNotice('Could not read details from this link — fill them below.');
          setShowEditDetails(true);
        }
      } finally {
        if (seq === fetchSeqRef.current) {
          setFetchingMeta(false);
        }
      }
    },
    [allExistingChapterTitles, applyAutoMeta, videoMode]
  );

  // Auto-fetch immediately whenever user pastes a valid YouTube or direct video link
  useEffect(() => {
    if (videoMode === 'LOCAL_VIDEO') return;
    const trimmed = videoUrl.trim();
    if (!trimmed) {
      setAutoMeta(null);
      setMetaNotice(null);
      setDurationMinutes(60);
      lastFetchedKeyRef.current = '';
      return;
    }

    const detectedYt = extractYouTubeVideoId(trimmed);
    const shouldAutoFetch =
      Boolean(detectedYt) || (isSafeHttpUrl(trimmed) && DIRECT_VIDEO_EXT_RE.test(trimmed));
    if (!shouldAutoFetch) return;

    const key = `${detectedYt ? 'YOUTUBE' : 'DIRECT_URL'}:${detectedYt || trimmed}`;
    if (key === lastFetchedKeyRef.current) return;

    const timer = window.setTimeout(() => {
      void runFetchFromUrl(trimmed, detectedYt ? 'YOUTUBE' : 'DIRECT_URL');
    }, 280);

    return () => window.clearTimeout(timer);
  }, [videoUrl, videoMode, runFetchFromUrl]);

  const handlePickLocalVideo = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      toast('Please select a valid video file (.mp4, .webm, .mov).', 'error');
      return;
    }
    if (file.size > MAX_OFFLINE_VIDEO_BYTES) {
      toast('Video exceeds 250 MB offline cache limit.', 'error');
      return;
    }
    setLocalFile(file);
    setVideoMode('LOCAL_VIDEO');
    setDownloadedBlob(null);
    setDownloadNote(
      `Ready to save "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) offline.`
    );

    const seq = ++fetchSeqRef.current;
    setFetchingMeta(true);
    try {
      const meta = await readLocalVideoMetadata(file, allExistingChapterTitles);
      if (seq === fetchSeqRef.current) {
        applyAutoMeta(meta);
      }
    } finally {
      if (seq === fetchSeqRef.current) setFetchingMeta(false);
    }
  };

  const handleDownloadDirectUrl = async () => {
    const trimmed = videoUrl.trim();
    if (!isSafeHttpUrl(trimmed) || !trimmed) {
      toast('Enter a valid direct http(s) video URL first.', 'error');
      return;
    }
    if (extractYouTubeVideoId(trimmed)) {
      setDownloadNote(
        'YouTube videos cannot be auto-downloaded. They stream smoothly in the embedded player.'
      );
      return;
    }

    setDownloading(true);
    setDownloadNote(null);
    try {
      const resp = await fetch(trimmed);
      if (!resp.ok) throw new Error(`Server returned ${resp.status}`);
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('video') && !DIRECT_VIDEO_EXT_RE.test(trimmed)) {
        throw new Error('Link does not point to a downloadable video file.');
      }
      const blob = await resp.blob();
      if (blob.size > MAX_OFFLINE_VIDEO_BYTES) {
        throw new Error('Video is larger than 250 MB offline storage limit.');
      }
      const fileName = trimmed.split('/').pop()?.split('?')[0] || 'lecture.mp4';
      setDownloadedBlob({ blob, name: fileName, size: blob.size });
      setDownloadNote(
        `Downloaded ${(blob.size / (1024 * 1024)).toFixed(1)} MB — will play 100% offline!`
      );
      toast('Video downloaded for offline playback!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Download blocked.';
      setDownloadNote(
        `Could not download automatically (${msg}). You can still save & stream the link.`
      );
      toast('Direct download unavailable; you can still save & stream.', 'info');
    } finally {
      setDownloading(false);
    }
  };

  const handleSave = async (openImmediately: boolean) => {
    const trimmedUrl = videoUrl.trim();
    if (videoMode === 'YOUTUBE' && trimmedUrl && !ytId) {
      toast('Enter a valid YouTube link or switch to Video URL / Offline File.', 'error');
      return;
    }
    if (videoMode === 'DIRECT_URL' && trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      toast('Video URL must start with http:// or https://.', 'error');
      return;
    }
    if (!title.trim()) {
      setShowEditDetails(true);
      toast('Paste a video link first or enter the lecture title.', 'error');
      return;
    }

    setSaving(true);
    try {
      const cleanChapter = chapterInput.trim();
      let chapterId = '';
      if (cleanChapter) {
        const match = existingChaptersForSubject.find(
          (c) => c.title.toLowerCase() === cleanChapter.toLowerCase()
        );
        if (match) {
          chapterId = match.id;
        } else {
          const created = await createChapter(subjectId, cleanChapter);
          chapterId = created.id;
        }
      } else if (existingChaptersForSubject[0]) {
        chapterId = existingChaptersForSubject[0].id;
      } else {
        const created = await createChapter(subjectId, 'General');
        chapterId = created.id;
      }

      const offlineSource = localFile
        ? { blob: localFile as Blob, name: localFile.name, size: localFile.size, type: localFile.type || 'video/mp4' }
        : downloadedBlob
          ? { blob: downloadedBlob.blob, name: downloadedBlob.name, size: downloadedBlob.size, type: downloadedBlob.blob.type || 'video/mp4' }
          : null;

      const sourceType: 'YOUTUBE' | 'DIRECT_URL' | 'LOCAL_VIDEO' = offlineSource
        ? 'LOCAL_VIDEO'
        : videoMode === 'DIRECT_URL' && !ytId
          ? 'DIRECT_URL'
          : 'YOUTUBE';

      const res = await addSmartLecture({
        subjectId,
        chapterId,
        title: title.trim(),
        youtubeUrl: trimmedUrl,
        scheduledDate,
        durationMinutes: Math.max(1, Math.min(1440, Number(durationMinutes) || 60)),
        notes: notes.trim() || undefined,
        createLinkedPractice: createPractice,
        practicePdfUrl: practicePdfUrl.trim() || undefined,
        videoSourceType: sourceType,
        videoFileName: offlineSource?.name,
        videoSizeBytes: offlineSource?.size,
      });

      if (offlineSource) {
        await idbSaveVideoBlob({
          id: res.lecture.id,
          blob: offlineSource.blob,
          fileName: offlineSource.name,
          mimeType: offlineSource.type,
          sizeBytes: offlineSource.size,
          storedAt: new Date().toISOString(),
        });
      }

      let sharedOk = false;
      if (
        sharePublicly &&
        sourceType !== 'LOCAL_VIDEO' &&
        trimmedUrl &&
        isSafeHttpUrl(trimmedUrl)
      ) {
        try {
          const chTitle =
            cleanChapter ||
            snapshot.chapters.find((c) => c.id === chapterId)?.title ||
            undefined;
          await publishLectureToShared(res.lecture, chTitle);
          sharedOk = true;
        } catch {
          // Non-blocking: private save always succeeds
        }
      }

      toast(
        res.branch === 'LIVE_PRIORITY'
          ? `Saved as LIVE PRIORITY${sharedOk ? ' · Shared with all users!' : ''}`
          : `Saved to queue #${res.lecture.queueOrder}${sharedOk ? ' · Shared with all users!' : ''}`,
        'success'
      );
      onClose();
      if (openImmediately) {
        openLecturePlayer(res.lecture.id);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not save lecture.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const selectedSubject = snapshot.subjects.find((s) => s.id === subjectId);

  return (
    <div className="fixed inset-0 z-[90] bg-[var(--surface-canvas)] flex flex-col w-full h-[100dvh]">
      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handlePickLocalVideo(f);
        }}
      />

      {/* Top Bar */}
      <header className="h-14 px-4 sm:px-6 border-b border-[var(--border-hairline)] ss-glass flex items-center justify-between shrink-0 safe-top">
        <div className="flex items-center gap-3 min-w-0 max-w-3xl mx-auto w-full">
          <button
            type="button"
            onClick={onClose}
            className="ss-icon-btn w-9 h-9 bg-[var(--surface-subtle)] flex items-center justify-center shrink-0"
            aria-label="Close"
          >
            <X size={17} />
          </button>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold truncate">Add New Lecture</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Link paste karo · Date choose karo · Save!
            </p>
          </div>
          <button
            type="button"
            disabled={saving || fetchingMeta}
            onClick={() => void handleSave(false)}
            className="ss-btn-primary text-xs font-semibold px-3.5 h-8 inline-flex items-center justify-center gap-1 shrink-0 disabled:opacity-60"
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            Save
          </button>
        </div>
      </header>

      {/* Luminous Top Accent Strip */}
      <div className="h-1 w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488] shrink-0" />

      {/* Single-Screen Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-5 pb-8 w-full max-w-3xl mx-auto space-y-4">
        {/* Source Selector */}
        <div className="ss-segment grid grid-cols-3 gap-1">
          {[
            { id: 'YOUTUBE', label: 'YouTube', icon: Youtube },
            { id: 'DIRECT_URL', label: 'Video URL', icon: Link2 },
            { id: 'LOCAL_VIDEO', label: 'Offline File', icon: HardDrive },
          ].map((item) => {
            const Icon = item.icon;
            const active = videoMode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setVideoMode(item.id as typeof videoMode);
                  setDownloadNote(null);
                  setMetaNotice(null);
                }}
                className={`ss-segment-btn w-full h-9 text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  active ? 'ss-segment-btn-active' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon size={15} /> {item.label}
              </button>
            );
          })}
        </div>

        {/* Link / Offline File Card */}
        {videoMode === 'YOUTUBE' && (
          <div className="ss-card relative overflow-hidden p-4 space-y-3.5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
            />
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                YouTube Lecture Link
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  autoFocus
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
                  className="ss-input flex-1 min-w-0 h-10 px-4 text-xs"
                />
                {ytId && (
                  <button
                    type="button"
                    disabled={fetchingMeta}
                    onClick={() => void runFetchFromUrl(videoUrl, 'YOUTUBE')}
                    className="ss-btn-secondary h-10 px-3 text-xs inline-flex items-center justify-center gap-1 shrink-0"
                    title="Re-fetch details from link"
                  >
                    <RefreshCw size={13} className={fetchingMeta ? 'animate-spin' : ''} />
                    <span className="hidden sm:inline">Fetch</span>
                  </button>
                )}
              </div>
            </div>

            {fetchingMeta && (
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent-text)] bg-[var(--accent-soft)] px-3.5 py-2.5 rounded-xl">
                <Loader2 size={14} className="animate-spin shrink-0" />
                <span>Reading title, chapter, subject &amp; timing from link...</span>
              </div>
            )}

            {ytId && (
              <div className="rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-[#090D16] aspect-video relative shadow-md">
                <img
                  src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                  alt="YouTube thumbnail"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-end justify-between gap-2">
                  <div className="min-w-0 text-white">
                    <div className="text-xs font-semibold line-clamp-1">
                      {title || `YouTube Lecture (${ytId})`}
                    </div>
                    <div className="text-[11px] text-white/75 truncate">
                      {autoMeta?.authorName || 'YouTube'}
                      {chapterInput ? ` · ${chapterInput}` : ''}
                    </div>
                  </div>
                  {durationMinutes > 0 && autoMeta?.durationMinutes && (
                    <span className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-full bg-black/70 text-white border border-white/20">
                      <Clock size={11} />{' '}
                      {autoMeta.durationSeconds
                        ? formatExactSecondsLabel(autoMeta.durationSeconds)
                        : formatMinutesLabel(durationMinutes)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {videoMode === 'DIRECT_URL' && (
          <div className="ss-card relative overflow-hidden p-4 space-y-3">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
            />
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                Direct Video URL (.mp4 / .webm)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="url"
                  autoFocus
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://example.com/kinematics-lecture-01.mp4"
                  className="ss-input flex-1 min-w-0 h-10 px-4 text-xs"
                />
                <button
                  type="button"
                  disabled={fetchingMeta || !videoUrl.trim()}
                  onClick={() => void runFetchFromUrl(videoUrl, 'DIRECT_URL')}
                  className="ss-btn-secondary h-10 px-3 text-xs inline-flex items-center justify-center gap-1 shrink-0"
                >
                  <RefreshCw size={13} className={fetchingMeta ? 'animate-spin' : ''} /> Fetch
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={downloading || !videoUrl.trim()}
              onClick={() => void handleDownloadDirectUrl()}
              className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
            >
              {downloading ? (
                <>
                  <Loader2 size={15} className="animate-spin" /> Downloading for Offline...
                </>
              ) : (
                <>
                  <Download size={15} /> Download &amp; Save Offline
                </>
              )}
            </button>

            {downloadNote && (
              <p className="text-xs text-[var(--text-secondary)] bg-[var(--surface-subtle)] p-3 rounded-xl leading-relaxed">
                {downloadNote}
              </p>
            )}
          </div>
        )}

        {videoMode === 'LOCAL_VIDEO' && (
          <div className="ss-card relative overflow-hidden p-5 space-y-3 text-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
            />
            <div className="w-11 h-11 rounded-xl bg-[var(--accent-soft)] text-[var(--accent-text)] flex items-center justify-center mx-auto">
              <Video size={22} />
            </div>
            <div>
              <h3 className="text-sm font-bold">Select Offline Video from Device</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Stored privately in IndexedDB (up to 250 MB). Title, chapter &amp; timing auto-fill!
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="ss-btn-primary w-full h-10 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <HardDrive size={16} /> {localFile ? 'Change Video File' : 'Pick Video File'}
            </button>
            {localFile && (
              <div className="text-xs font-semibold text-[#16A34A] bg-[#16A34A]/10 p-2.5 rounded-xl">
                {localFile.name} ({(localFile.size / (1024 * 1024)).toFixed(1)} MB)
                {autoMeta?.durationMinutes ? ` · ${formatMinutesLabel(autoMeta.durationMinutes)}` : ''}
              </div>
            )}
          </div>
        )}

        {/* Auto-filled Summary Card */}
        {(title || chapterInput || autoMeta) && !fetchingMeta && (
          <div className="ss-card p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-text)]">
                <Sparkles size={13} />
                <span>{metaNotice || 'Auto-filled from link'}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowEditDetails((v) => !v)}
                className="text-[11px] font-semibold text-[var(--text-secondary)] inline-flex items-center gap-1 hover:text-[var(--accent-text)] shrink-0"
              >
                Edit {showEditDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              </button>
            </div>
            {!showEditDetails && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wide">Chapter</div>
                  <div className="font-semibold truncate">{chapterInput || 'General'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wide">Subject</div>
                  <div className="font-semibold truncate flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: selectedSubject?.color || '#2563EB' }}
                    />
                    {selectedSubject?.name || 'Physics'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                  <div className="text-[10px] text-[var(--text-muted)] uppercase tracking-wide">Timing</div>
                  <div className="font-semibold tabular-nums">
                    {autoMeta?.durationSeconds
                      ? `${formatExactSecondsLabel(autoMeta.durationSeconds)} (${durationMinutes} min)`
                      : `${formatMinutesLabel(durationMinutes)} (${durationMinutes} min)`}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ONLY Date Selector (clean & simple) */}
        <div className="ss-card relative overflow-hidden p-4 space-y-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-[#7C3AED]"
          />
          <label
            htmlFor="add-lecture-date"
            className="flex items-center gap-2 text-xs font-bold text-[var(--text-primary)]"
          >
            <Calendar size={15} className="text-[var(--accent-text)]" />
            Kab karna hai? (Date Select Karo)
          </label>
          <input
            id="add-lecture-date"
            type="date"
            value={scheduledDate}
            onChange={(e) => setScheduledDate(e.target.value)}
            className="ss-input w-full h-11 px-4 text-sm font-medium"
          />
        </div>

        {/* Optional Collapsible Edit Details */}
        {!(title || chapterInput || autoMeta) && !fetchingMeta && (
          <button
            type="button"
            onClick={() => setShowEditDetails((v) => !v)}
            className="w-full ss-btn-secondary h-9 text-xs inline-flex items-center justify-center gap-1.5"
          >
            {showEditDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {showEditDetails ? 'Hide manual details' : 'Enter details manually (optional)'}
          </button>
        )}

        {showEditDetails && (
          <div className="ss-card p-4 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                Lecture Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Kinematics Lecture 01 — Vectors"
                className="ss-input w-full h-10 px-4 text-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  Chapter Name
                </label>
                <input
                  type="text"
                  value={chapterInput}
                  onChange={(e) => setChapterInput(e.target.value)}
                  placeholder="Auto-detected or type chapter"
                  className="ss-input w-full h-10 px-4 text-xs"
                />
              </div>
              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  <span>Duration / Timing (min)</span>
                  {durationMinutes > 0 && (
                    <span className="text-[11px] font-bold text-[var(--accent-text)] tabular-nums">
                      {formatMinutesLabel(durationMinutes)}
                    </span>
                  )}
                </label>
                <input
                  type="number"
                  min={1}
                  max={1440}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="ss-input w-full h-10 px-4 text-xs tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {subjectMetrics.map((m) => {
                const selected = subjectId === m.subject.id;
                return (
                  <button
                    key={m.subject.id}
                    type="button"
                    onClick={() => setSubjectId(m.subject.id)}
                    className={`h-9 rounded-xl px-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5 border transition ${
                      selected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                        : 'border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: m.subject.color }}
                    />
                    <span className="truncate">{m.subject.name}</span>
                    {selected && <CheckCircle2 size={13} className="shrink-0" />}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional notes or subtopics..."
              className="ss-input w-full p-3 text-xs resize-none"
            />

            <label className="flex items-center justify-between gap-3 text-xs font-semibold cursor-pointer">
              <span>Create Linked Practice Set (DPP)</span>
              <input
                type="checkbox"
                checked={createPractice}
                onChange={(e) => setCreatePractice(e.target.checked)}
                className="w-4.5 h-4.5 accent-[var(--accent-primary)]"
              />
            </label>
            {createPractice && (
              <input
                type="url"
                value={practicePdfUrl}
                onChange={(e) => setPracticePdfUrl(e.target.value)}
                placeholder="Practice PDF URL (optional)"
                className="ss-input w-full h-9 px-3.5 text-xs"
              />
            )}

            {videoMode !== 'LOCAL_VIDEO' && (
              <label className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)] cursor-pointer">
                <div className="flex items-start gap-2 min-w-0">
                  <Users size={15} className="text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">Share with all users</div>
                    <div className="text-[11px] text-[var(--text-muted)]">
                      {user?.emailVerified
                        ? 'Visible in Shared Library for every student.'
                        : 'Verify your email in Settings to share publicly.'}
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={sharePublicly}
                  disabled={!user?.emailVerified}
                  onChange={(e) => setSharePublicly(e.target.checked)}
                  className="w-4.5 h-4.5 accent-[var(--accent-primary)] shrink-0 disabled:opacity-40"
                />
              </label>
            )}
          </div>
        )}
      </div>

      {/* Always-visible Footer Save Bar (sits above mobile keyboard & never covered by nav dock) */}
      <div className="shrink-0 p-3.5 pb-4 ss-glass-strong border-t border-[var(--border-hairline)] safe-bottom">
        <div className="max-w-3xl mx-auto grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={saving || fetchingMeta}
            onClick={() => void handleSave(false)}
            className="ss-btn-secondary w-full h-11 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? 'Saving...' : 'Save Lecture'}
          </button>
          <button
            type="button"
            disabled={saving || fetchingMeta}
            onClick={() => void handleSave(true)}
            className="ss-btn-primary w-full h-11 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
            {saving ? 'Saving...' : 'Save & Play'}
          </button>
        </div>
      </div>
    </div>
  );
};
