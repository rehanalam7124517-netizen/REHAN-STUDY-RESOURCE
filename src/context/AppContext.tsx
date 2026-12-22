import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured, testConnection } from '../firebase';
import {
  adoptLocalDataForUid,
  JEE_UPDATED_EVENT,
  loadWorkspaceSnapshot,
  updateUserSettings,
} from '../services/jeeStore';
import {
  computeAllSubjectMetrics,
  computePreparationMode,
  type GlobalModeSummary,
  type SubjectQueueMetrics,
} from '../services/backlogEngine';
import {
  flushSyncQueue,
  initSyncListeners,
  pullFromCloud,
  subscribeSyncState,
  upsertUserProfile,
} from '../services/syncEngine';
import type { NavSection, SyncState, WorkspaceSnapshot } from '../types/jee';

export interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void | Promise<void>;
}

const VALID_SECTIONS: NavSection[] = [
  'dashboard',
  'schedule',
  'lectures',
  'practice',
  'pdfs',
  'notes',
  'bookmarks',
  'revision',
  'analytics',
  'settings',
];

function parseSectionFromHash(): NavSection {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  return VALID_SECTIONS.includes(raw as NavSection) ? (raw as NavSection) : 'dashboard';
}

interface AppContextValue {
  user: User | null;
  authReady: boolean;
  loadingData: boolean;
  snapshot: WorkspaceSnapshot;
  subjectMetrics: SubjectQueueMetrics[];
  modeSummary: GlobalModeSummary;
  syncState: SyncState;
  theme: 'dark' | 'light';
  activeSection: NavSection;
  activeLectureId: string | null;
  activeLectureSeekSec: number | null;
  activePdfId: string | null;
  activePdfPage: number | null;
  activePracticeSetId: string | null;
  addLectureWizardOpen: boolean;
  addLectureDefaultSubject: string | undefined;
  toasts: ToastItem[];
  confirmState: ConfirmOptions | null;
  navigate: (section: NavSection) => void;
  openLecturePlayer: (lectureId: string, seekSeconds?: number) => void;
  closeLecturePlayer: () => void;
  openPdfReader: (pdfId: string, page?: number, practiceSetId?: string) => void;
  closePdfReader: () => void;
  openAddLectureWizard: (defaultSubjectId?: string) => void;
  closeAddLectureWizard: () => void;
  toggleTheme: () => void;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  syncNow: () => Promise<void>;
  refreshData: () => Promise<void>;
  toast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;
  requestConfirm: (options: ConfirmOptions) => void;
  closeConfirm: () => void;
}

