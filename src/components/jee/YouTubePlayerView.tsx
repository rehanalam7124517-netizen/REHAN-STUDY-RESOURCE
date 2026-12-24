import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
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
          host?: string;
          videoId: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: { ENDED: number; PLAYING: number; PAUSED: number; BUFFERING: number };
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
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i;

function isValidVideoMime(mime?: string | null, urlOrName?: string | null): boolean {
  const normalized = (mime || '').split(';')[0].trim().toLowerCase();
  if (normalized.startsWith('video/')) return true;
  if (!normalized || normalized === 'application/octet-stream') {
    return Boolean(urlOrName && VIDEO_EXT_RE.test(urlOrName));
  }
  return false;
}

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
  const [showFsControls, setShowFsControls] = useState(true);
  const [viewportPortrait, setViewportPortrait] = useState(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );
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
  const [precachePct, setPrecachePct] = useState<number | null>(null);
  const [playerReady, setPlayerReady] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasStartedOnce, setHasStartedOnce] = useState(false);
  const [frameRevealed, setFrameRevealed] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [bmTitle, setBmTitle] = useState('');
  const [bmNotes, setBmNotes] = useState('');
  const fsHideTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const hasStartedOnceRef = useRef(false);

  const clearFsHideTimer = useCallback(() => {
    if (fsHideTimerRef.current !== null) {
      window.clearTimeout(fsHideTimerRef.current);
      fsHideTimerRef.current = null;
    }
  }, []);

  const bumpFsControls = useCallback(() => {
    setShowFsControls(true);
    clearFsHideTimer();
    fsHideTimerRef.current = window.setTimeout(() => {
      setShowFsControls(false);
    }, 3500);
  }, [clearFsHideTimer]);

  const clearRevealTimer = useCallback(() => {
    if (revealTimerRef.current !== null) {
      window.clearTimeout(revealTimerRef.current);
      revealTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearRevealTimer();
      clearFsHideTimer();
      if (manualBlobUrlRef.current) {
        URL.revokeObjectURL(manualBlobUrlRef.current);
        manualBlobUrlRef.current = null;
      }
      try {
        const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
        orient?.unlock?.();
      } catch {
        // ignore
      }
    };
  }, [clearRevealTimer, clearFsHideTimer]);

  useEffect(() => {
    if (!lecture) return;
    clearRevealTimer();
    hasStartedOnceRef.current = false;
    setUrlInput(lecture.youtubeUrl || '');
    setSpeed(lecture.playbackSpeed || snapshot.userSettings?.defaultPlaybackSpeed || 1);
    const startSec = activeLectureSeekSec ?? lecture.lastWatchedSeconds ?? 0;
    setCurrentSec(startSec);
    setDurationSec(lecture.durationMinutes ? lecture.durationMinutes * 60 : 0);
    setManualTimeInput(formatSeconds(startSec));
    setPlayerError(false);
    setIsPlaying(false);
    setPlayerReady(false);
    setIsBuffering(true);
    setHasStartedOnce(false);
    setFrameRevealed(false);
    setIsEnded(false);
    setPrecachePct(null);
    autoCompletedRef.current = null;
    sessionStartRef.current = Date.now();
  }, [lecture?.id, activeLectureSeekSec, clearRevealTimer]);

  useEffect(() => {
    const onResize = () => setViewportPortrait(window.innerHeight > window.innerWidth);
    const onFsChange = () => {
      onResize();
      if (!document.fullscreenElement) {
        // Keep CSS fullscreen only if toggled without native API; otherwise sync exit
        setIsFullscreen((prev) => {
          if (prev) {
            try {
              const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
              orient?.unlock?.();
            } catch {
              // ignore
            }
          }
          return false;
        });
      } else {
        setIsFullscreen(true);
        bumpFsControls();
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [bumpFsControls]);

  useEffect(() => {
    if (!isFullscreen) {
      clearFsHideTimer();
      setShowFsControls(true);
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
        try {
          if (document.fullscreenElement) void document.exitFullscreen?.()?.catch?.(() => {});
          const orient = screen.orientation as ScreenOrientation & { unlock?: () => void };
          orient?.unlock?.();
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    if (isPlaying) bumpFsControls();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      clearFsHideTimer();
    };
  }, [isFullscreen, isPlaying, bumpFsControls, clearFsHideTimer]);

  // Load cached offline video blob from IndexedDB if available and valid
  useEffect(() => {
    if (!lecture?.id) {
      setLocalVideoUrl(null);
      return;
    }
    let objectUrl: string | null = null;
    let cancelled = false;

    void idbGetVideoBlob(lecture.id).then((record) => {
      if (cancelled) return;
      const mime = record?.blob?.type || record?.mimeType || '';
      const validBlob =
        record?.blob &&
        record.blob.size > 0 &&
        isValidVideoMime(mime, record.fileName || lecture.youtubeUrl);
      if (validBlob && record?.blob) {
        objectUrl = URL.createObjectURL(record.blob);
        setPlayerError(false);
        setLocalVideoUrl(objectUrl);
      } else {
        setLocalVideoUrl(null);
      }
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [lecture?.id, lecture?.videoSourceType, lecture?.youtubeUrl]);

  const ytVideoId = lecture ? extractYouTubeVideoId(lecture.youtubeUrl) : null;
  const isDirectVideoUrl =
    Boolean(lecture?.youtubeUrl) &&
    !ytVideoId &&
    (lecture?.videoSourceType === 'DIRECT_URL' ||
      VIDEO_EXT_RE.test(lecture?.youtubeUrl || ''));

  const activeHtmlSrc = localVideoUrl || (isDirectVideoUrl ? lecture?.youtubeUrl : null);

  // Auto pre-cache direct video URLs inside app-internal IndexedDB (not phone storage) before revealing video
  useEffect(() => {
    if (!lecture?.id || !isDirectVideoUrl || localVideoUrl || playerError || !lecture.youtubeUrl) return;
    let cancelled = false;
    setIsBuffering(true);
    setPrecachePct(0);

    const cacheInApp = async () => {
      try {
        const resp = await fetch(lecture.youtubeUrl);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const headerMime = (resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (headerMime && !isValidVideoMime(headerMime, lecture.youtubeUrl)) {
          throw new Error(`Unsupported content type: ${headerMime}`);
        }
        const totalHeader = Number(resp.headers.get('content-length') || 0);
        const reader = resp.body?.getReader();
        if (!reader) {
          const blob = await resp.blob();
          if (cancelled) return;
          if (blob.size === 0 || !isValidVideoMime(blob.type || headerMime, lecture.youtubeUrl)) {
            throw new Error('Response is not a playable video');
          }
          setPrecachePct(100);
          await idbSaveVideoBlob({
            id: lecture.id,
            blob,
            fileName: `${lecture.title}.mp4`,
            mimeType: blob.type || headerMime || 'video/mp4',
            sizeBytes: blob.size,
            storedAt: new Date().toISOString(),
          });
          if (manualBlobUrlRef.current) URL.revokeObjectURL(manualBlobUrlRef.current);
          const nextUrl = URL.createObjectURL(blob);
          manualBlobUrlRef.current = nextUrl;
          setLocalVideoUrl(nextUrl);
          setPrecachePct(null);
          setIsBuffering(false);
          setPlayerReady(true);
          return;
        }
        const chunks: Uint8Array[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (cancelled) return;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            if (totalHeader > 0) {
              setPrecachePct(Math.min(99, Math.round((received / totalHeader) * 100)));
            }
          }
        }
        if (cancelled) return;
        const mimeType = headerMime || 'video/mp4';
        const blob = new Blob(chunks as BlobPart[], { type: mimeType });
        if (blob.size === 0 || !isValidVideoMime(mimeType, lecture.youtubeUrl)) {
          throw new Error('Response is not a playable video');
        }
        await idbSaveVideoBlob({
          id: lecture.id,
          blob,
          fileName: lecture.youtubeUrl.split('/').pop()?.split('?')[0] || `${lecture.title}.mp4`,
          mimeType,
          sizeBytes: blob.size,
          storedAt: new Date().toISOString(),
        });
        if (manualBlobUrlRef.current) URL.revokeObjectURL(manualBlobUrlRef.current);
        const nextUrl = URL.createObjectURL(blob);
        manualBlobUrlRef.current = nextUrl;
        setLocalVideoUrl(nextUrl);
        setPrecachePct(null);
        setIsBuffering(false);
        setPlayerReady(true);
      } catch (err) {
        if (!cancelled) {
          setPrecachePct(null);
          setIsBuffering(false);
          const msg = err instanceof Error ? err.message : '';
          if (msg.includes('Unsupported content type') || msg.includes('not a playable video') || msg.startsWith('HTTP ')) {
            setPlayerError(true);
            setPlayerReady(false);
          } else {
            // CORS-blocked direct URL: let the <video> tag attempt streaming directly (guarded by onError)
            setPlayerReady(true);
          }
        }
      }
    };

    void cacheInApp();
    return () => {
      cancelled = true;
    };
  }, [lecture?.id, lecture?.youtubeUrl, isDirectVideoUrl, localVideoUrl, playerError]);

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
        host: 'https://www.youtube-nocookie.com',
        videoId: ytVideoId,
        playerVars: {
          controls: 0,
          modestbranding: 1,
          rel: 0,
          iv_load_policy: 3,
          fs: 0,
          disablekb: 1,
          playsinline: 1,
          start: startAt,
          ...(window.location.origin.startsWith('http') ? { origin: window.location.origin } : {}),
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            setPlayerReady(true);
            setIsBuffering(false);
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
            if (e.data === window.YT.PlayerState.BUFFERING) {
              clearRevealTimer();
              setFrameRevealed(false);
              setIsBuffering(true);
            } else if (e.data === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              setIsBuffering(false);
              setIsEnded(false);
              const delayMs = hasStartedOnceRef.current ? 900 : 1800;
              hasStartedOnceRef.current = true;
              setHasStartedOnce(true);
              clearRevealTimer();
              revealTimerRef.current = window.setTimeout(() => {
                setFrameRevealed(true);
              }, delayMs);
              try {
                const dur = e.target.getDuration();
                if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
              } catch {
                // ignore
              }
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              clearRevealTimer();
              setFrameRevealed(false);
              setIsPlaying(false);
              setIsBuffering(false);
              try {
                const sec = e.target.getCurrentTime();
                setCurrentSec(sec);
                setManualTimeInput(formatSeconds(sec));
                void persistProgress(sec);
              } catch {
                // ignore
              }
            } else if (e.data === window.YT.PlayerState.ENDED) {
              clearRevealTimer();
              setFrameRevealed(false);
              setIsPlaying(false);
              setIsBuffering(false);
              setIsEnded(true);
              try {
                const dur = e.target.getDuration() || e.target.getCurrentTime();
                setCurrentSec(dur);
                void markAutoCompleted(dur);
              } catch {
                void markAutoCompleted(durationRef.current);
              }
            }
          },
          onError: () => {
            clearRevealTimer();
            setFrameRevealed(false);
            setIsBuffering(false);
            setPlayerError(true);
          },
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

  const hasPlayableSource = Boolean((activeHtmlSrc || ytVideoId) && !playerError);

  const togglePlayPause = () => {
    if (activeHtmlSrc && !playerError && htmlVideoRef.current) {
      const vid = htmlVideoRef.current;
      if (vid.paused) {
        if (!vid.currentSrc && !vid.getAttribute('src')) {
          setIsPlaying(false);
          setIsBuffering(false);
          setPlayerError(true);
          toast('Unable to play this video source. Attach a valid MP4/WebM file.', 'error');
          return;
        }
        setIsBuffering(true);
        const playPromise = vid.play();
        if (playPromise && typeof playPromise.then === 'function') {
          playPromise
            .then(() => {
              setIsPlaying(true);
              setIsBuffering(false);
            })
            .catch(() => {
              setIsPlaying(false);
              setIsBuffering(false);
              setPlayerError(true);
              toast('Unable to play this video source. Attach a valid MP4/WebM file.', 'error');
            });
        } else {
          setIsPlaying(true);
          setIsBuffering(false);
        }
      } else {
        vid.pause();
        setIsPlaying(false);
      }
      return;
    }
    if (ytPlayerRef.current) {
      try {
        if (isPlaying) {
          clearRevealTimer();
          setFrameRevealed(false);
          ytPlayerRef.current.pauseVideo();
          setIsPlaying(false);
        } else {
          if (isEnded) {
            ytPlayerRef.current.seekTo(0, true);
            setCurrentSec(0);
            setIsEnded(false);
          }
          clearRevealTimer();
          setFrameRevealed(false);
          setIsBuffering(true);
          ytPlayerRef.current.playVideo();
        }
      } catch {
        setIsBuffering(false);
      }
    }
  };

  const handleSeekTo = (sec: number) => {
    const clamped = Math.max(0, durationSec > 0 ? Math.min(durationSec, sec) : sec);
    setCurrentSec(clamped);
    setManualTimeInput(formatSeconds(clamped));
    try {
      if (activeHtmlSrc && !playerError && htmlVideoRef.current) {
        htmlVideoRef.current.currentTime = clamped;
      } else {
        clearRevealTimer();
        setFrameRevealed(false);
        if (isPlaying) setIsBuffering(true);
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
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
      unlock?: () => void;
    };

    if (!isFullscreen) {
      setIsFullscreen(true);
      setShowFsControls(true);
      setViewportPortrait(window.innerHeight > window.innerWidth);
      if (el?.requestFullscreen) {
        el.requestFullscreen()
          .then(() => {
            try {
              void orient?.lock?.('landscape')?.catch?.(() => {});
            } catch {
              // CSS rotated landscape fallback handles portrait WebViews automatically
            }
          })
          .catch(() => {
            try {
              void orient?.lock?.('landscape')?.catch?.(() => {});
            } catch {
              // Fallback stays active via CSS fixed fullscreen + landscape rotation
            }
          });
      } else {
        try {
          void orient?.lock?.('landscape')?.catch?.(() => {});
        } catch {
          // Fallback stays active
        }
      }
    } else {
      setIsFullscreen(false);
      clearFsHideTimer();
      try {
        if (document.fullscreenElement) {
          void document.exitFullscreen?.()?.catch?.(() => {});
        }
        orient?.unlock?.();
      } catch {
        // ignore
      }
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
    clearRevealTimer();
    setFrameRevealed(false);
    setPlayerError(false);
    setIsBuffering(true);
    await updateLecture({ ...lecture, youtubeUrl: trimmed, videoSourceType: sourceType });
    toast('Video link saved.', 'success');
  };

  const handleAttachOfflineVideo = async (file: File) => {
    if (!isValidVideoMime(file.type, file.name)) {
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
    setPlayerError(false);
    setIsBuffering(false);
    setPlayerReady(false);
    setLocalVideoUrl(nextUrl);
    toast(`Saved "${file.name}" for offline playback!`, 'success');
    if (localFileInputRef.current) localFileInputRef.current.value = '';
  };

  const handleDownloadDirectForOffline = async () => {
    if (!lecture.youtubeUrl || extractYouTubeVideoId(lecture.youtubeUrl)) {
      toast(
        'This lecture streams inside StudySync without saving to your phone. Attach your own video file for 100% offline playback.',
        'info'
      );
      return;
    }
    setDownloadingOffline(true);
    try {
      const resp = await fetch(lecture.youtubeUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const headerMime = (resp.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      if (headerMime && !isValidVideoMime(headerMime, lecture.youtubeUrl)) {
        throw new Error('Link did not return a playable video file');
      }
      const blob = await resp.blob();
      if (blob.size === 0 || !isValidVideoMime(blob.type || headerMime, lecture.youtubeUrl)) {
        throw new Error('Downloaded file is not a playable video');
      }
      const name = lecture.youtubeUrl.split('/').pop()?.split('?')[0] || `${lecture.title}.mp4`;
      await idbSaveVideoBlob({
        id: lecture.id,
        blob,
        fileName: name,
        mimeType: blob.type || headerMime || 'video/mp4',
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
      setPlayerError(false);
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
            ? 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]'
            : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-hairline)]'
        }`}
      >
        <CheckCircle2 size={13} />
        {lecture.status === 'COMPLETED' ? 'Completed' : 'Finishes automatically when lecture ends'}
      </div>

      {/* Main Full-width Player Card (100% App-Owned Controls) */}
      <div className={isFullscreen ? 'w-full' : 'ss-card overflow-hidden w-full'}>
        <div
          ref={playerShellRef}
          className={
            isFullscreen
              ? 'fixed inset-0 z-[120] bg-black overflow-hidden flex items-center justify-center'
              : 'bg-black w-full'
          }
        >
          {/* Inner stage rotates cleanly to landscape on portrait screens when orientation lock is unavailable */}
          <div
            className={
              isFullscreen
                ? viewportPortrait
                  ? 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 w-[100dvh] h-[100dvw] bg-black flex flex-col overflow-hidden'
                  : 'relative w-full h-full bg-black flex flex-col overflow-hidden'
                : 'w-full'
            }
          >
            {/* Fullscreen Top Header */}
            {isFullscreen && (
              <div
                className={`absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 px-4 pt-3 pb-6 bg-gradient-to-b from-black/85 via-black/45 to-transparent transition-opacity duration-200 ${
                  showFsControls || !isPlaying ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                }`}
              >
                <div className="min-w-0 text-white">
                  <div className="text-sm font-semibold truncate">{lecture.title}</div>
                  <div className="text-[11px] text-white/70 truncate">
                    {subject?.name || 'Subject'} · {chapter?.title || 'Chapter'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Exit fullscreen"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 active:scale-90"
                >
                  <Minimize size={17} />
                </button>
              </div>
            )}

            {/* Video Stage — container-query 16:9 fit keeps 100% of the lecture visible with zero cropping */}
            <div
              className={
                isFullscreen
                  ? 'ss-player-stage flex-1 min-h-0 w-full h-full bg-black flex items-center justify-center relative overflow-hidden'
                  : 'aspect-video w-full bg-[#090D16] relative overflow-hidden'
              }
            >
              {activeHtmlSrc && !playerError ? (
                <div
                  className={isFullscreen ? 'w-full h-full relative flex items-center justify-center' : 'w-full h-full relative'}
                  onClick={() => {
                    if (isFullscreen) {
                      if (showFsControls && isPlaying) {
                        setShowFsControls(false);
                        clearFsHideTimer();
                      } else {
                        bumpFsControls();
                      }
                    } else {
                      togglePlayPause();
                    }
                  }}
                >
                  {precachePct === null && (
                    <video
                      ref={htmlVideoRef}
                      src={activeHtmlSrc}
                      controls={false}
                      playsInline
                      preload="auto"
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
                        setPlayerReady(true);
                        setIsBuffering(false);
                      }}
                      onCanPlay={() => {
                        setPlayerReady(true);
                        setIsBuffering(false);
                      }}
                      onWaiting={() => setIsBuffering(true)}
                      onPlaying={() => {
                        setIsBuffering(false);
                        setIsPlaying(true);
                        setHasStartedOnce(true);
                        setIsEnded(false);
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
                        setIsEnded(true);
                        const endSec = e.currentTarget.duration || e.currentTarget.currentTime;
                        setCurrentSec(endSec);
                        void markAutoCompleted(endSec);
                      }}
                      onError={() => {
                        setIsPlaying(false);
                        setIsBuffering(false);
                        setPlayerReady(false);
                        if (localVideoUrl) {
                          setLocalVideoUrl(null);
                        }
                        setPlayerError(true);
                      }}
                    />
                  )}
                  {precachePct !== null ? (
                    <div className="absolute inset-0 bg-[#090D16] text-white flex flex-col items-center justify-center p-6 text-center gap-3">
                      <div className="relative w-16 h-16 flex items-center justify-center">
                        <svg width={64} height={64} className="-rotate-90">
                          <circle cx={32} cy={32} r={27} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth={4.5} />
                          <circle
                            cx={32}
                            cy={32}
                            r={27}
                            fill="none"
                            stroke="#3B82F6"
                            strokeWidth={4.5}
                            strokeLinecap="round"
                            strokeDasharray={2 * Math.PI * 27}
                            strokeDashoffset={2 * Math.PI * 27 * (1 - Math.max(0.06, precachePct / 100))}
                          />
                        </svg>
                        <span className="absolute text-xs font-bold tabular-nums">{precachePct}%</span>
                      </div>
                      <div className="text-sm font-semibold">Caching lecture in app...</div>
                      <p className="text-[11.5px] text-white/65 max-w-xs">
                        Stored only inside StudySync — nothing saved to your phone gallery.
                      </p>
                    </div>
                  ) : isBuffering ? (
                    <div className="pointer-events-none absolute inset-0 bg-[#090D16]/90 text-white flex flex-col items-center justify-center gap-2.5">
                      <Loader2 size={28} className="animate-spin text-[#60A5FA]" />
                      <span className="text-xs font-medium text-white/80">Preparing video...</span>
                    </div>
                  ) : !isPlaying ? (
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlayPause();
                      }}
                      className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#090D16]/75 backdrop-blur-sm p-5 text-center cursor-pointer"
                    >
                      <div className="w-16 h-16 rounded-full bg-white text-[#1E40AF] flex items-center justify-center shadow-2xl">
                        {isEnded ? <RotateCcw size={26} /> : <Play size={28} className="ml-1" />}
                      </div>
                      <div className="text-white">
                        <div className="text-sm font-semibold line-clamp-1 max-w-sm">{lecture.title}</div>
                        <div className="text-[11.5px] text-white/70 tabular-nums mt-0.5">
                          {isEnded ? 'Lecture finished · Tap to replay' : `Ready · Resume at ${formatSeconds(currentSec)}`}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : ytVideoId && !playerError ? (
                <div
                  className={
                    isFullscreen
                      ? 'ss-fit-16x9 relative bg-[#090D16] overflow-hidden shrink-0'
                      : 'w-full h-full bg-[#090D16] relative overflow-hidden'
                  }
                >
                  {/* Full uncropped 16:9 iframe kept hidden behind StudySync curtain until playback settles */}
                  <div
                    ref={ytContainerRef}
                    className={`w-full h-full [&>iframe]:w-full [&>iframe]:h-full pointer-events-none transition-opacity duration-300 ${
                      frameRevealed ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* StudySync-owned interactive curtain hides startup, pause, buffer, seek, and end overlays */}
                  <button
                    type="button"
                    onClick={() => {
                      if (isFullscreen && isPlaying) {
                        if (showFsControls) {
                          setShowFsControls(false);
                          clearFsHideTimer();
                        } else {
                          bumpFsControls();
                        }
                      } else {
                        togglePlayPause();
                      }
                    }}
                    aria-label={isPlaying ? 'Controls or pause lecture' : 'Play lecture'}
                    className={`absolute inset-0 flex flex-col items-center justify-center p-5 text-center transition-colors ${
                      frameRevealed
                        ? 'bg-transparent'
                        : 'bg-gradient-to-br from-[#0B1224] via-[#0F1B38] to-[#1E1B4B]'
                    }`}
                  >
                    {!playerReady || isBuffering || (isPlaying && !frameRevealed) ? (
                      <div className="flex flex-col items-center gap-3 text-white">
                        <div className="w-16 h-16 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                          <Loader2 size={28} className="animate-spin text-[#60A5FA]" />
                        </div>
                        <div className="space-y-1">
                          <div className="text-sm font-semibold">
                            {!playerReady
                              ? 'Preparing lecture inside StudySync...'
                              : isPlaying
                                ? 'Starting clean playback...'
                                : 'Buffering stream...'}
                          </div>
                          <p className="text-[11.5px] text-white/65">
                            Loads directly inside the app player
                          </p>
                        </div>
                      </div>
                    ) : !isPlaying ? (
                      <div className="flex flex-col items-center gap-3 text-white">
                        <div className="w-16 h-16 rounded-full bg-white text-[#1E40AF] flex items-center justify-center shadow-2xl transition-transform active:scale-95">
                          {isEnded ? <RotateCcw size={26} /> : <Play size={28} className="ml-1" />}
                        </div>
                        <div className="space-y-0.5 max-w-md">
                          <div className="text-[15px] font-semibold line-clamp-1">{lecture.title}</div>
                          <div className="text-xs text-white/75 tabular-nums">
                            {isEnded
                              ? 'Completed · Tap to watch again'
                              : hasStartedOnce
                                ? `Paused at ${formatSeconds(currentSec)} · Tap to resume`
                                : currentSec > 0
                                  ? `Ready · Start at ${formatSeconds(currentSec)}`
                                  : 'Ready to play inside StudySync'}
                          </div>
                        </div>
                      </div>
                    ) : null}
                  </button>
                </div>
              ) : (
                <div className="w-full h-full bg-[#090D16] text-white flex flex-col items-center justify-center p-6 text-center gap-3">
                  <div className="w-14 h-14 rounded-full bg-white/10 flex items-center justify-center">
                    <Play size={26} className="text-[#60A5FA] ml-0.5" />
                  </div>
                  <div className="text-base font-bold">
                    {playerError
                      ? 'This video source could not be played'
                      : 'Attach an offline video file or add a video link'}
                  </div>
                  <p className="text-xs text-slate-300 max-w-sm">
                    {playerError
                      ? 'The linked file is unavailable or unsupported. Attach a valid MP4/WebM video file from your device or paste a working link below.'
                      : 'Add an MP4/WebM file from your phone or paste a lecture video link below.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => localFileInputRef.current?.click()}
                    className="ss-btn-primary px-5 h-10 text-xs inline-flex items-center gap-1.5"
                  >
                    <HardDrive size={14} /> Attach Offline Video
                  </button>
                </div>
              )}
            </div>

            {/* StudySync App-Owned Control Deck (overlaid in fullscreen so 100% of video shows) */}
            {hasPlayableSource && (
              <div
                onClick={() => isFullscreen && bumpFsControls()}
                className={
                  isFullscreen
                    ? `absolute inset-x-0 bottom-0 z-30 px-4 pt-6 pb-3 bg-gradient-to-t from-black/90 via-black/65 to-transparent text-white space-y-2 transition-opacity duration-200 ${
                        showFsControls || !isPlaying ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
                      }`
                    : 'px-4 py-3 bg-[#141416] text-white space-y-2.5 border-t border-white/10'
                }
              >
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
                    onChange={(e) => {
                      handleSeekTo(Number(e.target.value));
                      if (isFullscreen) bumpFsControls();
                    }}
                    aria-label="Seek lecture progress"
                    className="flex-1 accent-[#3B82F6] h-1.5 rounded-full cursor-pointer"
                  />
                  <span className="text-[11px] font-medium tabular-nums text-white/60 min-w-[44px] text-right">
                    {formatSeconds(effectiveDuration)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        toggleMute();
                        if (isFullscreen) bumpFsControls();
                      }}
                      aria-label={isMuted ? 'Unmute' : 'Mute'}
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition active:scale-90"
                    >
                      {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        handleSkip(-10);
                        if (isFullscreen) bumpFsControls();
                      }}
                      aria-label="Back 10 seconds"
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-[10px] font-semibold transition active:scale-90"
                    >
                      <RotateCcw size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        togglePlayPause();
                        if (isFullscreen) bumpFsControls();
                      }}
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      className="w-11 h-11 rounded-full bg-[#3B82F6] hover:bg-[#60A5FA] text-white flex items-center justify-center shadow-lg transition active:scale-90"
                    >
                      {isPlaying ? <Pause size={19} /> : <Play size={19} className="ml-0.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSkip(10);
                        if (isFullscreen) bumpFsControls();
                      }}
                      aria-label="Forward 10 seconds"
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-[10px] font-semibold transition active:scale-90"
                    >
                      <RotateCw size={16} />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter landscape fullscreen'}
                      className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition active:scale-90"
                    >
                      {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1.5">
              <span
                className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: subject?.color || '#1D4ED8' }}
              >
                {subject?.name || 'Subject'}
              </span>
              <span className="text-xs text-[var(--text-muted)]">
                {chapter?.title || 'Chapter'} · Q#{lecture.queueOrder}
              </span>
              {localVideoUrl && (
                <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80] inline-flex items-center gap-1">
                  <HardDrive size={11} /> Offline File
                </span>
              )}
              {lecture.isLivePriority && (
                <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#DC2626]/15 text-[#DC2626]">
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

          {/* App-only playback notice */}
          {!localVideoUrl && ytVideoId && (
            <div className="p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-xs text-[var(--text-muted)] leading-relaxed">
              This lecture plays distraction-free inside StudySync without saving files to your phone. For 100% offline study, attach your own video file below.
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
                    ? 'bg-[#1D4ED8] text-white'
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
              placeholder="Paste lecture video URL"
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
            <div className="w-10 h-10 rounded-xl bg-[#1D4ED8]/12 text-[#1D4ED8] flex items-center justify-center shrink-0">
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
          <Bookmark size={16} className="text-[#1D4ED8]" />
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
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                      <Play size={11} /> {formatSeconds(bm.timestampSeconds || 0)}
                    </div>
                    <div className="text-sm font-semibold truncate">{bm.title}</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteBookmark(bm.id)}
                    aria-label="Delete bookmark"
                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#DC2626]"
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
