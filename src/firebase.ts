import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer, type Firestore } from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';

export const isFirebaseConfigured = Boolean(
  firebaseConfig &&
  firebaseConfig.apiKey &&
  firebaseConfig.projectId &&
  firebaseConfig.firestoreDatabaseId
);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let firestoreInstance: Firestore | null = null;
let storageInstance: FirebaseStorage | null = null;

if (isFirebaseConfigured) {
  try {
    appInstance = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    authInstance = getAuth(appInstance);
    firestoreInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
    if (firebaseConfig.storageBucket) {
      storageInstance = getStorage(appInstance);
    }
  } catch (error) {
    console.warn('Firebase initialization error:', error);
  }
}

export const app = appInstance;
export const auth = authInstance;
export const db = firestoreInstance;
export const storage = storageInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export { firebaseConfig };

export function isUserVerified(
  user: { emailVerified?: boolean | null; phoneNumber?: string | null } | null | undefined
): boolean {
  return Boolean(user && (user.emailVerified || user.phoneNumber));
}

export function getUserContactLabel(
  user: { email?: string | null; phoneNumber?: string | null } | null | undefined
): string {
  if (!user) return '';
  return user.email || user.phoneNumber || '';
}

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