const EMPTY_SNAPSHOT: WorkspaceSnapshot = {
  subjects: [],
  chapters: [],
  lectures: [],
  practiceSets: [],
  pdfs: [],
  bookmarks: [],
  notes: [],
  dailyTasks: [],
  studySessions: [],
  revisionTasks: [],
  sundayReleases: [],
  scheduleHistory: [],
  userSettings: null,
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured || !auth);
  const [loadingData, setLoadingData] = useState(true);
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(EMPTY_SNAPSHOT);
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'local-only',
    pendingCount: 0,
    lastSyncedAt: null,
    errorMessage: null,
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'light';
    return localStorage.getItem('studysync_theme') === 'dark' ? 'dark' : 'light';
  });
  const [activeSection, setActiveSection] = useState<NavSection>(parseSectionFromHash);
  const [activeLectureId, setActiveLectureId] = useState<string | null>(null);
  const [activeLectureSeekSec, setActiveLectureSeekSec] = useState<number | null>(null);
  const [activePdfId, setActivePdfId] = useState<string | null>(null);
  const [activePdfPage, setActivePdfPage] = useState<number | null>(null);
  const [activePracticeSetId, setActivePracticeSetId] = useState<string | null>(null);
  const [addLectureWizardOpen, setAddLectureWizardOpen] = useState(false);
  const [addLectureDefaultSubject, setAddLectureDefaultSubject] = useState<string | undefined>(undefined);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  const toast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const refreshData = useCallback(async () => {
    try {
      const snap = await loadWorkspaceSnapshot();
      setSnapshot(snap);
    } catch (err) {
      console.error('Failed to load IndexedDB workspace:', err);
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Theme application + dynamic Android/iOS status bar color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const meta = document.getElementById('ss-theme-color');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#000000' : '#F5F5F7');
    }
    localStorage.setItem('studysync_theme', theme);
  }, [theme]);

  // Hash-based routing (GitHub Pages SPA compatible)
  useEffect(() => {
    const onHash = () => setActiveSection(parseSectionFromHash());
    window.addEventListener('hashchange', onHash);
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/dashboard');
    }
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const navigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    setActiveLectureId(null);
    if (typeof window !== 'undefined') {
      window.location.hash = `#/${section}`;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  // Init data + listeners
  useEffect(() => {
    void refreshData();
    initSyncListeners(() => {
      void pullFromCloud(() => void refreshData());
    });
    const unsubSync = subscribeSyncState(setSyncState);
    const onLocalUpdate = () => void refreshData();
    window.addEventListener(JEE_UPDATED_EVENT, onLocalUpdate);
    void testConnection();
    return () => {
      unsubSync();
      window.removeEventListener(JEE_UPDATED_EVENT, onLocalUpdate);
    };
  }, [refreshData]);

  // Auth readiness gate (with safety timeout so UI never stalls loading)
  useEffect(() => {
    const safetyTimer = window.setTimeout(() => {
      setAuthReady(true);
      setLoadingData(false);
    }, 2500);

    if (!auth) {
      setAuthReady(true);
      window.clearTimeout(safetyTimer);
      return;
    }
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      window.clearTimeout(safetyTimer);
      if (nextUser) {
        try {
          await adoptLocalDataForUid(nextUser.uid);
          const now = new Date().toISOString();
          await upsertUserProfile({
            id: nextUser.uid,
            ownerId: nextUser.uid,
            uid: nextUser.uid,
            displayName: nextUser.displayName || 'JEE Aspirant',
            email: nextUser.email || undefined,
            photoURL: nextUser.photoURL || undefined,
            targetExamYear: 2028,
            examName: 'JEE 2028',
            createdAt: now,
            updatedAt: now,
          });
          await flushSyncQueue();
          await pullFromCloud(() => void refreshData());
        } catch (err) {
          console.warn('Post-auth sync setup warning:', err);
        }
      }
    });
    return () => {
      window.clearTimeout(safetyTimer);
      unsub();
    };
  }, [refreshData]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      void updateUserSettings({ theme: next });
      return next;
    });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!auth) {
      toast('Firebase Auth is not configured.', 'error');
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      toast('Signed in with Google. Cloud sync active.', 'success');
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        return;
      }
      if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
        toast(
          `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`,
          'error'
        );
        return;
      }
      if (
        code === 'auth/operation-not-supported-in-this-environment' ||
        msg.includes('operation-not-supported-in-this-environment')
      ) {
        toast(
          'Google popup sign-in is not supported in this WebView. Your study data continues saving offline.',
          'info'
        );
        return;
      }
      toast(`Sign-in failed: ${msg}`, 'error');
    }
  }, [toast]);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    await signOut(auth);
    toast('Signed out. Local offline data remains saved.', 'info');
  }, [toast]);

  const syncNow = useCallback(async () => {
    if (!auth?.currentUser) {
      toast('Sign in with Google to sync to the cloud.', 'info');
      return;
    }
    await flushSyncQueue();
    await pullFromCloud(() => void refreshData());
    toast('Sync completed.', 'success');
  }, [refreshData, toast]);

  const openLecturePlayer = useCallback((lectureId: string, seekSeconds?: number) => {
    setActiveLectureId(lectureId);
    setActiveLectureSeekSec(seekSeconds ?? null);
  }, []);

  const closeLecturePlayer = useCallback(() => {
    setActiveLectureId(null);
    setActiveLectureSeekSec(null);
  }, []);

  const openPdfReader = useCallback((pdfId: string, page?: number, practiceSetId?: string) => {
    setActivePdfId(pdfId);
    setActivePdfPage(page ?? null);
    setActivePracticeSetId(practiceSetId ?? null);
  }, []);

  const closePdfReader = useCallback(() => {
    setActivePdfId(null);
    setActivePdfPage(null);
    setActivePracticeSetId(null);
  }, []);

  const openAddLectureWizard = useCallback((defaultSubjectId?: string) => {
    setAddLectureDefaultSubject(defaultSubjectId);
    setAddLectureWizardOpen(true);
  }, []);

  const closeAddLectureWizard = useCallback(() => {
    setAddLectureWizardOpen(false);
    setAddLectureDefaultSubject(undefined);
  }, []);

  const subjectMetrics = useMemo(
    () => computeAllSubjectMetrics(snapshot.subjects, snapshot.lectures, snapshot.practiceSets),
    [snapshot.subjects, snapshot.lectures, snapshot.practiceSets]
  );

  const modeSummary = useMemo(
    () => computePreparationMode(snapshot.subjects, snapshot.lectures, snapshot.practiceSets),
    [snapshot.subjects, snapshot.lectures, snapshot.practiceSets]
  );

  const value: AppContextValue = {
    user,
    authReady,
    loadingData,
    snapshot,
    subjectMetrics,
    modeSummary,
    syncState,
    theme,
    activeSection,
    activeLectureId,
    activeLectureSeekSec,
    activePdfId,
    activePdfPage,
    activePracticeSetId,
    addLectureWizardOpen,
    addLectureDefaultSubject,
    toasts,
    confirmState,
    navigate,
    openLecturePlayer,
    closeLecturePlayer,
    openPdfReader,
    closePdfReader,
    openAddLectureWizard,
    closeAddLectureWizard,
    toggleTheme,
    signInWithGoogle,
    signOutUser,
    syncNow,
    refreshData,
    toast,
    dismissToast,
    requestConfirm: setConfirmState,
    closeConfirm: () => setConfirmState(null),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
