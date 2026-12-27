import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Download,
  FileText,
  HardDrive,
  Lightbulb,
  Link2,
  ListVideo,
  Loader2,
  Lock,
  Maximize,
  Minimize,
  Monitor,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Share2,
  Trash2,
  Unlock,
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
import { useLecturesDesktopMode } from '../../hooks/useLecturesDesktopMode';
import { DesktopFitFrame } from './DesktopFitFrame';
import {
  addBookmark,
  deleteBookmark,
  logStudySession,
  updateLecture,
  updateUserSettings,
} from '../../services/jeeStore';
import { sortLectureQueue } from '../../services/backlogEngine';
import { isSafeHttpUrl, publishLectureToShared } from '../../services/sharedLibraryService';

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
  setVolume?: (volume: number) => void;
  getVolume?: () => number;
  unloadModule?: (moduleName: string) => void;
  setOption?: (moduleName: string, optionName: string, value: unknown) => void;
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
    StudyPointNative?: {
      setOrientation?: (mode: 'landscape' | 'portrait' | 'auto') => void;
    };
  }
}

type LockableOrientation = ScreenOrientation & {
  lock?: (orientation: 'landscape' | 'landscape-primary' | 'portrait' | 'any') => Promise<void>;
  unlock?: () => void;
};

type WebkitFullscreenDoc = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

type WebkitFullscreenEl = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

function getFullscreenEl(): Element | null {
  const doc = document as WebkitFullscreenDoc;
  return document.fullscreenElement || doc.webkitFullscreenElement || null;
}

function isPortraitViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const oType = screen.orientation?.type;
  if (oType && oType.startsWith('landscape')) return false;
  return window.innerHeight > window.innerWidth;
}

function lockLandscapeOrientation(): void {
  try {
    window.StudyPointNative?.setOrientation?.('landscape');
  } catch {
    // ignore native bridge error
  }
  try {
    const orient = screen.orientation as LockableOrientation | undefined;
    if (orient?.lock) {
      void orient.lock('landscape').catch(() => {
        try {
          void orient.lock?.('landscape-primary')?.catch?.(() => {});
        } catch {
          // CSS rotate fallback handles browsers/iframes that disallow orientation lock
        }
      });
    }
  } catch {
    // CSS rotate fallback handles it
  }
}

