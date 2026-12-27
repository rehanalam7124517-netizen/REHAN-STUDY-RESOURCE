import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  PhoneAuthProvider,
  RecaptchaVerifier,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signInWithPhoneNumber,
  signInWithPopup,
  signOut,
  updateProfile,
  type ConfirmationResult,
  type User,
} from 'firebase/auth';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { GoogleAuthProvider } from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured, isUserVerified, testConnection } from '../firebase';
import {
  adoptLocalDataForUid,
  JEE_UPDATED_EVENT,
  loadWorkspaceSnapshot,
  migrateToolProgressToCloud,
  resetAccidentalStreakOnce,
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

const VALID_SECTION_MAP: Record<NavSection, true> = {
  dashboard: true,
  schedule: true,
  lectures: true,
  practice: true,
  pdfs: true,
  foundation: true,
  formulas: true,
  reference: true,
  weightage: true,
  mistakes: true,
  notes: true,
  bookmarks: true,
  revision: true,
  analytics: true,
  settings: true,
};

function parseSectionFromHash(): NavSection {
  if (typeof window === 'undefined') return 'dashboard';
  const raw = window.location.hash.replace(/^#\/?/, '').split('?')[0].toLowerCase();
  return raw in VALID_SECTION_MAP ? (raw as NavSection) : 'dashboard';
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
  authModalOpen: boolean;
  toasts: ToastItem[];
  confirmState: ConfirmOptions | null;
  navigate: (section: NavSection) => void;
  openLecturePlayer: (lectureId: string, seekSeconds?: number) => void;
  closeLecturePlayer: () => void;
  openPdfReader: (pdfId: string, page?: number, practiceSetId?: string) => void;
  closePdfReader: () => void;
  openAddLectureWizard: (defaultSubjectId?: string) => void;
  closeAddLectureWizard: () => void;
  openAuthModal: () => void;
  closeAuthModal: () => void;
  toggleTheme: () => void;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  sendPhoneOtp: (
    phoneNumber: string,
    recaptchaContainerId?: string,
    isResend?: boolean
  ) => Promise<{ ok: boolean; error?: string; normalizedPhone?: string; autoVerified?: boolean }>;
  verifyPhoneOtp: (
    code: string,
    displayName?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  resetPhoneOtpFlow: () => void;
  sendPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  resendVerificationEmail: () => Promise<void>;
  refreshAuthUser: () => Promise<boolean>;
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
  mistakeLogs: [],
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
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  // Refs for Web reCAPTCHA / Phone OTP & Native Android SMS listeners
  const recaptchaVerifierRef = useRef<RecaptchaVerifier | null>(null);
  const phoneConfirmationRef = useRef<ConfirmationResult | null>(null);
  const nativeVerificationIdRef = useRef<string | null>(null);
  const nativeListenersRef = useRef<PluginListenerHandle[]>([]);
  const nativeAutoVerifiedRef = useRef(false);

  const toast = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => {
      const deduped = prev.filter((item) => item.message !== message);
      return [...deduped.slice(-1), { id, message, type }];
    });
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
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
      meta.setAttribute('content', theme === 'dark' ? '#080C14' : '#F5F7FB');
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
    void migrateToolProgressToCloud()
      .then(() => resetAccidentalStreakOnce())
      .then(() => refreshData());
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
      if (nextUser && isUserVerified(nextUser)) {
        try {
          await migrateToolProgressToCloud();
          await resetAccidentalStreakOnce();
          await adoptLocalDataForUid(nextUser.uid);
          const now = new Date().toISOString();
          await upsertUserProfile({
            id: nextUser.uid,
            ownerId: nextUser.uid,
            uid: nextUser.uid,
            displayName: nextUser.displayName || nextUser.phoneNumber || 'JEE Aspirant',
            email: nextUser.email || undefined,
            phoneNumber: nextUser.phoneNumber || undefined,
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

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : 'Authentication failed.';
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
      return 'Incorrect email or password.';
    }
    if (code === 'auth/email-already-in-use') {
      return 'An account already exists with this email. Try Sign In instead.';
    }
    if (code === 'auth/weak-password') {
      return 'Password must be at least 6 characters.';
    }
    if (code === 'auth/invalid-email') {
      return 'Enter a valid email address.';
    }
    if (code === 'auth/invalid-phone-number' || code === 'auth/missing-phone-number') {
      return 'Enter a valid phone number with country code (e.g. +919876543210).';
    }
    if (code === 'auth/invalid-verification-code') {
      return 'Incorrect OTP code. Please check the 6-digit SMS code and try again.';
    }
    if (code === 'auth/code-expired') {
      return 'OTP expired. Tap Resend OTP to get a fresh code.';
    }
    if (code === 'auth/captcha-check-failed') {
      return 'Verification check failed. Reload the page and ensure this domain is authorized in Firebase.';
    }
    if (code === 'auth/quota-exceeded') {
      return 'SMS quota exceeded for today. Try again later or sign in with Google/Email.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Enable Phone (and Email/Password) sign-in in Firebase Console → Authentication → Sign-in method.';
    }
    if (code === 'auth/too-many-requests') {
      return 'Too many attempts. Wait a minute and try again.';
    }
    if (code === 'auth/unauthorized-domain' || msg.includes('unauthorized-domain')) {
      return `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`;
    }
    if (
      msg.includes('DEVELOPER_ERROR') ||
      code === '10' ||
      msg.includes('code 10') ||
      msg.includes('ApiException: 10')
    ) {
      return 'Android Google Sign-In setup incomplete: add package "com.studysyncduo.app" and your APK SHA-1/SHA-256 fingerprints in Firebase Console, then update GOOGLE_SERVICES_JSON.';
    }
    if (
      msg.includes('Default FirebaseApp is not initialized') ||
      msg.includes('default_web_client_id')
    ) {
      return 'Android Firebase config missing: add GOOGLE_SERVICES_JSON secret in GitHub and rebuild the APK.';
    }
    if (
      msg.includes('NoCredentialException') ||
      msg.includes('Cannot find a matching credential') ||
      msg.includes('no credential')
    ) {
      return 'No Google account available on this device or SHA-1 fingerprint is not registered in Firebase Console.';
    }
    if (
      code === 'auth/operation-not-supported-in-this-environment' ||
      msg.includes('operation-not-supported-in-this-environment') ||
      code === 'auth/popup-blocked'
    ) {
      return 'Please update to the latest StudySync Duo APK to use native Google Sign-In.';
    }
    return msg;
  };

  const isUserCancelError = (err: unknown): boolean => {
    const code = String((err as { code?: string | number })?.code ?? '');
    const msg = err instanceof Error ? err.message : String(err || '');
    const lower = msg.toLowerCase();
    return (
      code === '12501' ||
      lower.includes('cancel') ||
      lower.includes('12501') ||
      lower.includes('dismiss')
    );
  };

  const shouldFallbackToLegacyGoogleSignIn = (err: unknown): boolean => {
    const msg = err instanceof Error ? err.message : String(err || '');
    const lower = msg.toLowerCase();
    return (
      lower.includes('nocredentialexception') ||
      lower.includes('getcredentialunsupportedexception') ||
      lower.includes('getcredentialproviderconfigurationexception') ||
      lower.includes('credential manager') ||
      lower.includes('cannot find a matching credential') ||
      lower.includes('no credentials available') ||
      lower.includes('provider configuration')
    );
  };

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    if (!auth) {
      toast('Firebase Auth is not configured.', 'error');
      return false;
    }

    if (Capacitor.isNativePlatform()) {
      if (!Capacitor.isPluginAvailable('FirebaseAuthentication')) {
        toast('Native Google Sign-In plugin is unavailable in this APK. Install the latest build or sign in with Email.', 'error');
        return false;
      }
      try {
        let result;
        try {
          result = await FirebaseAuthentication.signInWithGoogle({
            skipNativeAuth: true,
          });
        } catch (primaryErr) {
          if (isUserCancelError(primaryErr)) {
            return false;
          }
          if (!shouldFallbackToLegacyGoogleSignIn(primaryErr)) {
            throw primaryErr;
          }
          result = await FirebaseAuthentication.signInWithGoogle({
            skipNativeAuth: true,
            useCredentialManager: false,
          });
        }

        const idToken = result?.credential?.idToken || undefined;
        const accessToken = result?.credential?.accessToken || undefined;
        if (!idToken && !accessToken) {
          throw new Error('Google did not return a valid login token.');
        }
        const credential = GoogleAuthProvider.credential(idToken, accessToken);
        await signInWithCredential(auth, credential);
        setAuthModalOpen(false);
        toast('Signed in with Google. Cloud sync active.', 'success');
        return true;
      } catch (err) {
        if (isUserCancelError(err)) {
          return false;
        }
        toast(mapAuthError(err), 'error');
        return false;
      }
    }

    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      toast('Signed in with Google. Cloud sync active.', 'success');
      return true;
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      const msg = err instanceof Error ? err.message : '';
      if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
        return false;
      }
      toast(mapAuthError(err), 'error');
      return false;
    }
  }, [toast]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!auth) return { ok: false, error: 'Firebase Auth is not configured.' };
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        setAuthModalOpen(false);
        if (cred.user.emailVerified) {
          toast('Signed in! Cloud sync is active.', 'success');
        } else {
          toast('Signed in. Verify your email from Settings to enable cloud sync.', 'info');
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthError(err) };
      }
    },
    [toast]
  );

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      if (!auth) return { ok: false, error: 'Firebase Auth is not configured.' };
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim().slice(0, 80) });
        }
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // User can resend from Settings if rate-limited
        }
        setUser({ ...cred.user } as User);
        setAuthModalOpen(false);
        toast('Account created! Check your email to verify for cloud sync.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthError(err) };
      }
    },
    [toast]
  );

  const clearNativePhoneListeners = useCallback(() => {
    const handles = nativeListenersRef.current;
    nativeListenersRef.current = [];
    for (const h of handles) {
      void h.remove().catch(() => {
        // Ignore cleanup errors
      });
    }
  }, []);

  const clearRecaptchaVerifier = useCallback(() => {
    if (recaptchaVerifierRef.current) {
      try {
        recaptchaVerifierRef.current.clear();
      } catch {
        // Ignore already-cleared widget
      }
      recaptchaVerifierRef.current = null;
    }
  }, []);

  const resetPhoneOtpFlow = useCallback(() => {
    phoneConfirmationRef.current = null;
    nativeVerificationIdRef.current = null;
    nativeAutoVerifiedRef.current = false;
    clearNativePhoneListeners();
    clearRecaptchaVerifier();
  }, [clearNativePhoneListeners, clearRecaptchaVerifier]);

  useEffect(() => {
    return () => {
      resetPhoneOtpFlow();
    };
  }, [resetPhoneOtpFlow]);

  const normalizePhoneNumber = (raw: string): string => {
    const cleaned = raw.trim().replace(/[\s\-()]/g, '');
    if (cleaned.startsWith('+')) {
      return cleaned;
    }
    const digitsOnly = cleaned.replace(/\D/g, '');
    if (digitsOnly.length === 10) {
      return `+91${digitsOnly}`;
    }
    if (digitsOnly.length === 12 && digitsOnly.startsWith('91')) {
      return `+${digitsOnly}`;
    }
    return digitsOnly ? `+${digitsOnly}` : '';
  };

  const sendPhoneOtp = useCallback(
    async (
      rawPhone: string,
      recaptchaContainerId = 'ss-recaptcha-container',
      isResend = false
    ): Promise<{ ok: boolean; error?: string; normalizedPhone?: string; autoVerified?: boolean }> => {
      if (!auth) return { ok: false, error: 'Firebase Auth is not configured.' };
      const normalized = normalizePhoneNumber(rawPhone);
      if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
        return {
          ok: false,
          error: 'Enter a valid 10-digit mobile number or E.164 format (+919876543210).',
        };
      }

      if (Capacitor.isNativePlatform()) {
        if (!Capacitor.isPluginAvailable('FirebaseAuthentication')) {
          return {
            ok: false,
            error: 'Native Phone Auth plugin unavailable in this APK. Rebuild the latest APK or use Google/Email.',
          };
        }
        try {
          clearNativePhoneListeners();
          nativeAutoVerifiedRef.current = false;

          const outcome = await new Promise<{
            ok: boolean;
            error?: string;
            autoVerified?: boolean;
          }>((resolve) => {
            let settled = false;
            const timer = window.setTimeout(() => {
              if (!settled) {
                settled = true;
                resolve({ ok: false, error: 'OTP request timed out. Check network and Firebase Phone Auth setup.' });
              }
            }, 30000);

            const finish = (res: { ok: boolean; error?: string; autoVerified?: boolean }) => {
              if (settled) return;
              settled = true;
              window.clearTimeout(timer);
              resolve(res);
            };

            void (async () => {
              try {
                const hSent = await FirebaseAuthentication.addListener('phoneCodeSent', (event) => {
                  nativeVerificationIdRef.current = event.verificationId;
                  finish({ ok: true });
                });
                const hFail = await FirebaseAuthentication.addListener('phoneVerificationFailed', (event) => {
                  finish({ ok: false, error: event.message || 'Phone verification failed.' });
                });
                const hDone = await FirebaseAuthentication.addListener('phoneVerificationCompleted', (event) => {
                  const smsCode = event.verificationCode;
                  const verId = nativeVerificationIdRef.current;
                  if (auth && smsCode && verId && !nativeAutoVerifiedRef.current) {
                    nativeAutoVerifiedRef.current = true;
                    void (async () => {
                      try {
                        const cred = PhoneAuthProvider.credential(verId, smsCode);
                        await signInWithCredential(auth, cred);
                        setAuthModalOpen(false);
                        toast('Phone verified automatically! Cloud sync active.', 'success');
                        finish({ ok: true, autoVerified: true });
                      } catch {
                        // Fall back to manual OTP entry
                      }
                    })();
                  }
                });
                nativeListenersRef.current = [hSent, hFail, hDone];

                await FirebaseAuthentication.signInWithPhoneNumber({
                  phoneNumber: normalized,
                  skipNativeAuth: true,
                  timeout: 60,
                  resendCode: isResend && Boolean(nativeVerificationIdRef.current),
                });
              } catch (err) {
                finish({ ok: false, error: mapAuthError(err) });
              }
            })();
          });

          if (!outcome.ok) {
            return outcome;
          }
          return {
            ok: true,
            normalizedPhone: normalized,
            autoVerified: outcome.autoVerified,
          };
        } catch (err) {
          return { ok: false, error: mapAuthError(err) };
        }
      }

      // Web / PWA flow using invisible reCAPTCHA
      try {
        clearRecaptchaVerifier();
        const containerEl =
          typeof document !== 'undefined' ? document.getElementById(recaptchaContainerId) : null;
        if (!containerEl) {
          return { ok: false, error: 'Verification widget could not mount. Please reopen the sign-in dialog.' };
        }
        containerEl.innerHTML = '';
        const verifier = new RecaptchaVerifier(auth, recaptchaContainerId, {
          size: 'invisible',
        });
        recaptchaVerifierRef.current = verifier;
        const confirmation = await signInWithPhoneNumber(auth, normalized, verifier);
        phoneConfirmationRef.current = confirmation;
        return { ok: true, normalizedPhone: normalized };
      } catch (err) {
        clearRecaptchaVerifier();
        return { ok: false, error: mapAuthError(err) };
      }
    },
    [clearNativePhoneListeners, clearRecaptchaVerifier, toast]
  );

  const verifyPhoneOtp = useCallback(
    async (rawCode: string, displayName?: string): Promise<{ ok: boolean; error?: string }> => {
      if (!auth) return { ok: false, error: 'Firebase Auth is not configured.' };
      const code = rawCode.trim().replace(/\D/g, '');
      if (code.length !== 6) {
        return { ok: false, error: 'Enter the 6-digit OTP code sent to your phone.' };
      }

      try {
        let signedUser: User;
        if (Capacitor.isNativePlatform()) {
          const verId = nativeVerificationIdRef.current;
          if (!verId) {
            return { ok: false, error: 'Verification session expired. Request a new OTP.' };
          }
          const credential = PhoneAuthProvider.credential(verId, code);
          const cred = await signInWithCredential(auth, credential);
          signedUser = cred.user;
        } else {
          const confirmation = phoneConfirmationRef.current;
          if (!confirmation) {
            return { ok: false, error: 'Verification session expired. Request a new OTP.' };
          }
          const cred = await confirmation.confirm(code);
          signedUser = cred.user;
        }

        const cleanName = displayName?.trim();
        if (cleanName && !signedUser.displayName) {
          try {
            await updateProfile(signedUser, { displayName: cleanName.slice(0, 80) });
            setUser({ ...signedUser } as User);
          } catch {
            // Non-blocking profile name update
          }
        }

        resetPhoneOtpFlow();
        setAuthModalOpen(false);
        toast('Signed in with phone number! Cloud sync active.', 'success');
        return { ok: true };
      } catch (err) {
        return { ok: false, error: mapAuthError(err) };
      }
    },
    [resetPhoneOtpFlow, toast]
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<{ ok: boolean; error?: string }> => {
    if (!auth) return { ok: false, error: 'Firebase Auth is not configured.' };
    if (!email.trim()) return { ok: false, error: 'Enter your email address first.' };
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true };
    } catch (err) {
      return { ok: false, error: mapAuthError(err) };
    }
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth?.currentUser) return;
    try {
      await sendEmailVerification(auth.currentUser);
      toast('Verification email sent. Check your inbox/spam folder.', 'success');
    } catch (err) {
      toast(mapAuthError(err), 'error');
    }
  }, [toast]);

  const refreshAuthUser = useCallback(async (): Promise<boolean> => {
    if (!auth?.currentUser) return false;
    try {
      await reload(auth.currentUser);
      await auth.currentUser.getIdToken(true);
      const updated = auth.currentUser;
      setUser({ ...updated } as User);
      if (isUserVerified(updated)) {
        await adoptLocalDataForUid(updated.uid);
        const now = new Date().toISOString();
        await upsertUserProfile({
          id: updated.uid,
          ownerId: updated.uid,
          uid: updated.uid,
          displayName: updated.displayName || updated.phoneNumber || 'JEE Aspirant',
          email: updated.email || undefined,
          phoneNumber: updated.phoneNumber || undefined,
          photoURL: updated.photoURL || undefined,
          targetExamYear: 2028,
          examName: 'JEE 2028',
          createdAt: now,
          updatedAt: now,
        });
        await flushSyncQueue();
        await pullFromCloud(() => void refreshData());
        toast('Email verified! Cloud sync is now active.', 'success');
        return true;
      }
      toast('Email is not verified yet. Open the link from your inbox.', 'info');
      return false;
    } catch (err) {
      toast(mapAuthError(err), 'error');
      return false;
    }
  }, [refreshData, toast]);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable('FirebaseAuthentication')) {
      try {
        await FirebaseAuthentication.signOut();
      } catch {
        // Proceed with JS sign-out even if native sign-out fails
      }
    }
    await signOut(auth);
    toast('Signed out. Local offline data remains saved.', 'info');
  }, [toast]);

  const syncNow = useCallback(async () => {
    if (!auth?.currentUser) {
      toast('Sign in to sync to the cloud.', 'info');
      setAuthModalOpen(true);
      return;
    }
    if (!isUserVerified(auth.currentUser)) {
      toast('Verify your account first to enable cloud sync.', 'info');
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
    authModalOpen,
    toasts,
    confirmState,
    navigate,
    openLecturePlayer,
    closeLecturePlayer,
    openPdfReader,
    closePdfReader,
    openAddLectureWizard,
    closeAddLectureWizard,
    openAuthModal: () => setAuthModalOpen(true),
    closeAuthModal: () => setAuthModalOpen(false),
    toggleTheme,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPhoneOtp,
    verifyPhoneOtp,
    resetPhoneOtpFlow,
    sendPasswordReset,
    resendVerificationEmail,
    refreshAuthUser,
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
