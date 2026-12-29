import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  CustomProvider,
  type AppCheck,
} from 'firebase/app-check';
import { FirebaseAppCheck } from '@capacitor-firebase/app-check';
import { Capacitor } from '@capacitor/core';
import firebaseConfig from '../firebase-applet-config.json';

export const isFirebaseConfigured = Boolean(
  firebaseConfig &&
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.firestoreDatabaseId
);

export type AppCheckProviderType = 'play-integrity' | 'recaptcha-enterprise' | 'unconfigured';

const resolvedRecaptchaSiteKey = String(
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY) ||
    firebaseConfig.recaptchaSiteKey ||
    ''
).trim();

let appInstance: FirebaseApp | null = null;
let appCheckInstance: AppCheck | null = null;
let activeAppCheckProvider: AppCheckProviderType = 'unconfigured';
let authInstance: Auth | null = null;
let firestoreInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;
let aiInstance: AI | null = null;

if (isFirebaseConfigured) {
  try {
    appInstance = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

    // Initialize Firebase App Check BEFORE Auth, Firestore, Storage, and AI Logic
    if (typeof window !== 'undefined') {
      try {
        const isNativeAndroid =
          Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';

        if (isNativeAndroid) {
          const nativeInitPromise = FirebaseAppCheck.initialize({
            debugToken: false,
            isTokenAutoRefreshEnabled: true,
          }).catch((err) => {
            console.warn('Native Play Integrity App Check init warning:', err);
          });

          appCheckInstance = initializeAppCheck(appInstance, {
            provider: new CustomProvider({
              getToken: async () => {
                await nativeInitPromise;
                const result = await FirebaseAppCheck.getToken({ forceRefresh: false });
                return {
                  token: result.token,
                  expireTimeMillis: result.expireTimeMillis ?? Date.now() + 3_600_000,
                };
              },
            }),
            isTokenAutoRefreshEnabled: true,
          });
          activeAppCheckProvider = 'play-integrity';
        } else if (resolvedRecaptchaSiteKey) {
          appCheckInstance = initializeAppCheck(appInstance, {
            provider: new ReCaptchaEnterpriseProvider(resolvedRecaptchaSiteKey),
            isTokenAutoRefreshEnabled: true,
          });
          activeAppCheckProvider = 'recaptcha-enterprise';
        } else {
          console.warn(
            'Firebase App Check web site key not configured yet. Set recaptchaSiteKey in firebase-applet-config.json or VITE_RECAPTCHA_ENTERPRISE_SITE_KEY.'
          );
        }
      } catch (appCheckError) {
        console.warn('Firebase App Check initialization warning:', appCheckError);
      }
    }

    authInstance = getAuth(appInstance);
    firestoreInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
    if (firebaseConfig.storageBucket) {
      storageInstance = getStorage(appInstance);
    }
    aiInstance = getAI(appInstance, { backend: new GoogleAIBackend() });
  } catch (error) {
    console.warn('Firebase initialization error:', error);
  }
}

export const app = appInstance;
export const appCheck = appCheckInstance;
export const appCheckProviderType: AppCheckProviderType = activeAppCheckProvider;
export const auth = authInstance;
export const db = firestoreInstance;
export const storage = storageInstance;
export const ai = aiInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export { firebaseConfig };

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.emailVerified ?? null,
      isAnonymous: currentUser?.isAnonymous ?? null,
      tenantId: currentUser?.tenantId ?? null,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testConnection(): Promise<'online' | 'offline' | 'unconfigured'> {
  if (!firestoreInstance) return 'unconfigured';
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 'offline';
  if (!auth?.currentUser) return 'online';
  if (connectionTested) return 'online';
  connectionTested = true;
  try {
    await getDocFromServer(doc(firestoreInstance, 'users', auth.currentUser.uid));
    return 'online';
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('the client is offline')) {
      console.error('Firebase connection offline — check configuration or network.');
      return 'offline';
    }
    return navigator.onLine ? 'online' : 'offline';
  }
}
