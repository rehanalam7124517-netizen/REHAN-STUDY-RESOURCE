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
  Maximize,
  Minimize,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Trash2,
  Volume2,
  VolumeX,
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
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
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
      tag.onerror = () => {
        ytApiPromise = null;
        tag.remove();
        resolve();
      };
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
    window.setTimeout(() => {
      window.clearInterval(timer);
      if (!window.YT?.Player) {
        ytApiPromise = null;
      }
      resolve();
    }, 12000);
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
  const playerShellRef = useRef<HTMLDivElement | null>(null);
  const localFileInputRef = useRef<HTMLInputElement | null>(null);
  const sessionStartRef = useRef<number>(Date.now());
  const autoCompletedRef = useRef<string | null>(null);
  const lectureRef = useRef(lecture);
  lectureRef.current = lecture;

  const [urlInput, setUrlInput] = useState(lecture?.youtubeUrl || '');
  const [speed, setSpeed] = useState(
    lecture?.playbackSpeed || snapshot.userSettings?.defaultPlaybackSpeed || 1
  );
  const [currentSec, setCurrentSec] = useState(lecture?.lastWatchedSeconds || 0);
  const [durationSec, setDurationSec] = useState(
    lecture?.durationMinutes ? lecture.durationMinutes * 60 : 0
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [manualTimeInput, setManualTimeInput] = useState(
    formatSeconds(lecture?.lastWatchedSeconds || 0)
  );
  const [playerError, setPlayerError] = useState(false);
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const manualBlobUrlRef = useRef<string | null>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const durationRef = useRef(durationSec);
  durationRef.current = durationSec;
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [bmTitle, setBmTitle] = useState('');
  const [bmNotes, setBmNotes] = useState('');

  useEffect(() => {
    return () => {
      if (manualBlobUrlRef.current) {
        URL.revokeObjectURL(manualBlobUrlRef.current);
        manualBlobUrlRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!lecture) return;
    setUrlInput(lecture.youtubeUrl || '');
    setSpeed(lecture.playbackSpeed || snapshot.userSettings?.defaultPlaybackSpeed || 1);
    const startSec = activeLectureSeekSec ?? lecture.lastWatchedSeconds ?? 0;
    setCurrentSec(startSec);
    setDurationSec(lecture.durationMinutes ? lecture.durationMinutes * 60 : 0);
    setManualTimeInput(formatSeconds(startSec));
    setPlayerError(false);
    setIsPlaying(false);
    autoCompletedRef.current = null;
    sessionStartRef.current = Date.now();
  }, [lecture?.id, activeLectureSeekSec]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Load cached offline video blob from IndexedDB if available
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

  // Automatically mark lecture completed ONLY when video actually ends
  const markAutoCompleted = useCallback(
    async (finalSeconds: number) => {
      const lec = lectureRef.current;
      if (!lec || lec.status === 'COMPLETED' || autoCompletedRef.current === lec.id) return;
      autoCompletedRef.current = lec.id;
      const rounded = Math.max(lec.lastWatchedSeconds, Math.floor(finalSeconds));
      await updateLecture({
        ...lec,
        status: 'COMPLETED',
        actualStudyDate: getTodayStr(),
        lastWatchedSeconds: rounded,
      });
      const elapsedMins = Math.max(1, Math.round((Date.now() - sessionStartRef.current) / 60000));
      await logStudySession({
        date: getTodayStr(),
        subjectId: lec.subjectId,
        chapterId: lec.chapterId,
        lectureId: lec.id,
        durationMinutes: Math.min(240, elapsedMins),
        sessionType: 'LECTURE',
        notes: `Completed ${lec.title}`,
      });
      toast('Lecture khatam — automatically completed!', 'success');
    },
    [toast]
  );

  // Initialize chromeless YouTube IFrame API (all controls owned by StudySync)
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
          controls: 0,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          fs: 0,
          playsinline: 1,
          start: startAt,
          ...(window.location.origin.startsWith('http') ? { origin: window.location.origin } : {}),
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            try {
              e.target.setPlaybackRate(speedRef.current);
              const dur = e.target.getDuration();
              if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
              if (startAt > 0) e.target.seekTo(startAt, true);
              setIsMuted(e.target.isMuted?.() ?? false);
            } catch {
              // ignore
            }
          },
          onStateChange: (e) => {
            if (!window.YT?.PlayerState) return;
            if (e.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              try {
                const dur = e.target.getDuration();
                if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
              } catch {
                // ignore
              }
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              try {
                const sec = e.target.getCurrentTime();
                setCurrentSec(sec);
                setManualTimeInput(formatSeconds(sec));
                void persistProgress(sec);
              } catch {
                // ignore
              }
            } else if (e.data === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              try {
                const dur = e.target.getDuration() || e.target.getCurrentTime();
                setCurrentSec(dur);
                void markAutoCompleted(dur);
              } catch {
                void markAutoCompleted(durationRef.current);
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
            const dur = ytPlayerRef.current.getDuration?.();
            if (Number.isFinite(sec)) setCurrentSec(sec);
            if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
          }
        } catch {
          // ignore
        }
      }, 500);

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

  // Apply speed on HTML5 video
  useEffect(() => {
    if (!htmlVideoRef.current || !activeHtmlSrc) return;
    htmlVideoRef.current.playbackRate = speed;
  }, [speed, activeHtmlSrc]);

  if (!lecture) return null;

  const hasPlayableSource = Boolean(activeHtmlSrc || (ytVideoId && !playerError));

  const togglePlayPause = () => {
    if (activeHtmlSrc && htmlVideoRef.current) {
      if (htmlVideoRef.current.paused) {
        void htmlVideoRef.current.play();
        setIsPlaying(true);
      } else {
        htmlVideoRef.current.pause();
        setIsPlaying(false);
      }
      return;
    }
    if (ytPlayerRef.current) {
      try {
        if (isPlaying) {
          ytPlayerRef.current.pauseVideo();
          setIsPlaying(false);
        } else {
          ytPlayerRef.current.playVideo();
          setIsPlaying(true);
        }
      } catch {
        // ignore
      }
    }
  };

  const handleSeekTo = (sec: number) => {
    const clamped = Math.max(0, durationSec > 0 ? Math.min(durationSec, sec) : sec);
    setCurrentSec(clamped);
    setManualTimeInput(formatSeconds(clamped));
    try {
      if (activeHtmlSrc && htmlVideoRef.current) {
        htmlVideoRef.current.currentTime = clamped;
      } else {
        ytPlayerRef.current?.seekTo(clamped, true);
      }
    } catch {
      toast('Jump manually to ' + formatSeconds(clamped), 'info');
    }
  };

  const handleSkip = (delta: number) => handleSeekTo(currentSec + delta);

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (activeHtmlSrc && htmlVideoRef.current) {
      htmlVideoRef.current.muted = next;
    } else if (ytPlayerRef.current) {
      try {
        if (next) ytPlayerRef.current.mute();
        else ytPlayerRef.current.unMute();
      } catch {
        // ignore
      }
    }
  };

  const toggleFullscreen = () => {
    const el = playerShellRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        void el.requestFullscreen?.()?.catch?.(() => {});
      } else {
        void document.exitFullscreen?.()?.catch?.(() => {});
      }
    } catch {
      // Fullscreen unavailable in this WebView
    }
  };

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
    toast(`Playback speed: ${newSpeed}x`, 'info');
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
    if (manualBlobUrlRef.current) URL.revokeObjectURL(manualBlobUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    manualBlobUrlRef.current = nextUrl;
    setLocalVideoUrl(nextUrl);
    toast(`Saved "${file.name}" for offline playback!`, 'success');
    if (localFileInputRef.current) localFileInputRef.current.value = '';
  };

  const handleDownloadDirectForOffline = async () => {
    if (!lecture.youtubeUrl || extractYouTubeVideoId(lecture.youtubeUrl)) {
      toast(
        'YouTube videos cannot be downloaded inside the app due to YouTube restrictions. Attach a downloaded file to watch 100% offline.',
        'info'
      );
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
      if (manualBlobUrlRef.current) URL.revokeObjectURL(manualBlobUrlRef.current);
      const nextUrl = URL.createObjectURL(blob);
      manualBlobUrlRef.current = nextUrl;
      setLocalVideoUrl(nextUrl);
      toast(`Downloaded ${(blob.size / (1024 * 1024)).toFixed(1)} MB for offline viewing!`, 'success');
    } catch (err) {
      toast(
        `Could not download automatically (${err instanceof Error ? err.message : 'CORS blocked'}). Attach the file from your phone.`,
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
    handleSeekTo(sec);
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

  const handleReopenIncomplete = async () => {
    autoCompletedRef.current = null;
    await updateLecture({
      ...lecture,
      status: 'IN_PROGRESS',
    });
    toast('Lecture reopened as In Progress.', 'info');
  };

  const effectiveDuration = Math.max(durationSec, currentSec, 1);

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

      {/* Top Navigation & Auto-Completion Status */}
      <div className="grid grid-cols-3 gap-2 w-full">
        <button
          type="button"
          onClick={closeLecturePlayer}
          className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1"
        >
          <ArrowLeft size={14} /> Back
        </button>
        <button
          type="button"
          disabled={!prevLecture}
          onClick={() => prevLecture && openLecturePlayer(prevLecture.id)}
          className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1 disabled:opacity-40"
        >
          <ChevronLeft size={14} /> Prev
        </button>
        <button
          type="button"
          disabled={!nextLecture}
          onClick={() => nextLecture && openLecturePlayer(nextLecture.id)}
          className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1 disabled:opacity-40"
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
      <div
        className={`w-full h-8 rounded-full text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 px-3 ${
          lecture.status === 'COMPLETED'
            ? 'bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158]'
            : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-hairline)]'
        }`}
      >
        <CheckCircle2 size={13} />
        {lecture.status === 'COMPLETED' ? 'Completed' : 'Finishes automatically when lecture ends'}
      </div>

      {/* Main Full-width Player Card (100% App-Owned Controls) */}
      <div className="ss-card overflow-hidden w-full">
        <div ref={playerShellRef} className="bg-black w-full">
          {activeHtmlSrc ? (
            <div className="aspect-video w-full bg-black relative" onClick={togglePlayPause}>
              <video
                ref={htmlVideoRef}
                src={activeHtmlSrc}
                controls={false}
                playsInline
                className="w-full h-full object-contain"
                onLoadedMetadata={(e) => {
                  const vid = e.currentTarget;
                  if (Number.isFinite(vid.duration) && vid.duration > 0) {
                    setDurationSec(vid.duration);
                  }
                  const startAt = Math.max(
                    0,
                    Math.floor(activeLectureSeekSec ?? lecture.lastWatchedSeconds ?? 0)
                  );
                  if (startAt > 0 && vid.duration > startAt) {
                    vid.currentTime = startAt;
                  }
                  vid.playbackRate = speed;
                }}
                onTimeUpdate={(e) => {
                  const sec = e.currentTarget.currentTime;
                  if (Number.isFinite(sec)) setCurrentSec(sec);
                }}
                onPlay={() => setIsPlaying(true)}
                onPause={(e) => {
                  setIsPlaying(false);
                  const sec = e.currentTarget.currentTime;
                  setManualTimeInput(formatSeconds(sec));
                  void persistProgress(sec);
                }}
                onEnded={(e) => {
                  setIsPlaying(false);
                  const endSec = e.currentTarget.duration || e.currentTarget.currentTime;
                  setCurrentSec(endSec);
                  void markAutoCompleted(endSec);
                }}
              />
              {!isPlaying && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                  <div className="w-16 h-16 rounded-full bg-white/90 text-[#1D1D1F] flex items-center justify-center shadow-xl">
                    <Play size={28} className="ml-1" />
                  </div>
                </div>
              )}
            </div>
          ) : ytVideoId && !playerError ? (
            <div className="aspect-video w-full bg-black relative overflow-hidden">
              <div
                ref={ytContainerRef}
                className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full pointer-events-none"
              />
              {/* Tap layer so StudySync owns playback controls instead of YouTube chrome */}
              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={isPlaying ? 'Pause lecture' : 'Play lecture'}
                className="absolute inset-0 flex items-center justify-center bg-transparent"
              >
                {!isPlaying && (
                  <div className="w-16 h-16 rounded-full bg-white/90 text-[#1D1D1F] flex items-center justify-center shadow-xl">
                    <Play size={28} className="ml-1" />
                  </div>
                )}
              </button>
            </div>
          ) : (
            <div className="aspect-video w-full bg-black text-white flex flex-col items-center justify-center p-6 text-center gap-3">
              <Play size={36} className="text-[#0A84FF]" />
              <div className="text-base font-bold">
                {playerError
                  ? 'This video restricted embedded playback'
                  : 'Attach an offline video file or add a video link'}
              </div>
              <p className="text-xs text-slate-400">
                {playerError
                  ? 'Attach a downloaded video file from your device to play it directly inside StudySync.'
                  : 'Add an MP4/WebM file from your phone or paste a direct video link below.'}
              </p>
              {ytVideoId && (
                <a
                  href={`https://www.youtube.com/watch?v=${ytVideoId}&t=${Math.floor(currentSec)}s`}
                  target="_blank"
                  rel="noreferrer"
                  className="ss-btn-primary px-5 h-11 text-xs inline-flex items-center gap-1.5"
                >
                  Open Source <ExternalLink size={14} />
                </a>
              )}
            </div>
          )}

          {/* StudySync App-Owned Control Deck */}
          {hasPlayableSource && (
            <div className="px-4 py-3 bg-[#141416] text-white space-y-2.5 border-t border-white/10">
              <div className="flex items-center gap-2.5">
                <span className="text-[11px] font-medium tabular-nums text-white/80 min-w-[44px]">
                  {formatSeconds(currentSec)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={effectiveDuration}
                  step={1}
                  value={Math.min(currentSec, effectiveDuration)}
                  onChange={(e) => handleSeekTo(Number(e.target.value))}
                  aria-label="Seek lecture progress"
                  className="flex-1 accent-[#0A84FF] h-1.5 rounded-full cursor-pointer"
                />
                <span className="text-[11px] font-medium tabular-nums text-white/60 min-w-[44px] text-right">
                  {formatSeconds(effectiveDuration)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition active:scale-90"
                  >
                    {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSkip(-10)}
                    aria-label="Back 10 seconds"
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[10px] font-semibold transition active:scale-90"
                  >
                    <RotateCcw size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={togglePlayPause}
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    className="w-11 h-11 rounded-full bg-[#0A84FF] hover:bg-[#3399FF] text-white flex items-center justify-center shadow-lg transition active:scale-90"
                  >
                    {isPlaying ? <Pause size={19} /> : <Play size={19} className="ml-0.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSkip(10)}
                    aria-label="Forward 10 seconds"
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-[10px] font-semibold transition active:scale-90"
                  >
                    <RotateCw size={16} />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition active:scale-90"
                  >
                    {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 space-y-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span
                className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: subject?.color || '#0071E3' }}
              >
                {subject?.name || 'Subject'}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {chapter?.title || 'Chapter'} · Q#{lecture.queueOrder}
              </span>
              {localVideoUrl && (
                <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#34C759]/15 text-[#248A3D] dark:text-[#30D158] inline-flex items-center gap-1">
                  <HardDrive size={11} /> Offline File
                </span>
              )}
              {lecture.isLivePriority && (
                <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#FF3B30]/15 text-[#FF3B30]">
                  LIVE PRIORITY
                </span>
              )}
            </div>
            <h2 className="text-lg font-semibold tracking-[-0.02em]">{lecture.title}</h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Scheduled: {formatShortDate(lecture.scheduledDate)} · Last saved:{' '}
              <span className="font-semibold tabular-nums">{formatSeconds(currentSec)}</span>
              {lecture.status !== 'COMPLETED' && ' · Finishes automatically when video ends'}
            </p>
          </div>

          {/* Honest YouTube offline notice */}
          {!localVideoUrl && ytVideoId && (
            <div className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)] leading-relaxed">
              YouTube videos cannot be downloaded directly inside the app due to YouTube restrictions. To watch 100% offline with zero YouTube streaming, attach your downloaded video file below.
            </div>
          )}

          {/* Offline Video Save / Attach Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => localFileInputRef.current?.click()}
              className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <HardDrive size={14} /> {localVideoUrl ? 'Replace Offline Video' : 'Attach Offline Video File'}
            </button>
            {isDirectVideoUrl && !localVideoUrl ? (
              <button
                type="button"
                disabled={downloadingOffline}
                onClick={() => void handleDownloadDirectForOffline()}
                className="ss-btn-primary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
              >
                {downloadingOffline ? (
                  <>
                    <Loader2 size={14} className="animate-spin" /> Downloading...
                  </>
                ) : (
                  <>
                    <Download size={14} /> Download for Offline
                  </>
                )}
              </button>
            ) : lecture.status === 'COMPLETED' ? (
              <button
                type="button"
                onClick={() => void handleReopenIncomplete()}
                className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw size={13} /> Mark In Progress Again
              </button>
            ) : null}
          </div>

          {/* Speed Selector */}
          <div className="grid grid-cols-6 gap-1.5">
            {SPEEDS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => void handleSpeedChange(s)}
                className={`h-8 rounded-full text-[11px] font-semibold tabular-nums transition w-full ${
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
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={manualTimeInput}
              onChange={(e) => setManualTimeInput(e.target.value)}
              placeholder="MM:SS"
              className="ss-input w-full h-9 px-3.5 text-xs tabular-nums"
              aria-label="Manual timestamp"
            />
            <button
              type="button"
              onClick={() => void handleManualResumeSave()}
              className="ss-btn-secondary w-full h-9 text-xs inline-flex items-center justify-center gap-1.5"
            >
              <Clock size={13} /> Save / Jump
            </button>
          </div>

          {/* Video Link Edit */}
          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[var(--border-hairline)]">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Direct .mp4 or YouTube URL"
              className="ss-input w-full h-9 px-3.5 text-xs"
            />
            <button
              type="button"
              onClick={() => void handleSaveUrl()}
              className="ss-btn-secondary w-full h-9 text-xs"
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
              <div className="text-sm font-semibold truncate">{linkedPractice.title}</div>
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
          <h3 className="text-sm font-semibold">Timestamp Bookmarks</h3>
          <span className="text-xs text-[var(--text-muted)] ml-auto tabular-nums">
            {lectureBookmarks.length}
          </span>
        </div>

        <input
          type="text"
          value={bmTitle}
          onChange={(e) => setBmTitle(e.target.value)}
          placeholder={`Bookmark title at ${formatSeconds(currentSec)}`}
          className="ss-input px-4 h-9 text-xs w-full"
        />
        <textarea
          value={bmNotes}
          onChange={(e) => setBmNotes(e.target.value)}
          placeholder="Optional note or formula..."
          rows={2}
          className="ss-input px-4 py-2.5 text-xs w-full resize-none"
        />
        <button
          type="button"
          onClick={() => void handleAddBookmark()}
          className="w-full ss-btn-primary h-9 text-xs inline-flex items-center justify-center gap-1.5"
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
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0071E3] tabular-nums">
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
