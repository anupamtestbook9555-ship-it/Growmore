import { getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  inMemoryPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  User,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  detectInAppBrowser,
  formatAuthErrorDetails,
  normalizeEmail,
  shouldFallbackToRedirect,
  SUPER_ADMIN_EMAIL,
} from './domain';

const clientEnv = (typeof import.meta !== 'undefined' && (import.meta as any).env) || {};
const envApiKey = String(clientEnv.VITE_FIREBASE_API_KEY || '').trim();
const validEnvApiKey = /^AIza[0-9A-Za-z_-]{20,}$/.test(envApiKey) ? envApiKey : '';

const resolvedFirebaseConfig = {
  apiKey: firebaseConfig.apiKey || validEnvApiKey,
  authDomain: firebaseConfig.authDomain || String(clientEnv.VITE_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: firebaseConfig.projectId || String(clientEnv.VITE_FIREBASE_PROJECT_ID || '').trim(),
  storageBucket:
    firebaseConfig.storageBucket || String(clientEnv.VITE_FIREBASE_STORAGE_BUCKET || '').trim(),
  messagingSenderId:
    firebaseConfig.messagingSenderId ||
    String(clientEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  appId: firebaseConfig.appId || String(clientEnv.VITE_FIREBASE_APP_ID || '').trim(),
};

const resolvedDatabaseId =
  firebaseConfig.firestoreDatabaseId || String(clientEnv.VITE_FIREBASE_DATABASE_ID || '').trim();

const app = initializeApp(resolvedFirebaseConfig);
export const db = getFirestore(app, resolvedDatabaseId);
export const auth = getAuth(app);
export const firebaseProjectId = resolvedFirebaseConfig.projectId;
export const firebaseAuthDomain = resolvedFirebaseConfig.authDomain;

export const REDIRECT_PENDING_STORAGE_KEY = 'gm_auth_redirect_pending';

export const WORKSPACE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/chat.spaces.readonly',
  'https://www.googleapis.com/auth/chat.messages.readonly',
  'https://www.googleapis.com/auth/chat.messages.create',
] as const;

const baseProvider = new GoogleAuthProvider();
baseProvider.setCustomParameters({ prompt: 'select_account' });

const workspaceProvider = new GoogleAuthProvider();
workspaceProvider.setCustomParameters({ prompt: 'select_account' });
WORKSPACE_SCOPES.forEach((scope) => workspaceProvider.addScope(scope));

// In-memory Workspace OAuth access token (never stored in localStorage/sessionStorage)
let cachedWorkspaceAccessToken: string | null = null;
let isSigningIn = false;
let persistencePromise: Promise<void> | null = null;

export function ensureAuthPersistence(): Promise<void> {
  if (persistencePromise) return persistencePromise;
  persistencePromise = (async () => {
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch {
      try {
        await setPersistence(auth, indexedDBLocalPersistence);
      } catch {
        try {
          await setPersistence(auth, browserSessionPersistence);
        } catch {
          // Non-fatal: continue with default memory persistence
        }
      }
    }
  })();
  return persistencePromise;
}

// Kick off persistence setup immediately on module load
void ensureAuthPersistence();

export function formatFirebaseAuthError(error: unknown) {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : '';
  return formatAuthErrorDetails(error, hostname, firebaseProjectId);
}

export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Firestore appears offline. Verify firebase-applet-config.json.');
      return false;
    }
    return true;
  }
}

export function subscribeToAuth(
  onUserChange: (user: User | null, workspaceToken: string | null) => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (!user && !isSigningIn) {
      cachedWorkspaceAccessToken = null;
    }
    onUserChange(user, cachedWorkspaceAccessToken);
  });
}

export async function resolveFirebaseRedirectSignIn(): Promise<{
  user: User;
  accessToken: string | null;
} | null> {
  await ensureAuthPersistence();
  const result = await getRedirectResult(auth);
  if (!result) return null;
  const credential = GoogleAuthProvider.credentialFromResult(result);
  if (credential?.accessToken) {
    cachedWorkspaceAccessToken = credential.accessToken;
  }
  return { user: result.user, accessToken: cachedWorkspaceAccessToken };
}

