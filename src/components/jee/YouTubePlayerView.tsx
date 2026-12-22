import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  Loader2,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  extractYouTubeVideoId,
  formatSeconds,
  formatShortDate,
  getTodayStr,
} from '../../data/jeeDefaults';
import { idbGetVideoBlob, idbSaveVideoBlob } from '../../db/indexedDb';
import {
  addBookmark,
  deleteBookmark,
  logStudySession,
  updateLecture,
  updateUserSettings,
} from '../../services/jeeStore';
import { sortLectureQueue } from '../../services/backlogEngine';

interface YTPlayerInstance {
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setPlaybackRate: (rate: number) => void;
  getPlaybackRate: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const existing = document.getElementById('yt-iframe-api');
    if (!existing) {
      const tag = document.createElement('script');
      tag.id = 'yt-iframe-api';
      tag.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(tag);
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const timer = window.setInterval(() => {
      if (window.YT && window.YT.Player) {
        window.clearInterval(timer);
        resolve();
      }
    }, 300);
    window.setTimeout(() => window.clearInterval(timer), 12000);
  });
  return ytApiPromise;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

export const YouTubePlayerView: React.FC = () => {
  const {
    activeLectureId,
    activeLectureSeekSec,
    closeLecturePlayer,
    openLecturePlayer,
    openPdfReader,
    snapshot,
    toast,
  } = useApp();

  const lecture = snapshot.lectures.find((l) => l.id === activeLectureId) || null;
  const subject = lecture ? snapshot.subjects.find((s) => s.id === lecture.subjectId) : null;
  const chapter = lecture ? snapshot.chapters.find((c) => c.id === lecture.chapterId) : null;
  const linkedPractice = lecture?.practiceSetId
    ? snapshot.practiceSets.find((p) => p.id === lecture.practiceSetId)
    : snapshot.practiceSets.find((p) => p.lectureId === lecture?.id);

  const subjectQueue = useMemo(
    () => (lecture ? sortLectureQueue(snapshot.lectures.filter((l) => l.subjectId === lecture.subjectId)) : []),
    [lecture, snapshot.lectures]
  );
  const currentIdx = lecture ? subjectQueue.findIndex((l) => l.id === lecture.id) : -1;
  const prevLecture = currentIdx > 0 ? subjectQueue[currentIdx - 1] : null;
  const nextLecture = currentIdx >= 0 && currentIdx < subjectQueue.length - 1 ? subjectQueue[currentIdx + 1] : null;

  const lectureBookmarks = useMemo(
    () =>
      snapshot.bookmarks
        .filter((b) => b.targetType === 'LECTURE' && b.targetId === activeLectureId)
        .sort((a, b) => (a.timestampSeconds || 0) - (b.timestampSeconds || 0)),
    [snapshot.bookmarks, activeLectureId]
  );

  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const htmlVideoRef = useRef<HTMLVideoElement | null>(null);
  const localFileInputRef = useRef<HTMLInputElement | null>(null);
  const sessionStartRef = useRef<number>(Date.now());
  const lectureRef = useRef(lecture);
  lectureRef.current = lecture;

  const [urlInput, setUrlInput] = useState(lecture?.youtubeUrl || '');
  const [speed, setSpeed] = useState(
    lecture?.playbackSpeed || snapshot.userSettings?.defaultPlaybackSpeed || 1
  );
  const [currentSec, setCurrentSec] = useState(lecture?.lastWatchedSeconds || 0);
  const [manualTimeInput, setManualTimeInput] = useState(
    formatSeconds(lecture?.lastWatchedSeconds || 0)
  );
  const [playerError, setPlayerError] = useState(false);
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [bmTitle, setBmTitle] = useState('');
  const [bmNotes, setBmNotes] = useState('');

  useEffect(() => {
    if (!lecture) return;
    setUrlInput(lecture.youtubeUrl || '');
    setSpeed(lecture.playbackSpeed || snapshot.userSettings?.defaultPlaybackSpeed || 1);
    const startSec = activeLectureSeekSec ?? lecture.lastWatchedSeconds ?? 0;
    setCurrentSec(startSec);
    setManualTimeInput(formatSeconds(startSec));
    setPlayerError(false);
    sessionStartRef.current = Date.now();
  }, [lecture?.id, activeLectureSeekSec]);

  // Check IndexedDB for cached offline video blob
  useEffect(() => {
    if (!lecture?.id) {
      setLocalVideoUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let cancelled = false;

    void idbGetVideoBlob(lecture.id).then((record) => {
      if (cancelled) return;
      if (record?.blob) {
        objectUrl = URL.createObjectURL(record.blob);
        setLocalVideoUrl(objectUrl);
      } else {
        setLocalVideoUrl(null);
      }
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [lecture?.id, lecture?.videoSourceType]);

  const ytVideoId = lecture ? extractYouTubeVideoId(lecture.youtubeUrl) : null;
  const isDirectVideoUrl =
    Boolean(lecture?.youtubeUrl) &&
    !ytVideoId &&
    (lecture?.videoSourceType === 'DIRECT_URL' ||
      Boolean(lecture?.youtubeUrl.match(/\.(mp4|webm|mov|m4v)(\?|$)/i)));

  const activeHtmlSrc = localVideoUrl || (isDirectVideoUrl ? lecture?.youtubeUrl : null);

  const persistProgress = useCallback(async (seconds: number, playbackSpeed?: number) => {
    const lec = lectureRef.current;
    if (!lec) return;
    const rounded = Math.max(0, Math.floor(seconds));
    await updateLecture({
      ...lec,
      lastWatchedSeconds: rounded,
      playbackSpeed: playbackSpeed ?? lec.playbackSpeed,
      status: lec.status === 'PENDING' && rounded > 5 ? 'IN_PROGRESS' : lec.status,
    });
  }, []);

  // Initialize YouTube IFrame API when no local/direct HTML5 video is active
  useEffect(() => {
    if (activeHtmlSrc || !ytVideoId || !ytContainerRef.current || !lecture) return;
    let cancelled = false;
    let pollTimer: number | null = null;
    let saveTimer: number | null = null;
    const startAt = Math.max(0, Math.floor(activeLectureSeekSec ?? lecture.lastWatchedSeconds ?? 0));

    void loadYouTubeIframeApi().then(() => {
      if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;
      ytContainerRef.current.innerHTML = '';
      const mount = document.createElement('div');
      ytContainerRef.current.appendChild(mount);

      ytPlayerRef.current = new window.YT.Player(mount, {
        videoId: ytVideoId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          start: startAt,
          playsinline: 1,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            try {
              e.target.setPlaybackRate(speed);
              if (startAt > 0) e.target.seekTo(startAt, true);
            } catch {
              // ignore
            }
          },
          onStateChange: (e) => {
            if (!window.YT?.PlayerState) return;
            if (e.data === window.YT.PlayerState.PAUSED) {
              try {
                const sec = e.target.getCurrentTime();
                setCurrentSec(sec);
                setManualTimeInput(formatSeconds(sec));
                void persistProgress(sec);
              } catch {
                // ignore
              }
            }
          },
          onError: () => setPlayerError(true),
        },
      });

      pollTimer = window.setInterval(() => {
        try {
          if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
            const sec = ytPlayerRef.current.getCurrentTime();
            if (Number.isFinite(sec)) setCurrentSec(sec);
          }
        } catch {
          // ignore
        }
      }, 1000);

      saveTimer = window.setInterval(() => {
        try {
          if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
            const sec = ytPlayerRef.current.getCurrentTime();
            if (Number.isFinite(sec) && sec > 0) void persistProgress(sec);
          }
        } catch {
          // ignore
        }
      }, 10000);
    });

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
      if (saveTimer) window.clearInterval(saveTimer);
      try {
        if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
          const sec = ytPlayerRef.current.getCurrentTime();
          if (Number.isFinite(sec) && sec > 0) void persistProgress(sec);
        }
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
  }, [activeHtmlSrc, ytVideoId, lecture?.id]);

  // Apply speed & initial seek on HTML5 video
  useEffect(() => {
    if (!htmlVideoRef.current || !activeHtmlSrc) return;
    htmlVideoRef.current.playbackRate = speed;
  }, [speed, activeHtmlSrc]);

  if (!lecture) return null;

  const handleSpeedChange = async (newSpeed: number) => {
    setSpeed(newSpeed);
    try {
      ytPlayerRef.current?.setPlaybackRate(newSpeed);
      if (htmlVideoRef.current) htmlVideoRef.current.playbackRate = newSpeed;
    } catch {
      // ignore
    }
    await updateLecture({ ...lecture, playbackSpeed: newSpeed });
    await updateUserSettings({ defaultPlaybackSpeed: newSpeed });
    toast(`Playback speed saved: ${newSpeed}x`, 'info');
  };

  const handleSaveUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const ytId = extractYouTubeVideoId(trimmed);
    const sourceType: 'YOUTUBE' | 'DIRECT_URL' = ytId ? 'YOUTUBE' : 'DIRECT_URL';
    await updateLecture({ ...lecture, youtubeUrl: trimmed, videoSourceType: sourceType });
    setPlayerError(false);
    toast(ytId ? 'YouTube link saved.' : 'Direct video link saved.', 'success');
  };

  const handleAttachOfflineVideo = async (file: File) => {
    if (!file.type.startsWith('video/')) {
      toast('Select a valid video file (.mp4, .webm, .mov).', 'error');
      return;
    }
    await idbSaveVideoBlob({
      id: lecture.id,
      blob: file,
      fileName: file.name,
      mimeType: file.type || 'video/mp4',
      sizeBytes: file.size,
      storedAt: new Date().toISOString(),
    });
    await updateLecture({
      ...lecture,
      videoSourceType: 'LOCAL_VIDEO',
      videoFileName: file.name,
      videoSizeBytes: file.size,
    });
    const url = URL.createObjectURL(file);
    setLocalVideoUrl(url);
    toast(`Saved "${file.name}" for offline playback!`, 'success');
    if (localFileInputRef.current) localFileInputRef.current.value = '';
  };

  const handleDownloadDirectForOffline = async () => {
    if (!lecture.youtubeUrl || extractYouTubeVideoId(lecture.youtubeUrl)) {
      toast('YouTube videos cannot be downloaded inside the app. Attach a local video file to watch offline.', 'info');
      return;
    }
    setDownloadingOffline(true);
    try {
      const resp = await fetch(lecture.youtubeUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const blob = await resp.blob();
      const name = lecture.youtubeUrl.split('/').pop()?.split('?')[0] || `${lecture.title}.mp4`;
      await idbSaveVideoBlob({
        id: lecture.id,
        blob,
        fileName: name,
        mimeType: blob.type || 'video/mp4',
        sizeBytes: blob.size,
        storedAt: new Date().toISOString(),
      });
      await updateLecture({
        ...lecture,
        videoSourceType: 'LOCAL_VIDEO',
        videoFileName: name,
        videoSizeBytes: blob.size,
      });
      setLocalVideoUrl(URL.createObjectURL(blob));
      toast(`Downloaded ${(blob.size / (1024 * 1024)).toFixed(1)} MB for offline viewing!`, 'success');
    } catch (err) {
      toast(
        `Could not download automatically (${err instanceof Error ? err.message : 'CORS blocked'}). You can attach the file from your phone.`,
        'info'
      );
    } finally {
      setDownloadingOffline(false);
    }
  };

  const parseTimestampInput = (raw: string): number => {
    const parts = raw.trim().split(':').map((p) => Number(p));
    if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return parts[0] || 0;
  };

  const handleManualResumeSave = async () => {
    const sec = parseTimestampInput(manualTimeInput);
    setCurrentSec(sec);
    try {
      ytPlayerRef.current?.seekTo(sec, true);
      if (htmlVideoRef.current) htmlVideoRef.current.currentTime = sec;
    } catch {
      // ignore
    }
    await persistProgress(sec, speed);
    toast(`Timestamp saved at ${formatSeconds(sec)}.`, 'success');
  };

  const handleAddBookmark = async () => {
    if (!bmTitle.trim()) {
      toast('Enter a bookmark title.', 'error');
      return;
    }
    const ts = Math.floor(currentSec || parseTimestampInput(manualTimeInput));
    await addBookmark({
      targetType: 'LECTURE',
      targetId: lecture.id,
      subjectId: lecture.subjectId,
      title: bmTitle.trim(),
      notes: bmNotes.trim() || undefined,
      timestampSeconds: ts,
    });
    setBmTitle('');
    setBmNotes('');
    toast(`Bookmark saved at ${formatSeconds(ts)}.`, 'success');
  };

  const handleSeekTo = (sec: number) => {
    setCurrentSec(sec);
    setManualTimeInput(formatSeconds(sec));
    try {
      ytPlayerRef.current?.seekTo(sec, true);
      if (htmlVideoRef.current) htmlVideoRef.current.currentTime = sec;
    } catch {
      toast('Jump manually to ' + formatSeconds(sec), 'info');
    }
  };

  const handleToggleComplete = async () => {
    const completing = lecture.status !== 'COMPLETED';
    await updateLecture({
      ...lecture,
      status: completing ? 'COMPLETED' : 'IN_PROGRESS',
      actualStudyDate: completing ? getTodayStr() : lecture.actualStudyDate,
      lastWatchedSeconds: Math.max(lecture.lastWatchedSeconds, Math.floor(currentSec)),
    });
    if (completing) {
      const elapsedMins = Math.max(10, Math.round((Date.now() - sessionStartRef.current) / 60000));
      await logStudySession({
        date: getTodayStr(),
        subjectId: lecture.subjectId,
        chapterId: lecture.chapterId,
        lectureId: lecture.id,
        durationMinutes: Math.min(240, elapsedMins),
        sessionType: 'LECTURE',
        notes: `Completed ${lecture.title}`,
      });
      toast('Lecture marked completed!', 'success');
    } else {
      toast('Lecture moved back to In Progress.', 'info');
    }
  };

  return (
    <div className="space-y-4 w-full">
      <input
        ref={localFileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleAttachOfflineVideo(f);
        }}
      />

      {/* Full-width Top Controls */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={closeLecturePlayer}
          className="ss-btn-secondary w-full h-11 text-xs inline-flex items-center justify-center gap-1.5"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <button
          type="button"
          disabled={!prevLecture}
          onClick={() => prevLecture && openLecturePlayer(prevLecture.id)}
          className="ss-btn-secondary w-full h-11 text-xs inline-flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <ChevronLeft size={15} /> Prev
        </button>
        <button
          type="button"
          disabled={!nextLecture}
          onClick={() => nextLecture && openLecturePlayer(nextLecture.id)}
          className="ss-btn-secondary w-full h-11 text-xs inline-flex items-center justify-center gap-1 disabled:opacity-40"
        >
          Next <ChevronRight size={15} />
        </button>
        <button
          type="button"
          onClick={() => void handleToggleComplete()}
          className={`w-full h-11 text-xs font-semibold rounded-full inline-flex items-center justify-center gap-1.5 transition ${
            lecture.status === 'COMPLETED'
              ? 'bg-[#34C759] text-white'
              : 'ss-btn-primary'
          }`}
        >
          <CheckCircle2 size={15} />
          {lecture.status === 'COMPLETED' ? 'Completed' : 'Mark Done'}
        </button>
      </div>

      {/* Main Full-width Player Card */}
      <div className="ss-card overflow-hidden w-full">
        {activeHtmlSrc ? (
          <div className="aspect-video w-full bg-black relative">
            <video
              ref={htmlVideoRef}
              src={activeHtmlSrc}
              controls
              playsInline
              className="w-full h-full"
              onLoadedMetadata={(e) => {
                const startAt = Math.max(0, Math.floor(activeLectureSeekSec ?? lecture.lastWatchedSeconds ?? 0));
                if (startAt > 0 && e.currentTarget.duration > startAt) {
                  e.currentTarget.currentTime = startAt;
                }
                e.currentTarget.playbackRate = speed;
              }}
              onTimeUpdate={(e) => {
                const sec = e.currentTarget.currentTime;
                if (Number.isFinite(sec)) setCurrentSec(sec);
              }}
              onPause={(e) => {
                const sec = e.currentTarget.currentTime;
                setManualTimeInput(formatSeconds(sec));
                void persistProgress(sec);
              }}
            />
          </div>
        ) : ytVideoId && !playerError ? (
          <div className="aspect-video w-full bg-black relative">
            <div ref={ytContainerRef} className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full" />
          </div>
        ) : (
          <div className="aspect-video w-full bg-black text-white flex flex-col items-center justify-center p-6 text-center gap-3">
            <Play size={36} className="text-[#0A84FF]" />
            <div className="text-base font-bold">
              {playerError
                ? 'This video restricted embedded playback'
                : 'Add a YouTube link, direct video URL, or offline file'}
            </div>
            <p className="text-xs text-slate-400 max-w-md">
              {playerError
                ? 'Open it on YouTube or attach an offline video file from your device.'
                : 'Use the controls below to play or store an offline copy.'}
            </p>
            {ytVideoId && (
              <a
                href={`https://www.youtube.com/watch?v=${ytVideoId}&t=${Math.floor(currentSec)}s`}
                target="_blank"
                rel="noreferrer"
                className="ss-btn-primary px-5 h-11 text-xs inline-flex items-center gap-1.5"
              >
                Open on YouTube <ExternalLink size={14} />
              </a>
            )}
          </div>
        )}

        <div className="p-4 space-y-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span
                className="text-[10.5px] font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: subject?.color || '#0071E3' }}
              >
                {subject?.name || 'Subject'}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {chapter?.title || 'Chapter'} · Q#{lecture.queueOrder}
              </span>
              {localVideoUrl && (
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#34C759]/15 text-[#34C759] inline-flex items-center gap-1">
                  <HardDrive size={11} /> Offline Ready
                </span>
              )}
              {lecture.isLivePriority && (
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#FF3B30]/15 text-[#FF3B30]">
                  LIVE PRIORITY
                </span>
              )}
            </div>
            <h2 className="text-lg font-bold tracking-tight">{lecture.title}</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Scheduled: {formatShortDate(lecture.scheduledDate)} · Last saved:{' '}
              <span className="font-semibold tabular-nums">{formatSeconds(currentSec)}</span>
            </p>
          </div>

          {/* Offline Video Save / Attach Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => localFileInputRef.current?.click()}
              className="ss-btn-secondary w-full h-11 text-xs inline-flex items-center justify-center gap-2"
            >
              <HardDrive size={15} /> {localVideoUrl ? 'Replace Offline Video' : 'Attach Offline Video File'}
            </button>
            {isDirectVideoUrl && !localVideoUrl ? (
              <button
                type="button"
                disabled={downloadingOffline}
                onClick={() => void handleDownloadDirectForOffline()}
                className="ss-btn-primary w-full h-11 text-xs inline-flex items-center justify-center gap-2"
              >
                {downloadingOffline ? (
                  <>
                    <Loader2 size={15} className="animate-spin" /> Downloading...
                  </>
                ) : (
                  <>
                    <Download size={15} /> Download for Offline
                  </>
                )}
              </button>
            ) : ytVideoId ? (
              <a
                href={`https://www.youtube.com/watch?v=${ytVideoId}&t=${Math.floor(currentSec)}s`}
                target="_blank"
                rel="noreferrer"
                className="ss-btn-secondary w-full h-11 text-xs inline-flex items-center justify-center gap-2"
              >
                <ExternalLink size={15} /> Open in YouTube
              </a>
            ) : null}
          </div>

          {/* Speed Selector */}
          <div className="grid grid-cols-6 gap-1.5">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void handleSpeedChange(s)}
                className={`h-9 rounded-full text-xs font-semibold tabular-nums transition ${
                  speed === s
                    ? 'bg-[#0071E3] text-white'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Manual Timestamp Save */}
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="text"
              value={manualTimeInput}
              onChange={(e) => setManualTimeInput(e.target.value)}
              placeholder="MM:SS"
              className="ss-input w-full h-11 px-3.5 text-sm tabular-nums"
              aria-label="Manual timestamp"
            />
            <button
              type="button"
              onClick={() => void handleManualResumeSave()}
              className="ss-btn-secondary w-full h-11 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Clock size={14} /> Save / Resume
            </button>
          </div>

          {/* Video Link Edit */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-[var(--border-hairline)]">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="YouTube or direct .mp4 URL..."
              className="ss-input sm:col-span-2 w-full h-11 px-3.5 text-xs"
            />
            <button
              type="button"
              onClick={() => void handleSaveUrl()}
              className="ss-btn-secondary w-full h-11 text-xs"
            >
              Save Video Link
            </button>
          </div>
        </div>
      </div>

      {/* Linked Practice Set */}
      {linkedPractice && (
        <div className="ss-card p-4 space-y-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0071E3]/12 text-[#0071E3] flex items-center justify-center shrink-0">
              <FileText size={18} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold truncate">{linkedPractice.title}</div>
              <div className="text-xs text-[var(--text-muted)]">
                Status: {linkedPractice.status} · {linkedPractice.completedQuestions}/{linkedPractice.totalQuestions} done
              </div>
            </div>
          </div>
          {(linkedPractice.pdfId || linkedPractice.pdfUrl) && (
            <button
              type="button"
              onClick={() =>
                openPdfReader(
                  linkedPractice.pdfId || linkedPractice.id,
                  linkedPractice.lastOpenedPage || 1,
                  linkedPractice.id
                )
              }
              className="ss-btn-primary w-full h-11 text-sm"
            >
              Open Practice PDF
            </button>
          )}
        </div>
      )}

      {/* Full-width Timestamp Bookmarks */}
      <div className="ss-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Bookmark size={16} className="text-[#0071E3]" />
          <h3 className="text-sm font-bold">Timestamp Bookmarks</h3>
          <span className="text-xs text-[var(--text-muted)] ml-auto tabular-nums">
            {lectureBookmarks.length}
          </span>
        </div>

        <input
          type="text"
          value={bmTitle}
          onChange={(e) => setBmTitle(e.target.value)}
          placeholder={`Bookmark title at ${formatSeconds(currentSec)}`}
          className="ss-input px-3.5 h-11 text-sm w-full"
        />
        <textarea
          value={bmNotes}
          onChange={(e) => setBmNotes(e.target.value)}
          placeholder="Optional note or formula..."
          rows={2}
          className="ss-input px-3.5 py-2.5 text-sm w-full resize-none"
        />
        <button
          type="button"
          onClick={() => void handleAddBookmark()}
          className="w-full ss-btn-primary h-12 text-sm inline-flex items-center justify-center gap-1.5"
        >
          <Plus size={16} /> Bookmark {formatSeconds(currentSec)}
        </button>

        <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
          {lectureBookmarks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] text-center py-5">
              No bookmarks yet. Capture key concepts or doubts at the current timestamp.
            </p>
          ) : (
            lectureBookmarks.map((bm) => (
              <div
                key={bm.id}
                className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] space-y-1"
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleSeekTo(bm.timestampSeconds || 0)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0071E3] tabular-nums">
                      <Play size={11} /> {formatSeconds(bm.timestampSeconds || 0)}
                    </div>
                    <div className="text-sm font-semibold truncate">{bm.title}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteBookmark(bm.id)}
                    aria-label="Delete bookmark"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#FF3B30]"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                {bm.notes && (
                  <p className="text-xs text-[var(--text-muted)] whitespace-pre-wrap">{bm.notes}</p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