function unlockScreenOrientation(): void {
  try {
    window.StudyPointNative?.setOrientation?.('auto');
  } catch {
    // ignore native bridge error
  }
  try {
    const orient = screen.orientation as LockableOrientation | undefined;
    orient?.unlock?.();
  } catch {
    // ignore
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

interface QueueLectureItem {
  id: string;
  title: string;
  chapterId: string;
  queueOrder: number;
  durationMinutes: number;
  lastWatchedSeconds: number;
  status: string;
  youtubeUrl?: string;
}

interface SubjectQueuePanelProps {
  items: QueueLectureItem[];
  activeLectureId: string;
  subjectName: string;
  subColor: string;
  currentIdx: number;
  chapterTitleById: Map<string, string>;
  failedThumbs: Record<string, boolean>;
  onThumbError: (id: string) => void;
  onSelectLecture: (id: string) => void;
}

const SubjectQueuePanel: React.FC<SubjectQueuePanelProps> = React.memo(
  ({
    items,
    activeLectureId,
    subjectName,
    subColor,
    currentIdx,
    chapterTitleById,
    failedThumbs,
    onThumbError,
    onSelectLecture,
  }) => {
    if (items.length === 0) return null;
    return (
      <div className="ss-card relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none h-[3px] w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
        />
        <div className="px-4 py-3 border-b border-[var(--border-hairline)] flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: `color-mix(in srgb, ${subColor} 14%, transparent)`, color: subColor }}
          >
            <ListVideo size={15} />
          </div>
          <h3 className="text-sm font-semibold truncate">{subjectName} Queue</h3>
          <span className="text-xs text-[var(--text-muted)] ml-auto tabular-nums font-medium">
            {currentIdx >= 0 ? `${currentIdx + 1}/${items.length}` : items.length}
          </span>
        </div>
        <div className="divide-y divide-[var(--border-hairline)] max-h-[560px] overflow-y-auto no-scrollbar">
          {items.map((qLec) => {
            const isActive = qLec.id === activeLectureId;
            const qDone = qLec.status === 'COMPLETED';
            const qYtId = qLec.youtubeUrl ? extractYouTubeVideoId(qLec.youtubeUrl) : null;
            const qThumb =
              qYtId && !failedThumbs[qLec.id]
                ? `https://i.ytimg.com/vi/${qYtId}/mqdefault.jpg`
                : null;
            const qTotal = Math.max(1, (qLec.durationMinutes || 0) * 60);
            const qPct = qDone
              ? 100
              : qLec.lastWatchedSeconds > 0
                ? Math.min(99, Math.max(3, Math.round((qLec.lastWatchedSeconds / qTotal) * 100)))
                : 0;
            const qChapterTitle = chapterTitleById.get(qLec.chapterId);

            return (
              <button
                key={qLec.id}
                type="button"
                onClick={() => onSelectLecture(qLec.id)}
                className={`w-full p-3 px-4 flex items-center gap-3 text-left transition-colors ${
                  isActive
                    ? 'bg-gradient-to-r from-[#2563EB]/12 via-[#4F46E5]/8 to-transparent dark:from-[#3B82F6]/20 dark:via-[#6366F1]/10'
                    : 'hover:bg-[var(--surface-subtle)]/75'
                }`}
              >
                <div
                  className={`relative w-[132px] sm:w-[160px] aspect-video rounded-xl overflow-hidden shrink-0 ${
                    isActive
                      ? 'ring-2 ring-[#2563EB] dark:ring-[#60A5FA] shadow-md'
                      : 'ring-1 ring-black/10 dark:ring-white/10'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${subColor} 0%, color-mix(in srgb, ${subColor} 58%, #0F172A) 100%)`,
                  }}
                >
                  {qThumb ? (
                    <img
                      src={qThumb}
                      alt={qLec.title}
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => onThumbError(qLec.id)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-white/90 text-xs font-bold">
                      Q#{qLec.queueOrder}
                    </div>
                  )}
                  {isActive && (
                    <div className="absolute inset-0 bg-black/32 flex items-center justify-center">
                      <span className="w-8 h-8 rounded-full bg-[#2563EB]/92 border border-white/60 text-white flex items-center justify-center shadow-md">
                        <Play size={13} className="ml-0.5 fill-current" />
                      </span>
                    </div>
                  )}
                  {!isActive && qDone && (
                    <div className="absolute inset-0 bg-black/28 flex items-center justify-center">
                      <span className="w-8 h-8 rounded-full bg-teal-600/90 border border-white/50 text-white flex items-center justify-center shadow-md">
                        <CheckCircle2 size={15} />
                      </span>
                    </div>
                  )}
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-white text-[9.5px] font-semibold leading-none tabular-nums">
                    {qLec.durationMinutes >= 60
                      ? `${Math.floor(qLec.durationMinutes / 60)}h${qLec.durationMinutes % 60 ? `${qLec.durationMinutes % 60}m` : ''}`
                      : `${qLec.durationMinutes}m`}
                  </span>
                  {qPct > 0 && (
                    <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/25">
                      <div
                        className="h-full"
                        style={{
                          width: `${qPct}%`,
                          backgroundColor: qDone ? '#2DD4BF' : '#3B82F6',
                        }}
                      />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div
                    className={`text-[12.5px] font-semibold line-clamp-2 leading-snug ${
                      isActive
                        ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                        : qDone
                          ? 'text-[var(--text-muted)] line-through'
                          : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {qLec.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                    {isActive ? 'Playing now' : qChapterTitle || `Q#${qLec.queueOrder}`}
                    {!isActive && qDone ? ' · Done' : !isActive && qPct > 0 ? ` · ${qPct}%` : ''}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
);
SubjectQueuePanel.displayName = 'SubjectQueuePanel';

export const YouTubePlayerView: React.FC = () => {
  const {
    activeLectureId,
    activeLectureSeekSec,
    closeLecturePlayer,
    openLecturePlayer,
    openPdfReader,
    snapshot,
    toast,
    user,
  } = useApp();

  const { desktopMode, toggleDesktopMode } = useLecturesDesktopMode();
  const [failedQueueThumbs, setFailedQueueThumbs] = useState<Record<string, boolean>>({});
  const handleQueueThumbError = useCallback((id: string) => {
    setFailedQueueThumbs((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
  }, []);
  const chapterTitleById = useMemo(
    () => new Map(snapshot.chapters.map((c) => [c.id, c.title])),
    [snapshot.chapters]
  );
  const lecture = snapshot.lectures.find((l) => l.id === activeLectureId) || null;
  const subject = lecture ? snapshot.subjects.find((s) => s.id === lecture.subjectId) : null;
  const chapter = lecture ? snapshot.chapters.find((c) => c.id === lecture.chapterId) : null;
  const linkedPractice = lecture?.practiceSetId
    ? snapshot.practiceSets.find((p) => p.id === lecture.practiceSetId)
    : snapshot.practiceSets.find((p) => p.lectureId === lecture?.id);

  const lectureSubjectId = lecture?.subjectId;
  const subjectQueue = useMemo(
    () => (lectureSubjectId ? sortLectureQueue(snapshot.lectures.filter((l) => l.subjectId === lectureSubjectId)) : []),
    [lectureSubjectId, snapshot.lectures]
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
  const [volume, setVolume] = useState(100);
  const [isFullscreen, setIsFullscreen] = useState(false);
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
  const volumeRef = useRef(volume);
  volumeRef.current = volume;
  const durationRef = useRef(durationSec);
  durationRef.current = durationSec;
  const [downloadingOffline, setDownloadingOffline] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasStartedOnce, setHasStartedOnce] = useState(false);
  const [frameRevealed, setFrameRevealed] = useState(false);
  const [isEnded, setIsEnded] = useState(false);
  const [bmTitle, setBmTitle] = useState('');
  const [bmNotes, setBmNotes] = useState('');
  const [scrubSec, setScrubSec] = useState<number | null>(null);
  const [skipBadge, setSkipBadge] = useState<{ delta: number; key: number } | null>(null);
  const [doubleTapRipple, setDoubleTapRipple] = useState<{
    side: 'left' | 'right';
    delta: number;
    key: number;
  } | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [rotationMode, setRotationMode] = useState<'auto' | 'cw' | 'ccw' | 'none'>('auto');
  const [cssFallbackReady, setCssFallbackReady] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showRemaining, setShowRemaining] = useState(false);
  const [sharingLecture, setSharingLecture] = useState(false);
  const fsHideTimerRef = useRef<number | null>(null);
  const revealTimerRef = useRef<number | null>(null);
  const skipBadgeTimerRef = useRef<number | null>(null);
  const singleTapTimerRef = useRef<number | null>(null);
  const lastTapRef = useRef<{ time: number; side: 'left' | 'center' | 'right' }>({
    time: 0,
    side: 'center',
  });
  const rippleTimerRef = useRef<number | null>(null);
  const orientRetryTimerRef = useRef<number | null>(null);
  const cssFallbackTimerRef = useRef<number | null>(null);
  const isNativeFsActiveRef = useRef(false);
  const bufferingSafetyTimerRef = useRef<number | null>(null);
  const lastPollSecRef = useRef<number>(-1);
  const pendingSeekDeltaRef = useRef<number>(0);
  const pendingSeekTargetRef = useRef<number | null>(null);
  const isScrubbingRef = useRef<boolean>(false);
  const seekLockUntilRef = useRef<number>(0);
  const hasStartedOnceRef = useRef(false);
  const currentSecRef = useRef(currentSec);
  currentSecRef.current = currentSec;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const isEndedRef = useRef(isEnded);
  isEndedRef.current = isEnded;
  const isLockedRef = useRef(isLocked);
  isLockedRef.current = isLocked;
  const showSpeedMenuRef = useRef(showSpeedMenu);
  showSpeedMenuRef.current = showSpeedMenu;
  const isBufferingRef = useRef(isBuffering);
  isBufferingRef.current = isBuffering;
  const lastPersistedSecRef = useRef<number>(Math.floor(lecture?.lastWatchedSeconds ?? 0));
  const showFsControlsRef = useRef(true);
  const controlsOverlayRef = useRef<HTMLDivElement | null>(null);
  const lockOverlayRef = useRef<HTMLDivElement | null>(null);
  const controlsTopRef = useRef<HTMLDivElement | null>(null);
  const controlsCenterRef = useRef<HTMLDivElement | null>(null);
  const controlsBottomRef = useRef<HTMLDivElement | null>(null);

  const clearBufferingSafetyTimer = useCallback(() => {
    if (bufferingSafetyTimerRef.current !== null) {
      window.clearTimeout(bufferingSafetyTimerRef.current);
      bufferingSafetyTimerRef.current = null;
    }
  }, []);

  const armBufferingSafetyTimer = useCallback(
    (ms = 3500) => {
      clearBufferingSafetyTimer();
      bufferingSafetyTimerRef.current = window.setTimeout(() => {
        setIsBuffering(false);
      }, ms);
    },
    [clearBufferingSafetyTimer]
  );

  const clearFsHideTimer = useCallback(() => {
    if (fsHideTimerRef.current !== null) {
      window.clearTimeout(fsHideTimerRef.current);
      fsHideTimerRef.current = null;
    }
  }, []);

  const applyControlsVisible = useCallback((show: boolean) => {
    showFsControlsRef.current = show;
    const effective = isLockedRef.current
      ? show
      : show || !isPlayingRef.current || isEndedRef.current || showSpeedMenuRef.current;
    const opacity = effective ? '1' : '0';
    const pe = effective ? 'auto' : 'none';

    if (lockOverlayRef.current) {
      lockOverlayRef.current.style.opacity = opacity;
      lockOverlayRef.current.style.pointerEvents = pe;
    }
    if (controlsOverlayRef.current) {
      controlsOverlayRef.current.style.opacity = opacity;
    }
    if (controlsTopRef.current) controlsTopRef.current.style.pointerEvents = pe;
    if (controlsCenterRef.current) controlsCenterRef.current.style.pointerEvents = pe;
    if (controlsBottomRef.current) controlsBottomRef.current.style.pointerEvents = pe;
  }, []);

  const bumpFsControls = useCallback(() => {
    applyControlsVisible(true);
    clearFsHideTimer();
    fsHideTimerRef.current = window.setTimeout(() => {
      if (!isScrubbingRef.current) {
        applyControlsVisible(false);
      }
    }, 3000);
  }, [applyControlsVisible, clearFsHideTimer]);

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
      clearBufferingSafetyTimer();
      if (skipBadgeTimerRef.current !== null) {
        window.clearTimeout(skipBadgeTimerRef.current);
        skipBadgeTimerRef.current = null;
      }
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      if (rippleTimerRef.current !== null) {
        window.clearTimeout(rippleTimerRef.current);
        rippleTimerRef.current = null;
      }
      if (orientRetryTimerRef.current !== null) {
        window.clearTimeout(orientRetryTimerRef.current);
        orientRetryTimerRef.current = null;
      }
      if (cssFallbackTimerRef.current !== null) {
        window.clearTimeout(cssFallbackTimerRef.current);
        cssFallbackTimerRef.current = null;
      }
      if (manualBlobUrlRef.current) {
        URL.revokeObjectURL(manualBlobUrlRef.current);
        manualBlobUrlRef.current = null;
      }
      unlockScreenOrientation();
    };
  }, [clearRevealTimer, clearFsHideTimer, clearBufferingSafetyTimer]);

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
    applyControlsVisible(true);
    setScrubSec(null);
    setSkipBadge(null);
    setDoubleTapRipple(null);
    setIsLocked(false);
    setShowSpeedMenu(false);
    isScrubbingRef.current = false;
    seekLockUntilRef.current = 0;
    pendingSeekDeltaRef.current = 0;
    pendingSeekTargetRef.current = null;
    lastPollSecRef.current = -1;
    lastPersistedSecRef.current = Math.floor(startSec);
    autoCompletedRef.current = null;
    sessionStartRef.current = Date.now();
  }, [lecture?.id, activeLectureSeekSec, clearRevealTimer, applyControlsVisible]);

  useEffect(() => {
    const onResize = () => {
      const portrait = isPortraitViewport();
      setViewportPortrait(portrait);
      if (!portrait) {
        setCssFallbackReady(false);
      }
    };
    const onFsChange = () => {
      onResize();
      const activeFsEl = getFullscreenEl();
      if (!activeFsEl) {
        if (isNativeFsActiveRef.current) {
          isNativeFsActiveRef.current = false;
          if (cssFallbackTimerRef.current !== null) {
            window.clearTimeout(cssFallbackTimerRef.current);
            cssFallbackTimerRef.current = null;
          }
          setIsFullscreen(false);
          setRotationMode('auto');
          setCssFallbackReady(false);
          unlockScreenOrientation();
        }
      } else {
        isNativeFsActiveRef.current = true;
        setIsFullscreen(true);
        lockLandscapeOrientation();
        if (orientRetryTimerRef.current !== null) window.clearTimeout(orientRetryTimerRef.current);
        orientRetryTimerRef.current = window.setTimeout(() => {
          if (isPortraitViewport()) {
            lockLandscapeOrientation();
          }
        }, 120);
        bumpFsControls();
      }
    };
    const orientObj = screen.orientation as ScreenOrientation | undefined;
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    orientObj?.addEventListener?.('change', onResize);
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      orientObj?.removeEventListener?.('change', onResize);
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, [bumpFsControls]);

  useEffect(() => {
    if (!isPlaying) {
      clearFsHideTimer();
      applyControlsVisible(true);
    } else {
      bumpFsControls();
    }
  }, [isPlaying, bumpFsControls, clearFsHideTimer, applyControlsVisible]);

  useEffect(() => {
    applyControlsVisible(showFsControlsRef.current);
  }, [isLocked, isEnded, showSpeedMenu, isFullscreen, playerError, applyControlsVisible]);

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        isNativeFsActiveRef.current = false;
        if (cssFallbackTimerRef.current !== null) {
          window.clearTimeout(cssFallbackTimerRef.current);
          cssFallbackTimerRef.current = null;
        }
        setIsFullscreen(false);
        setRotationMode('auto');
        setCssFallbackReady(false);
        try {
          const doc = document as WebkitFullscreenDoc;
          if (document.fullscreenElement) void document.exitFullscreen?.()?.catch?.(() => {});
          else if (doc.webkitFullscreenElement) void doc.webkitExitFullscreen?.();
        } catch {
          // ignore
        }
        unlockScreenOrientation();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    if (isPlaying) bumpFsControls();
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, isPlaying, bumpFsControls]);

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

  // Stream direct video URLs immediately (supports 10–12h MP4 files with instant byte-range seeking and zero RAM/IndexedDB bloat)
  useEffect(() => {
    if (!lecture?.id || !isDirectVideoUrl || localVideoUrl || playerError || !lecture.youtubeUrl) return;
    setPlayerReady(true);
    setIsBuffering(false);
  }, [lecture?.id, lecture?.youtubeUrl, isDirectVideoUrl, localVideoUrl, playerError]);

  const persistProgress = useCallback(async (seconds: number, playbackSpeed?: number, force = false) => {
    const lec = lectureRef.current;
    if (!lec) return;
    const rounded = Math.max(0, Math.floor(seconds));
    // Skip redundant Firestore + global snapshot writes when progress barely changed
    if (
      !force &&
      playbackSpeed === undefined &&
      Math.abs(rounded - lastPersistedSecRef.current) < 15
    ) {
      return;
    }
    lastPersistedSecRef.current = rounded;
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
    let captionTimer: number | null = null;
    const disableCaptions = (target: YTPlayerInstance | null | undefined) => {
      if (!target) return;
      try {
        target.unloadModule?.('captions');
        target.unloadModule?.('cc');
        target.setOption?.('captions', 'track', {});
        target.setOption?.('cc', 'track', {});
      } catch {
        // ignore if captions module is unavailable
      }
    };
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
          cc_load_policy: 0,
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
            disableCaptions(e.target);
            try {
              e.target.setPlaybackRate(speedRef.current);
              const dur = e.target.getDuration();
              if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
              if (startAt > 0) e.target.seekTo(startAt, true);
              const mutedNow = e.target.isMuted?.() ?? false;
              setIsMuted(mutedNow);
              if (typeof e.target.getVolume === 'function') {
                const ytVol = e.target.getVolume();
                if (Number.isFinite(ytVol)) setVolume(ytVol);
              } else {
                e.target.setVolume?.(volumeRef.current);
              }
            } catch {
              // ignore
            }
          },
          onStateChange: (e) => {
            if (!window.YT?.PlayerState) return;
            if (e.data === window.YT.PlayerState.BUFFERING) {
              // Keep active video visible; auto-clear spinner if YouTube stalls silently
              setIsBuffering(true);
              armBufferingSafetyTimer(4000);
              if (!hasStartedOnceRef.current) {
                clearRevealTimer();
                setFrameRevealed(false);
              }
            } else if (e.data === window.YT.PlayerState.PLAYING) {
              clearBufferingSafetyTimer();
              setIsPlaying(true);
              setIsBuffering(false);
              setIsEnded(false);
              disableCaptions(e.target);
              if (captionTimer) window.clearTimeout(captionTimer);
              captionTimer = window.setTimeout(() => {
                if (!cancelled) disableCaptions(e.target);
              }, 450);
              const alreadyStarted = hasStartedOnceRef.current;
              hasStartedOnceRef.current = true;
              setHasStartedOnce(true);
              clearRevealTimer();
              if (alreadyStarted) {
                setFrameRevealed(true);
              } else {
                revealTimerRef.current = window.setTimeout(() => {
                  setFrameRevealed(true);
                }, 260);
              }
              try {
                const dur = e.target.getDuration();
                if (Number.isFinite(dur) && dur > 0) setDurationSec(dur);
              } catch {
                // ignore
              }
            } else if (e.data === window.YT.PlayerState.PAUSED) {
              clearRevealTimer();
              if (!hasStartedOnceRef.current) {
                setFrameRevealed(false);
              }
              setIsPlaying(false);
              setIsBuffering(false);
              try {
                const sec = e.target.getCurrentTime();
                if (!isScrubbingRef.current && Date.now() >= seekLockUntilRef.current) {
                  setCurrentSec(sec);
                  setManualTimeInput(formatSeconds(sec));
                }
                if (Math.abs(Math.floor(sec) - lastPersistedSecRef.current) >= 2) {
                  void persistProgress(sec, undefined, true);
                }
              } catch {
                // ignore
              }
            } else if (e.data === window.YT.PlayerState.ENDED) {
              clearRevealTimer();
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
            if (Number.isFinite(sec)) {
              // If frames are advancing, immediately clear any stuck seeking/buffering badge
              if (
                isBufferingRef.current &&
                lastPollSecRef.current >= 0 &&
                Math.abs(sec - lastPollSecRef.current) > 0.15
              ) {
                clearBufferingSafetyTimer();
                setIsBuffering(false);
              }
              lastPollSecRef.current = sec;
              if (!isScrubbingRef.current && Date.now() >= seekLockUntilRef.current) {
                pendingSeekTargetRef.current = null;
                const wholeSec = Math.floor(sec);
                if (wholeSec !== Math.floor(currentSecRef.current)) {
                  setCurrentSec(wholeSec);
                }
              }
            }
            if (Number.isFinite(dur) && dur > 0 && Math.abs(dur - durationRef.current) >= 1) {
              setDurationSec(dur);
            }
          }
        } catch {
          // ignore
        }
      }, 1000);

      // Save progress periodically ONLY while actively playing so paused lectures never spam Firestore/re-renders
      saveTimer = window.setInterval(() => {
        if (!isPlayingRef.current) return;
        try {
          if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
            const sec = ytPlayerRef.current.getCurrentTime();
            if (Number.isFinite(sec) && sec > 0) void persistProgress(sec);
          }
        } catch {
          // ignore
        }
      }, 25000);
    });

    return () => {
      cancelled = true;
      if (pollTimer) window.clearInterval(pollTimer);
      if (saveTimer) window.clearInterval(saveTimer);
      if (captionTimer) window.clearTimeout(captionTimer);
      try {
        if (ytPlayerRef.current && typeof ytPlayerRef.current.getCurrentTime === 'function') {
          const sec = ytPlayerRef.current.getCurrentTime();
          if (Number.isFinite(sec) && sec > 0 && Math.abs(Math.floor(sec) - lastPersistedSecRef.current) >= 2) {
            void persistProgress(sec, undefined, true);
          }
        }
        ytPlayerRef.current?.destroy();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
    };
  }, [activeHtmlSrc, ytVideoId, lecture?.id]);

  // Apply speed, volume, and mute on HTML5 video
  useEffect(() => {
    if (!htmlVideoRef.current || !activeHtmlSrc) return;
    htmlVideoRef.current.playbackRate = speed;
    htmlVideoRef.current.volume = Math.max(0, Math.min(1, volume / 100));
    htmlVideoRef.current.muted = isMuted || volume === 0;
  }, [speed, volume, isMuted, activeHtmlSrc]);

  // Keyboard shortcuts for smooth desktop/tablet lecture playback
  const keyboardActionsRef = useRef({
    togglePlayPause: () => {},
    handleSkip: (_delta: number) => {},
    toggleMute: () => {},
    toggleFullscreen: () => {},
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === ' ' || key === 'k') {
        e.preventDefault();
        keyboardActionsRef.current.togglePlayPause();
      } else if (key === 'arrowleft' || key === 'j') {
        e.preventDefault();
        keyboardActionsRef.current.handleSkip(-10);
      } else if (key === 'arrowright' || key === 'l') {
        e.preventDefault();
        keyboardActionsRef.current.handleSkip(10);
      } else if (key === 'm') {
        e.preventDefault();
        keyboardActionsRef.current.toggleMute();
      } else if (key === 'f') {
        e.preventDefault();
        keyboardActionsRef.current.toggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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
          ytPlayerRef.current.pauseVideo();
          setIsPlaying(false);
        } else {
          if (isEnded) {
            ytPlayerRef.current.seekTo(0, true);
            setCurrentSec(0);
            setIsEnded(false);
          }
          clearRevealTimer();
          if (!hasStartedOnceRef.current) {
            setFrameRevealed(false);
          }
          setIsBuffering(true);
          ytPlayerRef.current.playVideo();
        }
      } catch {
        setIsBuffering(false);
      }
    }
  };

  const handleSeekTo = (sec: number) => {
    const clamped = Math.max(0, durationRef.current > 0 ? Math.min(durationRef.current, sec) : sec);
    pendingSeekTargetRef.current = clamped;
    seekLockUntilRef.current = Date.now() + 1800;
    setCurrentSec(clamped);
    setManualTimeInput(formatSeconds(clamped));
    bumpFsControls();
    try {
      if (activeHtmlSrc && !playerError && htmlVideoRef.current) {
        htmlVideoRef.current.currentTime = clamped;
      } else {
        // Immediate seek without blanking video; safety timer keeps spinner from ever sticking
        if (isPlaying) {
          setIsBuffering(true);
          armBufferingSafetyTimer(2500);
        }
        ytPlayerRef.current?.seekTo(clamped, true);
      }
    } catch {
      toast('Jump manually to ' + formatSeconds(clamped), 'info');
    }
  };

  const handleSkip = (delta: number) => {
    const nextDelta = pendingSeekDeltaRef.current + delta;
    pendingSeekDeltaRef.current = nextDelta;
    const base = pendingSeekTargetRef.current ?? currentSecRef.current;
    const target = Math.max(
      0,
      durationRef.current > 0 ? Math.min(durationRef.current, base + delta) : base + delta
    );
    pendingSeekTargetRef.current = target;
    seekLockUntilRef.current = Date.now() + 1800;
    setCurrentSec(target);
    setManualTimeInput(formatSeconds(target));
    setSkipBadge({ delta: nextDelta, key: Date.now() });
    bumpFsControls();

    // Seek immediately with ZERO debounce lag for instant skip response
    try {
      if (activeHtmlSrc && !playerError && htmlVideoRef.current) {
        htmlVideoRef.current.currentTime = target;
      } else if (ytPlayerRef.current) {
        if (isPlaying) {
          setIsBuffering(true);
          armBufferingSafetyTimer(2500);
        }
        ytPlayerRef.current.seekTo(target, true);
      }
    } catch {
      // ignore
    }

    if (skipBadgeTimerRef.current !== null) {
      window.clearTimeout(skipBadgeTimerRef.current);
    }
    skipBadgeTimerRef.current = window.setTimeout(() => {
      pendingSeekDeltaRef.current = 0;
      setSkipBadge(null);
    }, 700);
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    if (!next && volume === 0) {
      setVolume(80);
      if (activeHtmlSrc && htmlVideoRef.current) {
        htmlVideoRef.current.volume = 0.8;
      } else {
        try {
          ytPlayerRef.current?.setVolume?.(80);
        } catch {
          // ignore
        }
      }
    }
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
    bumpFsControls();
  };

  const handleVolumeChange = (nextVol: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextVol)));
    setVolume(clamped);
    const shouldMute = clamped === 0;
    setIsMuted(shouldMute);
    if (activeHtmlSrc && htmlVideoRef.current) {
      htmlVideoRef.current.volume = clamped / 100;
      htmlVideoRef.current.muted = shouldMute;
    } else if (ytPlayerRef.current) {
      try {
        if (shouldMute) {
          ytPlayerRef.current.mute();
        } else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume?.(clamped);
        }
      } catch {
        // ignore
      }
    }
    bumpFsControls();
  };

  const toggleFullscreen = () => {
    const el = playerShellRef.current as WebkitFullscreenEl | null;

    if (!isFullscreen) {
      setIsFullscreen(true);
      setRotationMode('auto');
      setCssFallbackReady(false);
      applyControlsVisible(true);
      setViewportPortrait(isPortraitViewport());
      // Try hardware landscape rotation synchronously inside the user gesture
      lockLandscapeOrientation();
      if (cssFallbackTimerRef.current !== null) window.clearTimeout(cssFallbackTimerRef.current);
      cssFallbackTimerRef.current = window.setTimeout(() => {
        if (isPortraitViewport()) {
          setCssFallbackReady(true);
        }
      }, 360);

      const enterPlainFs = () => {
        try {
          el?.requestFullscreen?.()
            .then(() => {
              isNativeFsActiveRef.current = true;
              lockLandscapeOrientation();
            })
            .catch(() => {
              isNativeFsActiveRef.current = false;
              lockLandscapeOrientation();
              setCssFallbackReady(true);
            });
        } catch {
          isNativeFsActiveRef.current = false;
          lockLandscapeOrientation();
          setCssFallbackReady(true);
        }
      };

      if (el?.requestFullscreen) {
        try {
          el.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions)
            .then(() => {
              isNativeFsActiveRef.current = true;
              lockLandscapeOrientation();
            })
            .catch(() => {
              enterPlainFs();
            });
        } catch {
          enterPlainFs();
        }
      } else if (el?.webkitRequestFullscreen) {
        try {
          const maybePromise = el.webkitRequestFullscreen();
          isNativeFsActiveRef.current = true;
          if (maybePromise && typeof (maybePromise as Promise<void>).then === 'function') {
            void (maybePromise as Promise<void>)
              .then(() => lockLandscapeOrientation())
              .catch(() => {
                isNativeFsActiveRef.current = false;
                lockLandscapeOrientation();
                setCssFallbackReady(true);
              });
          } else {
            lockLandscapeOrientation();
          }
        } catch {
          isNativeFsActiveRef.current = false;
          lockLandscapeOrientation();
          setCssFallbackReady(true);
        }
      } else {
        isNativeFsActiveRef.current = false;
        lockLandscapeOrientation();
        setCssFallbackReady(true);
      }
    } else {
      isNativeFsActiveRef.current = false;
      if (cssFallbackTimerRef.current !== null) {
        window.clearTimeout(cssFallbackTimerRef.current);
        cssFallbackTimerRef.current = null;
      }
      setIsFullscreen(false);
      setRotationMode('auto');
      setCssFallbackReady(false);
      clearFsHideTimer();
      try {
        const doc = document as WebkitFullscreenDoc;
        if (document.fullscreenElement) {
          void document.exitFullscreen?.()?.catch?.(() => {});
        } else if (doc.webkitFullscreenElement) {
          void doc.webkitExitFullscreen?.();
        }
      } catch {
        // ignore
      }
      unlockScreenOrientation();
    }
  };

  const toggleManualOrientation = () => {
    const nextMode: 'cw' | 'ccw' | 'none' =
      rotationMode === 'auto'
        ? viewportPortrait
          ? 'ccw'
          : 'none'
        : rotationMode === 'cw'
          ? 'ccw'
          : rotationMode === 'ccw'
            ? 'none'
            : 'cw';
    setRotationMode(nextMode);
    if (nextMode === 'none') {
      unlockScreenOrientation();
      try {
        window.StudyPointNative?.setOrientation?.('portrait');
      } catch {
        // ignore
      }
      toast('Portrait mode', 'info');
    } else {
      setCssFallbackReady(true);
      lockLandscapeOrientation();
      toast(nextMode === 'cw' ? 'Landscape (right)' : 'Landscape (left)', 'info');
    }
    bumpFsControls();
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

  keyboardActionsRef.current = {
    togglePlayPause,
    handleSkip,
    toggleMute,
    toggleFullscreen,
  };

  const handleSaveUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    if (!isSafeHttpUrl(trimmed)) {
      toast('Only http:// or https:// video links are allowed.', 'error');
      return;
    }
    const ytId = extractYouTubeVideoId(trimmed);
    const sourceType: 'YOUTUBE' | 'DIRECT_URL' = ytId ? 'YOUTUBE' : 'DIRECT_URL';
    clearRevealTimer();
    hasStartedOnceRef.current = false;
    setHasStartedOnce(false);
    setFrameRevealed(false);
    setPlayerError(false);
    setIsBuffering(true);
    await updateLecture({ ...lecture, youtubeUrl: trimmed, videoSourceType: sourceType });
    toast('Video link saved.', 'success');
  };

  const handleShareLecture = async () => {
    if (!lecture.youtubeUrl || !isSafeHttpUrl(lecture.youtubeUrl)) {
      toast('Add a YouTube or direct http(s) link first to share with all users.', 'info');
      return;
    }
    setSharingLecture(true);
    try {
      await publishLectureToShared(lecture, chapter?.title);
      toast('Shared with all users in Shared Library!', 'success');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not share lecture.', 'error');
    } finally {
      setSharingLecture(false);
    }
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
    await persistProgress(sec, speed, true);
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
  const displayedSec = scrubSec ?? currentSec;
  const progressPct = Math.min(100, Math.max(0, (displayedSec / effectiveDuration) * 100));
  const remainingSec = Math.max(0, effectiveDuration - displayedSec);
  const watchedPct = Math.min(100, Math.max(0, Math.round((currentSec / effectiveDuration) * 100)));
  const subColor = subject?.color || '#2563EB';
  const ytThumbUrl = ytVideoId ? `https://img.youtube.com/vi/${ytVideoId}/hqdefault.jpg` : null;
  const pipSupported =
    typeof document !== 'undefined' &&
    Boolean((document as Document & { pictureInPictureEnabled?: boolean }).pictureInPictureEnabled) &&
    Boolean(activeHtmlSrc && !playerError);

  const nearbyScrubBookmark =
    scrubSec !== null
      ? lectureBookmarks.find((bm) => Math.abs((bm.timestampSeconds || 0) - scrubSec) <= 45)
      : undefined;

  const formatSkipDelta = (delta: number) => {
    const sign = delta >= 0 ? '+' : '-';
    const abs = Math.abs(delta);
    if (abs >= 60 && abs % 60 === 0) return `${sign}${abs / 60}m`;
    if (abs >= 60) return `${sign}${Math.floor(abs / 60)}m ${abs % 60}s`;
    return `${sign}${abs}s`;
  };

  const activeCssRotate: 'cw' | 'ccw' | null = !isFullscreen
    ? null
    : rotationMode === 'none'
      ? null
      : rotationMode === 'cw'
        ? viewportPortrait
          ? 'cw'
          : null
        : rotationMode === 'ccw'
          ? viewportPortrait
            ? 'ccw'
            : null
          : viewportPortrait && cssFallbackReady
            ? 'cw'
            : null;

  const handleStageTap = (clientX: number, clientY: number, rect: DOMRect) => {
    if (isLocked) {
      bumpFsControls();
      return;
    }
    if (showSpeedMenu) {
      setShowSpeedMenu(false);
      bumpFsControls();
      return;
    }
    // Map touch coordinate accurately for clockwise (rotate-90) or counter-clockwise (-rotate-90) CSS fallback
    const relX =
      activeCssRotate === 'cw'
        ? rect.height > 0
          ? (clientY - rect.top) / rect.height
          : 0.5
        : activeCssRotate === 'ccw'
          ? rect.height > 0
            ? 1 - (clientY - rect.top) / rect.height
            : 0.5
          : rect.width > 0
            ? (clientX - rect.left) / rect.width
            : 0.5;
    const side: 'left' | 'center' | 'right' = relX < 0.34 ? 'left' : relX > 0.66 ? 'right' : 'center';
    const now = Date.now();
    const isDouble =
      (side === 'left' || side === 'right') &&
      lastTapRef.current.side === side &&
      now - lastTapRef.current.time < 290;

    if (isDouble) {
      if (singleTapTimerRef.current !== null) {
        window.clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = { time: now, side };
      const delta = side === 'left' ? -10 : 10;
      const nextRippleDelta =
        doubleTapRipple && doubleTapRipple.side === side ? doubleTapRipple.delta + delta : delta;
      handleSkip(delta);
      setDoubleTapRipple({ side, delta: nextRippleDelta, key: now });
      if (rippleTimerRef.current !== null) window.clearTimeout(rippleTimerRef.current);
      rippleTimerRef.current = window.setTimeout(() => setDoubleTapRipple(null), 650);
      return;
    }

    lastTapRef.current = { time: now, side };
    if (singleTapTimerRef.current !== null) {
      window.clearTimeout(singleTapTimerRef.current);
      singleTapTimerRef.current = null;
    }

    // Show hidden controls INSTANTLY (0ms delay, zero React re-render)
    if (!showFsControlsRef.current) {
      bumpFsControls();
      return;
    }

    // When visible & playing, hide immediately on center tap; brief delay on left/right only for double-tap skip
    singleTapTimerRef.current = window.setTimeout(() => {
      singleTapTimerRef.current = null;
      if (isPlayingRef.current && showFsControlsRef.current) {
        applyControlsVisible(false);
        clearFsHideTimer();
      } else {
        bumpFsControls();
      }
    }, side === 'center' ? 0 : 200);
  };

  const togglePiP = async () => {
    const vid = htmlVideoRef.current as
      | (HTMLVideoElement & { requestPictureInPicture?: () => Promise<unknown> })
      | null;
    if (!vid) return;
    try {
      const doc = document as Document & {
        pictureInPictureElement?: Element | null;
        exitPictureInPicture?: () => Promise<void>;
      };
      if (doc.pictureInPictureElement) {
        await doc.exitPictureInPicture?.();
      } else if (typeof vid.requestPictureInPicture === 'function') {
        await vid.requestPictureInPicture();
      }
      bumpFsControls();
    } catch {
      toast('Floating mini-player is not supported on this browser.', 'info');
    }
  };

  const isWideDesktop = desktopMode && !isFullscreen;

  return (
    <div
      className={
        isFullscreen
          ? 'w-full'
          : '-mx-1 sm:-mx-1.5 lg:-mx-2.5 px-1 sm:px-1.5 lg:px-2.5'
      }
    >
      <div className={isFullscreen ? 'w-full' : 'w-full space-y-3.5'}>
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

        {/* Top Desktop Navigation Bar */}
        <div className="flex items-center gap-2 w-full">
          <button
            type="button"
            onClick={closeLecturePlayer}
            className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center justify-center gap-1 shrink-0 whitespace-nowrap"
          >
            <ArrowLeft size={14} /> <span>Back</span>
          </button>
          <button
            type="button"
            disabled={!prevLecture}
            onClick={() => prevLecture && openLecturePlayer(prevLecture.id)}
            className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center justify-center gap-1 disabled:opacity-40 shrink-0 whitespace-nowrap"
          >
            <ChevronLeft size={14} /> <span>Prev</span>
          </button>
          <button
            type="button"
            disabled={!nextLecture}
            onClick={() => nextLecture && openLecturePlayer(nextLecture.id)}
            className="ss-btn-secondary h-9 px-3 text-xs inline-flex items-center justify-center gap-1 disabled:opacity-40 shrink-0 whitespace-nowrap"
          >
            <span>Next</span> <ChevronRight size={14} />
          </button>

          <div
            className={`hidden sm:inline-flex flex-1 min-w-0 h-9 rounded-full text-[11px] font-semibold items-center justify-center gap-1.5 px-3 truncate ${
              lecture.status === 'COMPLETED'
                ? 'bg-[#16A34A]/15 text-[#15803D] dark:text-[#4ADE80]'
                : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-hairline)]'
            }`}
          >
            <CheckCircle2 size={13} className="shrink-0" />
            <span className="truncate">
              {lecture.status === 'COMPLETED' ? 'Completed' : 'Finishes automatically when lecture ends'}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleDesktopMode}
            title={desktopMode ? 'Switch back to responsive view' : 'Expand player section to Desktop Mode layout'}
            className={`lg:hidden ml-auto h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition border ${
              desktopMode
                ? 'ss-active-pill border-transparent'
                : 'bg-[var(--surface-card)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:bg-[var(--surface-subtle)] shadow-sm'
            }`}
          >
            <Monitor size={14} />
            <span>{desktopMode ? 'Desktop On' : 'Desktop'}</span>
          </button>
        </div>

        {/* DesktopFitFrame scales the full-wide desktop theatre view cleanly inside mobile screen width (unwrapped during fullscreen) */}
        <DesktopFitFrame active={isWideDesktop} virtualWidth={960}>
          {/* Single full-wide vertical column: Video -> Details -> Practice -> Bookmarks -> Subject Queue */}
          <div className={isFullscreen ? 'w-full' : 'w-full space-y-4'}>
          {/* FULL-WIDE PRIMARY COLUMN: Video Box + Details + Linked Practice */}
          <div className={isFullscreen ? 'w-full' : 'min-w-0 w-full space-y-4'}>
            {/* Lecture Video Box — glowing full-wide rounded theatre frame */}
            <div
              className={
                isFullscreen
                  ? 'w-full'
                  : 'ss-theater-frame rounded-xl sm:rounded-2xl overflow-hidden'
              }
            >
              {!isFullscreen && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none h-[3px] w-full bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
                />
              )}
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
                      ? activeCssRotate === 'cw'
                        ? 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rotate-90 w-[100dvh] h-[100dvw] bg-black flex flex-col overflow-hidden'
                        : activeCssRotate === 'ccw'
                          ? 'fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 w-[100dvh] h-[100dvw] bg-black flex flex-col overflow-hidden'
                          : 'relative w-full h-full bg-black flex flex-col overflow-hidden'
                      : 'w-full'
                  }
                >
                  {/* Video Stage — all controls float translucently directly on top of the video */}
                  <div
                    onPointerMove={(e) => {
                      if (e.pointerType === 'mouse' && isPlayingRef.current) {
                        bumpFsControls();
                      }
                    }}
                    className={
                      isFullscreen
                        ? 'ss-player-stage flex-1 min-h-0 w-full h-full bg-black flex items-center justify-center relative overflow-hidden touch-manipulation'
                        : 'aspect-video w-full lg:max-h-[calc(100dvh-118px)] bg-[#090D16] flex items-center justify-center relative overflow-hidden touch-manipulation'
                    }
                  >
              {activeHtmlSrc && !playerError ? (
                <div
                  className={isFullscreen ? 'w-full h-full relative flex items-center justify-center touch-manipulation' : 'w-full h-full relative touch-manipulation'}
                  onClick={(e) => handleStageTap(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())}
                >
                  <video
                    ref={htmlVideoRef}
                    src={activeHtmlSrc}
                    controls={false}
                    playsInline
                    preload="metadata"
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
                      vid.volume = Math.max(0, Math.min(1, volume / 100));
                      vid.muted = isMuted || volume === 0;
                      setPlayerReady(true);
                      setIsBuffering(false);
                    }}
                    onCanPlay={() => {
                      clearBufferingSafetyTimer();
                      setPlayerReady(true);
                      setIsBuffering(false);
                    }}
                    onWaiting={() => {
                      setIsBuffering(true);
                      armBufferingSafetyTimer(3000);
                    }}
                    onPlaying={() => {
                      clearBufferingSafetyTimer();
                      setIsBuffering(false);
                      setIsPlaying(true);
                      setHasStartedOnce(true);
                      setIsEnded(false);
                    }}
                    onTimeUpdate={(e) => {
                      const sec = e.currentTarget.currentTime;
                      if (Number.isFinite(sec) && !isScrubbingRef.current && Date.now() >= seekLockUntilRef.current) {
                        pendingSeekTargetRef.current = null;
                        const wholeSec = Math.floor(sec);
                        if (wholeSec !== Math.floor(currentSecRef.current)) {
                          setCurrentSec(wholeSec);
                        }
                      }
                    }}
                    onPlay={() => setIsPlaying(true)}
                    onPause={(e) => {
                      setIsPlaying(false);
                      const sec = e.currentTarget.currentTime;
                      setManualTimeInput(formatSeconds(sec));
                      if (Math.abs(Math.floor(sec) - lastPersistedSecRef.current) >= 2) {
                        void persistProgress(sec, undefined, true);
                      }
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

                  {/* Light subtle veil when paused so students can still read formulas on the board */}
                  {!isPlaying && hasStartedOnce && (
                    <div className="pointer-events-none absolute inset-0 bg-black/25 transition-opacity duration-200" />
                  )}

                  {isBuffering && !hasStartedOnce && (
                    <div className="pointer-events-none absolute inset-0 bg-[#090D16]/75 text-white flex flex-col items-center justify-center gap-2">
                      <Loader2 size={26} className="animate-spin text-[#60A5FA]" />
                      <span className="text-xs font-medium text-white/85">Loading stream...</span>
                    </div>
                  )}

                  {isBuffering && hasStartedOnce && (
                    <div className="pointer-events-none absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/62 border border-white/15 text-white text-[10.5px] font-medium shadow-md">
                      <Loader2 size={12} className="animate-spin text-[#60A5FA]" />
                      <span>Buffering...</span>
                    </div>
                  )}
                </div>
              ) : ytVideoId && !playerError ? (
                <div
                  className={
                    isFullscreen
                      ? 'ss-fit-16x9 relative bg-[#090D16] overflow-hidden shrink-0'
                      : 'w-full h-full lg:w-auto lg:max-w-full lg:aspect-video relative bg-[#090D16] overflow-hidden shrink-0'
                  }
                >
                  {/* Uncropped 16:9 iframe stays visible once playback starts */}
                  <div
                    ref={ytContainerRef}
                    className={`w-full h-full [&>iframe]:w-full [&>iframe]:h-full pointer-events-none transition-opacity duration-200 ${
                      frameRevealed || hasStartedOnce ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  {/* Crisp YouTube HD thumbnail poster before first play */}
                  {!hasStartedOnce && !frameRevealed && ytThumbUrl && (
                    <img
                      src={ytThumbUrl}
                      alt={lecture.title}
                      decoding="async"
                      className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-55 scale-[1.02]"
                    />
                  )}

                  {/* Full-stage tap shield toggles translucent controls while playing; covers YT pause cards when paused */}
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label={isPlaying ? 'Show or hide player controls' : 'Show player controls'}
                    onClick={(e) => handleStageTap(e.clientX, e.clientY, e.currentTarget.getBoundingClientRect())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        togglePlayPause();
                      }
                    }}
                    className={`absolute inset-0 touch-manipulation ${
                      frameRevealed || hasStartedOnce
                        ? !isPlaying
                          ? 'bg-[#090D16]/88'
                          : 'bg-transparent'
                        : 'bg-gradient-to-br from-[#0B1224]/82 via-[#0F1B38]/76 to-[#1E1B4B]/86'
                    }`}
                  />

                  {/* Non-intrusive top-left buffering pill — never blocks teacher's face */}
                  {hasStartedOnce && isPlaying && isBuffering && (
                    <div className="pointer-events-none absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/62 border border-white/15 text-white text-[10.5px] font-medium shadow-md">
                      <Loader2 size={12} className="animate-spin text-[#60A5FA]" />
                      <span>Buffering...</span>
                    </div>
                  )}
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

              {/* Double-tap Left / Right Translucent Ripple Skip Overlay */}
              {doubleTapRipple && (
                <div
                  key={doubleTapRipple.key}
                  className={`ss-skip-ripple pointer-events-none absolute inset-y-0 z-40 w-[38%] flex flex-col items-center justify-center gap-1 text-white bg-white/18 ${
                    doubleTapRipple.side === 'left'
                      ? 'left-0 rounded-r-[999px]'
                      : 'right-0 rounded-l-[999px]'
                  }`}
                >
                  {doubleTapRipple.side === 'left' ? (
                    <ChevronsLeft size={26} className="drop-shadow" />
                  ) : (
                    <ChevronsRight size={26} className="drop-shadow" />
                  )}
                  <span className="text-xs font-bold tabular-nums drop-shadow">
                    {formatSkipDelta(doubleTapRipple.delta)}
                  </span>
                </div>
              )}

              {/* Instant skip feedback badge (for button/keyboard skips) */}
              {skipBadge && !doubleTapRipple && (
                <div
                  key={skipBadge.key}
                  className={`pointer-events-none absolute top-1/2 -translate-y-1/2 z-40 px-3.5 py-1.5 rounded-full bg-black/68 border border-white/25 text-white text-xs font-bold tabular-nums shadow-lg ${
                    skipBadge.delta >= 0 ? 'right-4' : 'left-4'
                  }`}
                >
                  {formatSkipDelta(skipBadge.delta)}
                </div>
              )}

              {/* Screen-locked tiny translucent unlock pill — permanent GPU compositor layer */}
              {hasPlayableSource && isLocked && (
                <div
                  ref={lockOverlayRef}
                  style={{ opacity: showFsControlsRef.current ? 1 : 0, pointerEvents: showFsControlsRef.current ? 'auto' : 'none' }}
                  className="absolute inset-0 z-40 flex items-start justify-end p-3 transition-opacity duration-150 will-change-[opacity] [transform:translateZ(0)]"
                  onClick={() => bumpFsControls()}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsLocked(false);
                      bumpFsControls();
                    }}
                    className="h-8 px-3 rounded-full bg-black/68 hover:bg-black/82 border border-white/25 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-md active:scale-95"
                  >
                    <Unlock size={13} /> Unlock
                  </button>
                </div>
              )}

              {/* Zero-re-render GPU Translucent Dark Glass Controls Overlay directly ON the video */}
              {hasPlayableSource && !isLocked && (
                <div
                  ref={controlsOverlayRef}
                  style={{ opacity: showFsControlsRef.current || !isPlaying || isEnded || showSpeedMenu ? 1 : 0 }}
                  className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between transition-opacity duration-150 will-change-[opacity] [transform:translateZ(0)]"
                >
                  {/* Top floating translucent edge */}
                  <div
                    ref={controlsTopRef}
                    style={{ pointerEvents: showFsControlsRef.current || !isPlaying || isEnded || showSpeedMenu ? 'auto' : 'none' }}
                    className={`flex items-center justify-between gap-2 pb-4 bg-gradient-to-b from-black/70 to-transparent ${
                      isFullscreen
                        ? 'pt-[max(env(safe-area-inset-top,0px),18px)] pl-[max(env(safe-area-inset-left,0px),14px)] pr-[max(env(safe-area-inset-right,0px),14px)]'
                        : 'px-2.5 sm:px-3 pt-2.5'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-1.5">
                      {isFullscreen && (
                        <div className="min-w-0 px-2.5 py-1 rounded-full bg-black/52 border border-white/15 text-white max-w-[52vw]">
                          <div className="text-[11px] font-semibold truncate">{lecture.title}</div>
                        </div>
                      )}
                      {isFullscreen && prevLecture && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLecturePlayer(prevLecture.id);
                          }}
                          aria-label="Previous lecture"
                          className="w-7 h-7 rounded-full bg-black/52 hover:bg-black/72 border border-white/20 text-white flex items-center justify-center shrink-0 active:scale-90"
                        >
                          <ChevronLeft size={14} />
                        </button>
                      )}
                      {isFullscreen && nextLecture && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openLecturePlayer(nextLecture.id);
                          }}
                          aria-label="Next lecture"
                          className="w-7 h-7 rounded-full bg-black/52 hover:bg-black/72 border border-white/20 text-white flex items-center justify-center shrink-0 active:scale-90"
                        >
                          <ChevronRight size={14} />
                        </button>
                      )}
                    </div>

                    <div className="relative flex items-center gap-1.5 shrink-0">
                      {/* Speed Picker Pill */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowSpeedMenu((prev) => !prev);
                          bumpFsControls();
                        }}
                        aria-label="Select playback speed"
                        className="h-7 px-2.5 rounded-full bg-black/52 hover:bg-black/72 border border-white/20 text-white text-[10.5px] font-semibold tabular-nums transition-colors active:scale-95"
                      >
                        {speed}x
                      </button>

                      {/* Floating Speed Popover */}
                      {showSpeedMenu && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="absolute right-0 top-9 z-50 p-1 rounded-2xl bg-[#0B1220]/94 border border-white/20 shadow-xl flex items-center gap-0.5"
                        >
                          {SPEEDS.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                void handleSpeedChange(s);
                                setShowSpeedMenu(false);
                                bumpFsControls();
                              }}
                              className={`h-7 px-2 rounded-xl text-[10.5px] font-semibold tabular-nums transition-colors ${
                                speed === s
                                  ? 'bg-[#3B82F6] text-white shadow'
                                  : 'text-white/85 hover:bg-white/15'
                              }`}
                            >
                              {s}x
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Picture-in-Picture (for direct MP4 / offline videos) */}
                      {pipSupported && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void togglePiP();
                          }}
                          aria-label="Floating mini player"
                          className="w-7 h-7 rounded-full bg-black/52 hover:bg-black/72 border border-white/20 text-white flex items-center justify-center transition-colors active:scale-90"
                        >
                          <PictureInPicture2 size={13} />
                        </button>
                      )}

                      {/* Touch Lock */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowSpeedMenu(false);
                          setIsLocked(true);
                          bumpFsControls();
                        }}
                        aria-label="Lock player controls"
                        className="w-7 h-7 rounded-full bg-black/52 hover:bg-black/72 border border-white/20 text-white flex items-center justify-center transition-colors active:scale-90"
                      >
                        <Lock size={12.5} />
                      </button>

                      {isFullscreen && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleManualOrientation();
                          }}
                          aria-label="Rotate screen orientation"
                          title={
                            rotationMode === 'none'
                              ? 'Switch to landscape (right)'
                              : rotationMode === 'ccw'
                                ? 'Switch to portrait'
                                : 'Flip landscape / portrait'
                          }
                          className="w-7 h-7 rounded-full bg-black/52 hover:bg-black/72 border border-white/20 text-white flex items-center justify-center transition-colors active:scale-90"
                        >
                          <RotateCw size={12.5} />
                        </button>
                      )}

                      {isFullscreen && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFullscreen();
                          }}
                          aria-label="Exit fullscreen"
                          className="w-7 h-7 rounded-full bg-black/52 hover:bg-black/72 border border-white/20 text-white flex items-center justify-center transition-colors active:scale-90"
                        >
                          <Minimize size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Center floating translucent Back / Play-Pause / Forward transport */}
                  <div className="flex flex-col items-center justify-center gap-2 px-4">
                    {!activeHtmlSrc && ytVideoId && (!playerReady || (isBuffering && !hasStartedOnce) || (isPlaying && !frameRevealed && !hasStartedOnce)) ? (
                      <div className="flex flex-col items-center gap-2 text-white">
                        <div className="w-12 h-12 rounded-full bg-black/58 border border-white/25 flex items-center justify-center shadow-lg">
                          <Loader2 size={22} className="animate-spin text-[#60A5FA]" />
                        </div>
                        <span className="text-[11px] font-medium px-3 py-0.5 rounded-full bg-black/55 border border-white/15">
                          {!playerReady ? 'Preparing player...' : 'Starting stream...'}
                        </span>
                      </div>
                    ) : (
                      <div
                        ref={controlsCenterRef}
                        style={{ pointerEvents: showFsControlsRef.current || !isPlaying || isEnded || showSpeedMenu ? 'auto' : 'none' }}
                        className="flex items-center justify-center gap-5 sm:gap-7"
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSkip(-10);
                          }}
                          aria-label="Back 10 seconds"
                          className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/52 hover:bg-black/72 border border-white/25 text-white flex items-center justify-center shadow-md transition-transform active:scale-90"
                        >
                          <RotateCcw size={18} />
                          <span className="pointer-events-none absolute text-[7px] font-bold mt-[1px]">10</span>
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePlayPause();
                            bumpFsControls();
                          }}
                          aria-label={isPlaying ? 'Pause' : isEnded ? 'Replay' : 'Play'}
                          className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full border text-white flex items-center justify-center shadow-lg transition-transform active:scale-90 ${
                            isPlaying
                              ? 'bg-black/56 hover:bg-black/74 border-white/30'
                              : 'bg-[#2563EB]/90 hover:bg-[#1D4ED8] border-white/35 ring-2 ring-white/20'
                          }`}
                        >
                          {isEnded ? (
                            <RotateCcw size={22} />
                          ) : isPlaying ? (
                            <Pause size={22} />
                          ) : (
                            <Play size={24} className="ml-0.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSkip(10);
                          }}
                          aria-label="Forward 10 seconds"
                          className="relative w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-black/52 hover:bg-black/72 border border-white/25 text-white flex items-center justify-center shadow-md transition-transform active:scale-90"
                        >
                          <RotateCw size={18} />
                          <span className="pointer-events-none absolute text-[7px] font-bold mt-[1px]">10</span>
                        </button>
                      </div>
                    )}

                    {/* Subtle translucent status chip while paused/ended */}
                    {!isPlaying && playerReady && (
                      <div className="px-3 py-1 rounded-full bg-black/62 border border-white/15 text-[10.5px] font-medium text-white/95 tabular-nums max-w-[85%] truncate">
                        {isEnded
                          ? 'Completed · Tap to replay'
                          : hasStartedOnce
                            ? `Paused · ${formatSeconds(currentSec)}`
                            : lecture.title}
                      </div>
                    )}
                  </div>

                  {/* Bottom floating translucent bar: seek slider + volume + minute jumps + maximize/minimize */}
                  <div
                    ref={controlsBottomRef}
                    style={{ pointerEvents: showFsControlsRef.current || !isPlaying || isEnded || showSpeedMenu ? 'auto' : 'none' }}
                    onClick={(e) => e.stopPropagation()}
                    className={`pt-5 bg-gradient-to-t from-black/82 via-black/42 to-transparent text-white space-y-1.5 ${
                      isFullscreen
                        ? 'pb-[max(env(safe-area-inset-bottom,0px),14px)] pl-[max(env(safe-area-inset-left,0px),14px)] pr-[max(env(safe-area-inset-right,0px),14px)]'
                        : 'px-2.5 sm:px-3.5 pb-2'
                    }`}
                  >
                    {/* Timeline Seek Bar with Interactive Bookmark Pins & Live Scrub Preview */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold tabular-nums text-white/95 drop-shadow min-w-[38px]">
                        {formatSeconds(displayedSec)}
                      </span>
                      <div className="relative flex-1 flex items-center">
                        {/* Floating live timestamp bubble while scrubbing */}
                        {scrubSec !== null && (
                          <div
                            className="pointer-events-none absolute -top-8 -translate-x-1/2 px-2 py-0.5 rounded-full bg-[#0B1220]/94 border border-white/25 text-white text-[10px] font-bold tabular-nums whitespace-nowrap shadow-lg max-w-[170px] truncate"
                            style={{ left: `${Math.min(92, Math.max(8, progressPct))}%` }}
                          >
                            {formatSeconds(scrubSec)}
                            {nearbyScrubBookmark ? ` · ${nearbyScrubBookmark.title}` : ''}
                          </div>
                        )}

                        <input
                          type="range"
                          min={0}
                          max={effectiveDuration}
                          step={1}
                          value={Math.min(displayedSec, effectiveDuration)}
                          onPointerDown={() => {
                            isScrubbingRef.current = true;
                            bumpFsControls();
                          }}
                          onTouchStart={() => {
                            isScrubbingRef.current = true;
                            bumpFsControls();
                          }}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setScrubSec(next);
                            setManualTimeInput(formatSeconds(next));
                            bumpFsControls();
                          }}
                          onPointerUp={(e) => {
                            const next = Number((e.target as HTMLInputElement).value);
                            isScrubbingRef.current = false;
                            setScrubSec(null);
                            handleSeekTo(next);
                          }}
                          onMouseUp={(e) => {
                            const next = Number((e.target as HTMLInputElement).value);
                            isScrubbingRef.current = false;
                            setScrubSec(null);
                            handleSeekTo(next);
                          }}
                          onTouchEnd={() => {
                            const next = scrubSec ?? currentSec;
                            isScrubbingRef.current = false;
                            setScrubSec(null);
                            handleSeekTo(next);
                          }}
                          onKeyUp={(e) => {
                            const next = Number((e.target as HTMLInputElement).value);
                            isScrubbingRef.current = false;
                            setScrubSec(null);
                            handleSeekTo(next);
                          }}
                          onBlur={() => {
                            if (isScrubbingRef.current) {
                              const next = scrubSec ?? currentSec;
                              isScrubbingRef.current = false;
                              setScrubSec(null);
                              handleSeekTo(next);
                            }
                          }}
                          aria-label="Seek lecture progress"
                          className="ss-player-range relative z-10 w-full h-1.5 rounded-full cursor-pointer"
                          style={{
                            background: `linear-gradient(90deg, #3B82F6 0%, #818CF8 ${progressPct}%, rgba(255,255,255,0.32) ${progressPct}%)`,
                          }}
                        />

                        {/* Bookmark marker dots directly on the seek timeline */}
                        {lectureBookmarks.map((bm) => {
                          const ts = bm.timestampSeconds || 0;
                          if (ts <= 0 || effectiveDuration <= 1) return null;
                          const pct = Math.min(99, Math.max(1, (ts / effectiveDuration) * 100));
                          return (
                            <button
                              key={bm.id}
                              type="button"
                              title={`${formatSeconds(ts)} · ${bm.title}`}
                              aria-label={`Jump to bookmark ${bm.title}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSeekTo(ts);
                              }}
                              className="absolute z-20 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-300 border border-black/40 shadow-[0_0_6px_rgba(251,191,36,0.9)] hover:scale-125 transition-transform"
                              style={{ left: `${pct}%` }}
                            />
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setShowRemaining((r) => !r);
                          bumpFsControls();
                        }}
                        title="Tap to toggle remaining time"
                        className="text-[10px] font-medium tabular-nums text-white/85 hover:text-white drop-shadow min-w-[44px] text-right transition-colors"
                      >
                        {showRemaining ? `-${formatSeconds(remainingSec)}` : formatSeconds(effectiveDuration)}
                      </button>
                    </div>

                    {/* Volume | Quick Minute Jumps | Fullscreen Row */}
                    <div className="flex items-center justify-between gap-1.5">
                      {/* Translucent Volume Pill with Mute + Slider */}
                      <div className="flex items-center gap-1 px-1.5 h-7 rounded-full bg-black/52 border border-white/15 shrink-0">
                        <button
                          type="button"
                          onClick={toggleMute}
                          aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
                          className="w-5 h-5 flex items-center justify-center text-white active:scale-90"
                        >
                          {isMuted || volume === 0 ? <VolumeX size={13} /> : <Volume2 size={13} />}
                        </button>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={isMuted ? 0 : volume}
                          onChange={(e) => handleVolumeChange(Number(e.target.value))}
                          aria-label="Volume"
                          className="w-12 sm:w-20 h-1 rounded-full cursor-pointer appearance-none accent-white"
                          style={{
                            background: `linear-gradient(90deg, #FFFFFF 0%, #FFFFFF ${isMuted ? 0 : volume}%, rgba(255,255,255,0.32) ${isMuted ? 0 : volume}%)`,
                          }}
                        />
                      </div>

                      {/* Quick minute jumps for 10–12h JEE One-Shot lectures */}
                      {effectiveDuration >= 1800 && (
                        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                          {[
                            { label: '-5m', delta: -300 },
                            { label: '-1m', delta: -60 },
                            { label: '+1m', delta: 60 },
                            { label: '+5m', delta: 300 },
                          ].map((btn) => (
                            <button
                              key={btn.label}
                              type="button"
                              onClick={() => handleSkip(btn.delta)}
                              className="h-6 px-2 rounded-full bg-black/52 hover:bg-black/72 border border-white/15 text-white text-[9.5px] font-semibold tabular-nums shrink-0 transition-colors active:scale-95"
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Maximize / Minimize Toggle */}
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        aria-label={isFullscreen ? 'Minimize player' : 'Maximize player'}
                        className="w-7 h-7 rounded-full bg-black/52 hover:bg-black/72 border border-white/15 text-white flex items-center justify-center shrink-0 transition-colors active:scale-90"
                      >
                        {isFullscreen ? <Minimize size={13} /> : <Maximize size={13} />}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

            {/* Wide Desktop Lecture Details Card */}
            {!isFullscreen && (
              <div className="ss-card relative overflow-hidden w-full">
                <div
                  aria-hidden="true"
                  className="pointer-events-none h-[3.5px] w-full"
                  style={{
                    background: `linear-gradient(90deg, ${subColor} 0%, #4F46E5 50%, #0D9488 100%)`,
                  }}
                />
                <div className="p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <h2 className="font-display text-lg sm:text-[20px] font-bold tracking-[-0.02em] leading-snug">
                      {lecture.title}
                    </h2>
                    <div className="flex items-center gap-2 flex-wrap text-xs text-[var(--text-muted)] tabular-nums">
                      <span className="font-semibold" style={{ color: subColor }}>
                        {subject?.name || 'Subject'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{chapter?.title || 'Chapter'}</span>
                      <span aria-hidden="true">·</span>
                      <span>Q#{lecture.queueOrder}</span>
                      <span aria-hidden="true">·</span>
                      <span>Scheduled {formatShortDate(lecture.scheduledDate)}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        Last saved: <strong className="text-[var(--text-secondary)]">{formatSeconds(currentSec)}</strong>
                      </span>
                      {localVideoUrl && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#15803D] dark:text-[#4ADE80] inline-flex items-center gap-1">
                            <HardDrive size={11} /> Offline File
                          </span>
                        </>
                      )}
                      {lecture.isLivePriority && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#DC2626]">Live Priority</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 tabular-nums">
                    <svg width="42" height="42" className="-rotate-90 shrink-0" aria-hidden="true">
                      <circle
                        cx="21"
                        cy="21"
                        r="17"
                        fill="none"
                        stroke="rgba(148,163,184,0.24)"
                        strokeWidth="4"
                      />
                      <circle
                        cx="21"
                        cy="21"
                        r="17"
                        fill="none"
                        stroke={watchedPct >= 100 ? '#0D9488' : subColor}
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 17}
                        strokeDashoffset={2 * Math.PI * 17 * (1 - Math.max(0, Math.min(100, watchedPct)) / 100)}
                        style={{ transition: 'stroke-dashoffset 0.35s ease' }}
                      />
                    </svg>
                    <div className="text-left sm:text-right">
                      <div className="text-sm font-bold text-[var(--text-primary)]">{watchedPct}% watched</div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {remainingSec > 0 ? `${formatSeconds(remainingSec)} remaining` : 'Finished'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Watch Progress Bar (GPU scaleX — zero layout reflow) */}
                <div className="h-2 w-full rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                  <div
                    className="ss-progress-fill h-full w-full rounded-full origin-left transition-transform duration-300"
                    style={{
                      transform: `scaleX(${watchedPct / 100})`,
                      background: `linear-gradient(90deg, ${subColor}, #4F46E5, #0D9488)`,
                    }}
                  />
                </div>

                {/* Desktop Multi-Column Controls Strip: Speed + Primary Actions */}
                <div
                  className={
                    isWideDesktop
                      ? 'grid grid-cols-12 gap-3 items-center pt-1'
                      : 'grid grid-cols-1 md:grid-cols-12 gap-3 items-center pt-1'
                  }
                >
                  <div className={isWideDesktop ? 'col-span-5 grid grid-cols-6 gap-1.5' : 'md:col-span-5 grid grid-cols-6 gap-1.5'}>
                    {SPEEDS.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => void handleSpeedChange(s)}
                        className={`h-8 rounded-full text-[11px] font-semibold tabular-nums transition w-full ${
                          speed === s
                            ? 'ss-active-pill'
                            : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-hover)]'
                        }`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>

                  <div
                    className={
                      isWideDesktop
                        ? 'col-span-7 flex flex-wrap items-center justify-end gap-2'
                        : 'md:col-span-7 flex flex-wrap items-center md:justify-end gap-2'
                    }
                  >
                    <button
                      type="button"
                      onClick={() => localFileInputRef.current?.click()}
                      className="ss-btn-secondary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap flex-1 sm:flex-none"
                    >
                      <HardDrive size={14} /> {localVideoUrl ? 'Replace Offline' : 'Attach Offline'}
                    </button>
                    {lecture.youtubeUrl && isSafeHttpUrl(lecture.youtubeUrl) && (
                      <button
                        type="button"
                        disabled={sharingLecture || !user}
                        onClick={() => void handleShareLecture()}
                        className="ss-btn-primary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 disabled:opacity-60 whitespace-nowrap flex-1 sm:flex-none"
                        title={user ? 'Share this lecture link with all signed-in users' : 'Sign in to share'}
                      >
                        {sharingLecture ? (
                          <>
                            <Loader2 size={14} className="animate-spin" /> Sharing...
                          </>
                        ) : (
                          <>
                            <Share2 size={14} /> Share
                          </>
                        )}
                      </button>
                    )}
                    {isDirectVideoUrl && !localVideoUrl ? (
                      <button
                        type="button"
                        disabled={downloadingOffline}
                        onClick={() => void handleDownloadDirectForOffline()}
                        className="ss-btn-secondary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap flex-1 sm:flex-none"
                      >
                        {downloadingOffline ? (
                          <>
                            <Loader2 size={14} className="animate-spin" /> Downloading...
                          </>
                        ) : (
                          <>
                            <Download size={14} /> Download
                          </>
                        )}
                      </button>
                    ) : lecture.status === 'COMPLETED' ? (
                      <button
                        type="button"
                        onClick={() => void handleReopenIncomplete()}
                        className="ss-btn-secondary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap flex-1 sm:flex-none"
                      >
                        <RotateCcw size={13} /> Mark In Progress
                      </button>
                    ) : null}
                  </div>
                </div>

                {/* Desktop 2-Column Utility Inputs: Manual Timestamp + Video Link Edit */}
                <div
                  className={
                    isWideDesktop
                      ? 'grid grid-cols-2 gap-3 pt-3 border-t border-[var(--border-hairline)]'
                      : 'grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-[var(--border-hairline)]'
                  }
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative flex-1 min-w-0">
                      <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                      <input
                        type="text"
                        value={manualTimeInput}
                        onChange={(e) => setManualTimeInput(e.target.value)}
                        placeholder="HH:MM:SS"
                        className="ss-input w-full h-9 pl-8 pr-3.5 text-xs tabular-nums"
                        aria-label="Manual timestamp"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleManualResumeSave()}
                      className="ss-btn-secondary h-9 px-3.5 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Clock size={13} /> Save / Jump
                    </button>
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <div className="relative flex-1 min-w-0">
                      <Link2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                      <input
                        type="url"
                        value={urlInput}
                        onChange={(e) => setUrlInput(e.target.value)}
                        placeholder="Paste lecture video URL"
                        className="ss-input w-full h-9 pl-8 pr-3.5 text-xs"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSaveUrl()}
                      className="ss-btn-secondary h-9 px-3.5 text-xs whitespace-nowrap shrink-0"
                    >
                      Save Link
                    </button>
                  </div>
                </div>

                {/* Honest playback tip for 10–12h YouTube lectures */}
                {!localVideoUrl && ytVideoId && (
                  <div className="ss-tip-box p-3 rounded-xl flex items-start gap-2.5 text-[11.5px] text-[var(--text-secondary)] leading-relaxed">
                    <Lightbulb size={15} className="text-[#2563EB] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                    <div>
                      <strong className="text-[var(--text-primary)]">Long lecture tip:</strong> YouTube embeds always show YouTube&apos;s branding during play/buffering (cannot be removed inside YouTube&apos;s player). For <strong>0% YouTube UI</strong> &amp; instant seeking on 10–12h videos, upload the <strong>.mp4</strong> to Cloudflare R2, Bunny Stream, or Backblaze B2 and paste that direct URL above.
                    </div>
                  </div>
                )}
                </div>
              </div>
            )}

            {/* Linked Practice Set — wide decorated horizontal desktop card */}
            {!isFullscreen && linkedPractice && (() => {
              const pTotal = Math.max(1, linkedPractice.totalQuestions || 0);
              const pDone = Math.max(0, linkedPractice.completedQuestions || 0);
              const pPct = Math.min(100, Math.round((pDone / pTotal) * 100));
              return (
                <div className="ss-card ss-card-interactive relative overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none h-[3px] w-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#0D9488]"
                  />
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <div className="w-11 h-11 rounded-2xl bg-[var(--hue-violet-bg)] text-[#6D28D9] dark:text-[#A78BFA] ring-4 ring-[#7C3AED]/10 flex items-center justify-center shrink-0">
                        <FileText size={19} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="text-sm font-bold truncate text-[var(--text-primary)]">
                          {linkedPractice.title}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] tabular-nums">
                          Status: {linkedPractice.status} · {pDone}/{linkedPractice.totalQuestions} done · {pPct}%
                        </div>
                        <div className="h-1.5 w-full max-w-md rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-[width] duration-300"
                            style={{
                              width: `${pPct}%`,
                              background: 'linear-gradient(90deg, #4F46E5, #7C3AED, #0D9488)',
                            }}
                          />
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
                        className="ss-btn-primary h-10 px-5 text-xs sm:text-sm whitespace-nowrap shrink-0"
                      >
                        Open Practice PDF
                      </button>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* STACKED FULL-WIDE BELOW: Timestamp Bookmarks + Up Next Subject Queue */}
          {!isFullscreen && (
            <div className="min-w-0 w-full space-y-4">
              {/* Timestamp Bookmarks */}
              <div className="ss-card relative overflow-hidden p-4 space-y-3">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#0D9488]"
                />
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-[var(--hue-blue-bg)] text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                    <Bookmark size={15} />
                  </div>
                  <h3 className="text-sm font-semibold">Timestamp Bookmarks</h3>
                  <span className="text-xs text-[var(--text-muted)] ml-auto tabular-nums font-medium">
                    {lectureBookmarks.length} saved
                  </span>
                </div>

                <div
                  className={
                    isWideDesktop
                      ? 'grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2.5 items-center'
                      : 'grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2.5 items-center'
                  }
                >
                  <input
                    type="text"
                    value={bmTitle}
                    onChange={(e) => setBmTitle(e.target.value)}
                    placeholder={`Bookmark title at ${formatSeconds(currentSec)}`}
                    className="ss-input px-3.5 h-10 text-xs w-full"
                  />
                  <input
                    type="text"
                    value={bmNotes}
                    onChange={(e) => setBmNotes(e.target.value)}
                    placeholder="Optional note or formula..."
                    className="ss-input px-3.5 h-10 text-xs w-full"
                  />
                  <button
                    type="button"
                    onClick={() => void handleAddBookmark()}
                    className="ss-btn-primary h-10 px-4 text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Plus size={15} /> Bookmark {formatSeconds(currentSec)}
                  </button>
                </div>

                <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)] max-h-[340px] overflow-y-auto no-scrollbar">
                  {lectureBookmarks.length === 0 ? (
                    <div className="py-5 text-center space-y-1.5">
                      <svg viewBox="0 0 96 56" className="mx-auto w-20 h-12 opacity-90" aria-hidden="true">
                        <circle cx="48" cy="28" r="22" fill="var(--hue-blue-bg)" className="ss-pulse-soft" />
                        <path
                          d="M40 15h16a2 2 0 012 2v24l-10-6-10 6V17a2 2 0 012-2z"
                          fill="#2563EB"
                          fillOpacity="0.9"
                        />
                        <path fill="#F59E0B" className="ss-twinkle" d="M72 10l1.8 4.4 4.4 1.8-4.4 1.8-1.8 4.4-1.8-4.4-4.4-1.8 4.4-1.8z" />
                        <circle cx="24" cy="36" r="3" fill="#0D9488" className="ss-spark-drift" />
                      </svg>
                      <p className="text-xs font-semibold text-[var(--text-primary)]">No bookmarks yet</p>
                      <p className="text-[11.5px] text-[var(--text-muted)] max-w-sm mx-auto">
                        Capture key concepts, formulas, or doubts right at the current timestamp.
                      </p>
                    </div>
                  ) : (
                    lectureBookmarks.map((bm) => (
                      <div
                        key={bm.id}
                        className="p-3 rounded-xl bg-[var(--surface-subtle)]/80 hover:bg-[var(--surface-hover)]/75 border border-[var(--border-hairline)] transition-colors space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleSeekTo(bm.timestampSeconds || 0)}
                            className="text-left min-w-0 flex-1 space-y-0.5"
                          >
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                              <span className="w-4 h-4 rounded-full bg-[#2563EB]/14 inline-flex items-center justify-center">
                                <Play size={9} className="ml-0.5 fill-current" />
                              </span>
                              {formatSeconds(bm.timestampSeconds || 0)}
                            </div>
                            <div className="text-[13px] font-semibold truncate">{bm.title}</div>
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteBookmark(bm.id)}
                            aria-label="Delete bookmark"
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--tone-danger-soft)] hover:text-[#DC2626] shrink-0 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                        {bm.notes && (
                          <p className="text-[11.5px] text-[var(--text-muted)] whitespace-pre-wrap leading-relaxed">
                            {bm.notes}
                          </p>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Up Next / Subject Queue (memoized so timer ticks never re-render playlist thumbnails) */}
              <SubjectQueuePanel
                items={subjectQueue}
                activeLectureId={lecture.id}
                subjectName={subject?.name || 'Subject'}
                subColor={subColor}
                currentIdx={currentIdx}
                chapterTitleById={chapterTitleById}
                failedThumbs={failedQueueThumbs}
                onThumbError={handleQueueThumbError}
                onSelectLecture={openLecturePlayer}
              />
            </div>
          )}
        </div>
        </DesktopFitFrame>
      </div>
    </div>
  );
};