export async function emailPasswordSignIn(
  email: string,
  password: string
): Promise<User> {
  isSigningIn = true;
  const cleanEmail = normalizeEmail(email);
  try {
    await ensureAuthPersistence();
    try {
      const result = await signInWithEmailAndPassword(auth, cleanEmail, password);
      return result.user;
    } catch (signInErr: any) {
      const code = typeof signInErr?.code === 'string' ? signInErr.code : '';
      const isMissingOrInvalid =
        code === 'auth/user-not-found' || code === 'auth/invalid-credential';

      // Auto-provision primary Super Admin account on first login attempt if it does not exist yet
      if (isMissingOrInvalid && cleanEmail === normalizeEmail(SUPER_ADMIN_EMAIL)) {
        try {
          const created = await createUserWithEmailAndPassword(auth, cleanEmail, password);
          return created.user;
        } catch (createErr: any) {
          if (createErr?.code === 'auth/email-already-in-use') {
            throw signInErr;
          }
          throw createErr;
        }
      }

      throw signInErr;
    }
  } finally {
    isSigningIn = false;
  }
}

/**
 * Provisions a Firebase Auth Email/Password user on an isolated secondary app instance
 * with in-memory persistence so the active administrator's session is never interrupted.
 */
export async function provisionAdminAuthAccount(
  email: string,
  password: string
): Promise<{ uid: string; email: string }> {
  const appName = 'growmore-admin-provisioner';
  const existingApp = getApps().find((a) => a.name === appName);
  const secondaryApp = existingApp || initializeApp(resolvedFirebaseConfig, appName);
  const secondaryAuth = getAuth(secondaryApp);
  await setPersistence(secondaryAuth, inMemoryPersistence);

  const normalizedEmail = email.trim().toLowerCase();
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, normalizedEmail, password);
    const uid = cred.user.uid;
    await secondaryAuth.signOut();
    return { uid, email: normalizedEmail };
  } catch (err: any) {
    if (err?.code === 'auth/email-already-in-use') {
      try {
        const existingCred = await signInWithEmailAndPassword(
          secondaryAuth,
          normalizedEmail,
          password
        );
        const uid = existingCred.user.uid;
        await secondaryAuth.signOut();
        return { uid, email: normalizedEmail };
      } catch {
        throw new Error(
          'An account with this email already exists. Enter its existing password to re-authorize admin access, or use a different email.'
        );
      }
    }
    if (err?.code === 'auth/weak-password') {
      throw new Error('Password must be at least 6 characters long.');
    }
    if (err?.code === 'auth/invalid-email') {
      throw new Error('Please enter a valid email address.');
    }
    if (err?.code === 'auth/operation-not-allowed') {
      throw new Error(
        'Email/Password sign-in is not enabled yet in Firebase Authentication.'
      );
    }
    throw new Error(err?.message || 'Could not create admin authentication account.');
  }
}

export async function googleSignIn(includeWorkspaceScopes = false): Promise<{
  user: User | null;
  accessToken: string | null;
  redirected?: boolean;
}> {
  isSigningIn = true;
  try {
    await ensureAuthPersistence();
    const provider = includeWorkspaceScopes ? workspaceProvider : baseProvider;
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const inApp = detectInAppBrowser(ua);

    if (inApp.isInApp) {
      const err: any = new Error(
        `Google blocks OAuth sign-in inside ${inApp.appName || 'in-app'} browsers.`
      );
      err.code = 'auth/disallowed-useragent';
      throw err;
    }

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (includeWorkspaceScopes && credential?.accessToken) {
        cachedWorkspaceAccessToken = credential.accessToken;
      }
      return { user: result.user, accessToken: cachedWorkspaceAccessToken };
    } catch (err: any) {
      const code = typeof err?.code === 'string' ? err.code : '';
      const isTopLevelWindow = typeof window !== 'undefined' && window.self === window.top;

      if (shouldFallbackToRedirect(code, ua, isTopLevelWindow)) {
        try {
          window.sessionStorage.setItem(REDIRECT_PENDING_STORAGE_KEY, '1');
        } catch {
          // Ignore storage errors in restricted modes
        }
        await signInWithRedirect(auth, provider);
        return { user: null, accessToken: null, redirected: true };
      }
      throw err;
    }
  } finally {
    isSigningIn = false;
  }
}

export async function connectGoogleWorkspaceScopes(): Promise<string> {
  const { accessToken, redirected } = await googleSignIn(true);
  if (redirected) {
    throw new Error('Redirecting to Google to authorize Workspace permissions...');
  }
  if (!accessToken) {
    throw new Error('Could not obtain Google Workspace access token from popup.');
  }
  return accessToken;
}

export function getCachedWorkspaceToken(): string | null {
  return cachedWorkspaceAccessToken;
}

export async function firebaseLogout(): Promise<void> {
  cachedWorkspaceAccessToken = null;
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(REDIRECT_PENDING_STORAGE_KEY);
    }
  } catch {
    // Ignore
  }
  await auth.signOut();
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
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
