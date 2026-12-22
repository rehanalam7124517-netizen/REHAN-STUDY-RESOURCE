import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  HardDrive,
  Link2,
  Loader2,
  Video,
  X,
  Youtube,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { extractYouTubeVideoId, getTodayStr } from '../../data/jeeDefaults';
import { idbSaveVideoBlob } from '../../db/indexedDb';
import { addSmartLecture, createChapter } from '../../services/jeeStore';

interface AddLectureWizardProps {
  onClose: () => void;
  defaultSubjectId?: string;
}

const MAX_OFFLINE_VIDEO_BYTES = 250 * 1024 * 1024; // 250 MB safety limit for IndexedDB

export const AddLectureWizard: React.FC<AddLectureWizardProps> = ({
  onClose,
  defaultSubjectId,
}) => {
  const { snapshot, subjectMetrics, openLecturePlayer, toast } = useApp();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Details
  const [title, setTitle] = useState('');
  const [chapterInput, setChapterInput] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [scheduledDate, setScheduledDate] = useState(getTodayStr());
  const [notes, setNotes] = useState('');
  const [createPractice, setCreatePractice] = useState(true);
  const [practicePdfUrl, setPracticePdfUrl] = useState('');

  // Step 2: Video link / offline file
  const [videoMode, setVideoMode] = useState<'YOUTUBE' | 'DIRECT_URL' | 'LOCAL_VIDEO'>('YOUTUBE');
  const [videoUrl, setVideoUrl] = useState('');
  const [localFile, setLocalFile] = useState<File | null>(null);
  const [downloadedBlob, setDownloadedBlob] = useState<{ blob: Blob; name: string; size: number } | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Step 3: Subject & Smart Strategy
  const [subjectId, setSubjectId] = useState(
    defaultSubjectId || snapshot.subjects[0]?.id || 'sub_physics'
  );
  const [saving, setSaving] = useState(false);

  const ytId = useMemo(() => extractYouTubeVideoId(videoUrl), [videoUrl]);

  const existingChapters = useMemo(
    () => snapshot.chapters.filter((c) => c.subjectId === subjectId),
    [snapshot.chapters, subjectId]
  );

  const handlePickLocalVideo = (file: File) => {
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
      `Ready to save "${file.name}" (${(file.size / (1024 * 1024)).toFixed(1)} MB) offline on this device.`
    );
  };

  const handleDownloadDirectUrl = async () => {
    const trimmed = videoUrl.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      toast('Enter a valid direct http(s) video URL first.', 'error');
      return;
    }
    if (extractYouTubeVideoId(trimmed)) {
      setDownloadNote(
        'YouTube videos cannot be downloaded inside the app due to YouTube restrictions. They will stream cleanly via the official YouTube Player.'
      );
      return;
    }

    setDownloading(true);
    setDownloadNote(null);
    try {
      const resp = await fetch(trimmed);
      if (!resp.ok) throw new Error(`Server returned ${resp.status}`);
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('video') && !trimmed.match(/\.(mp4|webm|mov|m4v)(\?|$)/i)) {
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
        `Could not download automatically (${msg}). This usually happens when the server blocks cross-origin downloads (CORS). You can still stream the link directly or pick a video file from your device.`
      );
      toast('Direct download unavailable; you can still stream or pick a local file.', 'info');
    } finally {
      setDownloading(false);
    }
  };

  const handleStep1Next = () => {
    if (!title.trim()) {
      toast('Please enter the lecture title first.', 'error');
      return;
    }
    setStep(2);
  };

  const handleStep2Next = () => {
    if (videoMode === 'YOUTUBE' && videoUrl.trim() && !ytId) {
      toast('Enter a valid YouTube URL, switch to Direct Video URL, or leave blank.', 'error');
      return;
    }
    if (videoMode === 'DIRECT_URL' && videoUrl.trim() && !/^https?:\/\//i.test(videoUrl.trim())) {
      toast('Direct video URL must start with http:// or https://.', 'error');
      return;
    }
    setStep(3);
  };

  const handleSave = async (openImmediately: boolean) => {
    setSaving(true);
    try {
      const cleanChapter = chapterInput.trim();
      let chapterId = '';
      if (cleanChapter) {
        const match = existingChapters.find(
          (c) => c.title.toLowerCase() === cleanChapter.toLowerCase()
        );
        if (match) {
          chapterId = match.id;
        } else {
          const created = await createChapter(subjectId, cleanChapter);
          chapterId = created.id;
        }
      } else if (existingChapters[0]) {
        chapterId = existingChapters[0].id;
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
        : videoMode === 'DIRECT_URL'
          ? 'DIRECT_URL'
          : 'YOUTUBE';

      const res = await addSmartLecture({
        subjectId,
        chapterId,
        title: title.trim(),
        youtubeUrl: videoUrl.trim(),
        scheduledDate,
        durationMinutes: Math.max(5, Number(durationMinutes) || 90),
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

      toast(
        res.branch === 'LIVE_PRIORITY'
          ? `Added as LIVE PRIORITY${res.shiftedCount ? ` (shifted ${res.shiftedCount} upcoming Sunday lecture(s) +1d)` : ''}.`
          : `Added to backlog queue at position #${res.lecture.queueOrder}.`,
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

  return (
    <div className="fixed inset-0 z-50 bg-[var(--surface-canvas)] flex flex-col w-full h-full">
      <input
        ref={fileRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handlePickLocalVideo(f);
        }}
      />

      {/* Top Bar */}
      <header className="h-14 px-4 border-b border-[var(--border-hairline)] ss-glass flex items-center justify-between shrink-0 safe-top">
        <div className="flex items-center gap-2 min-w-0">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--surface-subtle)]"
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center bg-[var(--surface-subtle)]"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="text-[16px] font-bold truncate">Add New Lecture</h2>
            <p className="text-[11px] text-[var(--text-muted)]">
              Step {step} of 3 · {step === 1 ? 'Lecture Details' : step === 2 ? 'Video Link / Offline' : 'Subject & Strategy'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold text-[#0071E3] dark:text-[#0A84FF] px-2"
        >
          Cancel
        </button>
      </header>

      {/* Progress Bar */}
      <div className="h-1 w-full bg-[var(--surface-subtle)] shrink-0">
        <div
          className="h-full bg-[#0071E3] dark:bg-[#0A84FF] transition-all duration-300"
          style={{ width: `${(step / 3) * 100}%` }}
        />
      </div>

      {/* Full-width Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 py-5 pb-32 w-full space-y-4">
        {step === 1 && (
          <div className="space-y-4">
            <div className="ss-card p-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  Lecture Title *
                </label>
                <input
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Kinematics Lecture 01 — Vectors"
                  className="ss-input w-full h-9 px-4 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  Chapter Name
                </label>
                <input
                  type="text"
                  value={chapterInput}
                  onChange={(e) => setChapterInput(e.target.value)}
                  placeholder="e.g., Kinematics (creates chapter automatically)"
                  className="ss-input w-full h-9 px-4 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                    Duration (min)
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={360}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    className="ss-input w-full h-9 px-4 text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                    Scheduled Date
                  </label>
                  <input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="ss-input w-full h-9 px-3.5 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                  Notes / Topics Covered (optional)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Key subtopics, homework, or teacher notes..."
                  className="ss-input w-full p-3.5 text-sm resize-none"
                />
              </div>
            </div>

            <div className="ss-card p-4 space-y-3">
              <label className="flex items-center justify-between gap-3 text-sm font-semibold">
                <span>Create Linked Practice Set (DPP)</span>
                <input
                  type="checkbox"
                  checked={createPractice}
                  onChange={(e) => setCreatePractice(e.target.checked)}
                  className="w-5 h-5 accent-[#0071E3]"
                />
              </label>
              {createPractice && (
                <input
                  type="url"
                  value={practicePdfUrl}
                  onChange={(e) => setPracticePdfUrl(e.target.value)}
                  placeholder="Practice PDF URL (optional)"
                  className="ss-input w-full h-9 px-4 text-xs"
                />
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            {/* Source Type Segmented Control */}
            <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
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
                    }}
                    className={`w-full h-9 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                      active
                        ? 'bg-[var(--surface-card)] text-[#0071E3] dark:text-[#0A84FF] shadow-sm'
                        : 'text-[var(--text-muted)]'
                    }`}
                  >
                    <Icon size={15} /> {item.label}
                  </button>
                );
              })}
            </div>

            {videoMode === 'YOUTUBE' && (
              <div className="ss-card p-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                    YouTube Lecture Link
                  </label>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
                    className="ss-input w-full h-9 px-4 text-xs"
                  />
                </div>

                {ytId && (
                  <div className="rounded-2xl overflow-hidden border border-[var(--border-hairline)] bg-black aspect-video relative">
                    <img
                      src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                      alt="YouTube thumbnail"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-2 left-2 bg-black/70 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                      YouTube ID Ready: {ytId}
                    </div>
                  </div>
                )}

                <p className="text-xs text-[var(--text-muted)] leading-relaxed bg-[var(--surface-subtle)] p-3.5 rounded-2xl">
                  YouTube videos play directly inside the app using the official YouTube Player (auto-saves timestamp, speed &amp; bookmarks). Due to YouTube restrictions, direct downloading of YouTube videos is not supported. To watch 100% offline, use <strong>Offline File</strong> or a direct <strong>.mp4</strong> link.
                </p>
              </div>
            )}

            {videoMode === 'DIRECT_URL' && (
              <div className="ss-card p-4 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-muted)] mb-1.5">
                    Direct Video URL (.mp4 / .webm)
                  </label>
                  <input
                    type="url"
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    placeholder="https://example.com/lecture.mp4"
                    className="ss-input w-full h-9 px-4 text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={downloading || !videoUrl.trim()}
                  onClick={() => void handleDownloadDirectUrl()}
                  className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
                >
                  {downloading ? (
                    <>
                      <Loader2 size={16} className="animate-spin" /> Downloading for Offline...
                    </>
                  ) : (
                    <>
                      <Download size={16} /> Download &amp; Save Offline
                    </>
                  )}
                </button>

                {downloadNote && (
                  <p className="text-xs text-[var(--text-secondary)] bg-[var(--surface-subtle)] p-3.5 rounded-2xl leading-relaxed">
                    {downloadNote}
                  </p>
                )}
              </div>
            )}

            {videoMode === 'LOCAL_VIDEO' && (
              <div className="ss-card p-5 space-y-4 text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#0071E3]/12 text-[#0071E3] flex items-center justify-center mx-auto">
                  <Video size={24} />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Select Offline Video from Device</h3>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Stored privately in IndexedDB on this phone (up to 250 MB). Plays smoothly with zero internet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="ss-btn-primary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <HardDrive size={16} /> {localFile ? 'Change Video File' : 'Pick Video File'}
                </button>
                {localFile && (
                  <div className="text-xs font-semibold text-[#34C759] bg-[#34C759]/10 p-3 rounded-xl">
                    Selected: {localFile.name} ({(localFile.size / (1024 * 1024)).toFixed(1)} MB)
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <p className="text-xs font-medium text-[var(--text-muted)] px-1">
              Select the subject — the Smart Backlog Engine will automatically apply the right scheduling strategy:
            </p>
            <div className="space-y-2.5">
              {subjectMetrics.map((m) => {
                const selected = subjectId === m.subject.id;
                const isLive = m.pendingLectures === 0;
                return (
                  <button
                    key={m.subject.id}
                    type="button"
                    onClick={() => setSubjectId(m.subject.id)}
                    className={`w-full text-left ss-card p-4 transition active:scale-[0.99] border-2 ${
                      selected
                        ? 'border-[#0071E3] dark:border-[#0A84FF] bg-[#0071E3]/[0.04]'
                        : 'border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: m.subject.color }}
                        />
                        <span className="text-[15px] font-bold truncate">{m.subject.name}</span>
                      </div>
                      {selected && (
                        <CheckCircle2 size={20} className="text-[#0071E3] dark:text-[#0A84FF] shrink-0" />
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`font-bold px-2.5 py-0.5 rounded-full ${
                          isLive
                            ? 'bg-[#34C759]/14 text-[#248A3D] dark:text-[#30D158]'
                            : 'bg-[#FF9500]/14 text-[#CC7700] dark:text-[#FF9F0A]'
                        }`}
                      >
                        {isLive
                          ? 'LIVE PRIORITY'
                          : `BACKLOG QUEUE #${m.pendingLectures + 1}`}
                      </span>
                      <span className="text-[var(--text-muted)] tabular-nums">
                        {m.pendingLectures} pending now
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[var(--text-muted)] mt-1.5">
                      {isLive
                        ? 'Queue is clear — scheduled as live-priority (Sunday shifts this subject +1 day only).'
                        : 'Appends strictly to the end without interrupting older backlog.'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Full-width Sticky Bottom Action Bar */}
      <div className="fixed bottom-0 inset-x-0 p-4 pb-6 ss-glass-strong border-t border-[var(--border-hairline)] safe-bottom">
        {step === 1 && (
          <button
            type="button"
            onClick={handleStep1Next}
            className="ss-btn-primary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
          >
            Next: Add Video Link <ArrowRight size={15} />
          </button>
        )}
        {step === 2 && (
          <button
            type="button"
            onClick={handleStep2Next}
            className="ss-btn-primary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
          >
            Next: Choose Subject &amp; Strategy <ArrowRight size={15} />
          </button>
        )}
        {step === 3 && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="ss-btn-secondary w-full h-9 text-xs"
            >
              {saving ? 'Saving...' : 'Save to Queue'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(true)}
              className="ss-btn-primary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
            >
              {saving ? 'Saving...' : 'Save & Play Now'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
