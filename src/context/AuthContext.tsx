import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  connectGoogleWorkspaceScopes,
  db,
  ensureAuthPersistence,
  firebaseLogout,
  formatFirebaseAuthError,
  googleSignIn,
  REDIRECT_PENDING_STORAGE_KEY,
  resolveFirebaseRedirectSignIn,
  subscribeToAuth,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  classifySessionVerificationResponse,
  FormattedAuthError,
  normalizeEmail,
  resolveAccountDestination,
  resolveRoleFromAllowlist,
  UserRole,
} from '../lib/domain';
import { seedDemoWorkspaceIfEmpty, syncUserProfileToFirestore } from '../lib/firestoreRepo';

export interface VerifiedSessionUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  role: UserRole;
  destination: '/admin/dashboard' | '/';
}

interface AuthContextValue {
  firebaseUser: User | null;
  sessionUser: VerifiedSessionUser | null;
  workspaceToken: string | null;
  loading: boolean;
  authError: string | null;
  authErrorDetails: FormattedAuthError | null;
  signInWithGoogle: (includeWorkspace?: boolean, companyName?: string) => Promise<VerifiedSessionUser | null>;
  connectWorkspace: () => Promise<string>;
  getIdToken: () => Promise<string | null>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
  consumeRedirectNavigation: () => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function resolveVerifiedSessionUser(user: User): Promise<VerifiedSessionUser> {
  const fallbackEmail = normalizeEmail(user.email || '');
  const fallbackDisplayName = user.displayName || fallbackEmail.split('@')[0] || 'User';

  // 1. Primary path: verify Firebase ID token & allowlist role with backend (/api/auth/session)
  try {
    const idToken = await user.getIdToken();
    const res = await fetch('/api/auth/session', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    const outcome = classifySessionVerificationResponse(
      res.status,
      res.headers.get('content-type')
    );

    if (outcome === 'ok') {
      const data = await res.json();
      const role = data.role as UserRole;
      return {
        uid: data.uid,
        email: data.email,
        displayName: user.displayName || data.name || data.email,
        emailVerified: Boolean(data.emailVerified),
        role,
        destination: data.destination || resolveAccountDestination(role),
      };
    }

    if (outcome === 'unauthorized') {
      const err: any = new Error('Could not verify account session with authentication server.');
      err.code = 'auth/session-unauthorized';
      throw err;
    }
    // outcome === 'unavailable' falls through to Firebase-verified identity + Firestore admin lookup
  } catch (err: any) {
    if (err?.code === 'auth/session-unauthorized') {
      throw err;
    }
  }

  // 2. Resilient fallback when /api/auth/session is unavailable (e.g., static hosting)
  let resolvedRole: UserRole = resolveRoleFromAllowlist(
    fallbackEmail,
    Boolean(user.emailVerified),
    []
  );

  if (resolvedRole === 'CLIENT' && user.emailVerified) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      if (adminSnap.exists()) {
        const adminData = adminSnap.data();
        if (
          adminData?.status === 'active' &&
          (adminData.role === 'SUPER_ADMIN' ||
            adminData.role === 'ADMIN' ||
            adminData.role === 'TEAM_MEMBER')
        ) {
          resolvedRole = adminData.role;
        }
      }
    } catch {
      // Non-fatal: Firestore rules remain authoritative on all reads/writes
    }
  }

  return {
    uid: user.uid,
    email: fallbackEmail,
    displayName: fallbackDisplayName,
    emailVerified: Boolean(user.emailVerified),
    role: resolvedRole,
    destination: resolveAccountDestination(resolvedRole),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [sessionUser, setSessionUser] = useState<VerifiedSessionUser | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorDetails, setAuthErrorDetails] = useState<FormattedAuthError | null>(null);
  const [redirectNavReady, setRedirectNavReady] = useState(false);

  const inFlightVerificationRef = useRef<Map<string, Promise<VerifiedSessionUser>>>(new Map());
  const pendingCompanyNameRef = useRef<string | undefined>(undefined);

  const verifyAndSyncUser = useCallback(async (
    user: User,
    companyName?: string
  ): Promise<VerifiedSessionUser> => {
    const existingPromise = inFlightVerificationRef.current.get(user.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const work = (async () => {
      const verified = await resolveVerifiedSessionUser(user);
      setSessionUser(verified);

      const effectiveCompany = companyName ?? pendingCompanyNameRef.current;
      pendingCompanyNameRef.current = undefined;

      // Sync profile & seed demo workspace non-fatally so Firestore hiccups never block login
      try {
        await syncUserProfileToFirestore({
          uid: verified.uid,
          displayName: verified.displayName,
          email: verified.email,
          role: verified.role,
          companyName: effectiveCompany,
        });
      } catch (syncErr) {
        console.warn('Non-fatal profile sync warning:', syncErr);
      }

      if (verified.role === 'SUPER_ADMIN') {
        try {
          await seedDemoWorkspaceIfEmpty(verified.uid, verified.email);
        } catch (seedErr) {
          console.warn('Non-fatal demo seed warning:', seedErr);
        }
      }

      return verified;
    })();

    inFlightVerificationRef.current.set(user.uid, work);
    try {
      return await work;
    } finally {
      inFlightVerificationRef.current.delete(user.uid);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    let redirectDone = false;

    void testFirestoreConnection();

    const redirectPromise = ensureAuthPersistence()
      .then(() => resolveFirebaseRedirectSignIn())
      .then(async (res) => {
        if (!mounted) return;
        if (res?.accessToken) {
          setWorkspaceToken(res.accessToken);
        }
        if (res?.user) {
          setFirebaseUser(res.user);
          await verifyAndSyncUser(res.user);
          setRedirectNavReady(true);
        } else {
          try {
            if (window.sessionStorage.getItem(REDIRECT_PENDING_STORAGE_KEY) === '1' && auth.currentUser) {
              setRedirectNavReady(true);
            }
          } catch {
            // Ignore
          }
        }
      })
      .catch((err) => {
        if (!mounted) return;
        const formatted = formatFirebaseAuthError(err);
        console.error('Redirect sign-in error:', err);
        setAuthError(formatted.message);
        setAuthErrorDetails(formatted);
      })
      .finally(() => {
        redirectDone = true;
        if (mounted && !auth.currentUser) {
          setLoading(false);
        }
      });

    const unsub = subscribeToAuth(async (user, token) => {
      if (!mounted) return;
      setFirebaseUser(user);
      setWorkspaceToken(token);

      if (!user) {
        setSessionUser(null);
        await redirectPromise;
        if (mounted && redirectDone && !auth.currentUser) {
          setLoading(false);
        }
        return;
      }

      try {
        await verifyAndSyncUser(user);
        try {
          if (window.sessionStorage.getItem(REDIRECT_PENDING_STORAGE_KEY) === '1') {
            setRedirectNavReady(true);
          }
        } catch {
          // Ignore
        }
      } catch (err: any) {
        console.error('Session verification error:', err);
        const formatted = formatFirebaseAuthError(err);
        setAuthError(formatted.message);
        setAuthErrorDetails(formatted);
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, [verifyAndSyncUser]);

  const consumeRedirectNavigation = useCallback(() => {
    if (!redirectNavReady) return false;
    setRedirectNavReady(false);
    try {
      window.sessionStorage.removeItem(REDIRECT_PENDING_STORAGE_KEY);
    } catch {
      // Ignore
    }
    return true;
  }, [redirectNavReady]);

  const signInWithGoogle = async (
    includeWorkspace = false,
    companyName?: string
  ): Promise<VerifiedSessionUser | null> => {
    setAuthError(null);
    setAuthErrorDetails(null);
    setLoading(true);
    pendingCompanyNameRef.current = companyName;
    try {
      const { user, accessToken, redirected } = await googleSignIn(includeWorkspace);
      if (redirected || !user) {
        return null;
      }
      if (accessToken) {
        setWorkspaceToken(accessToken);
      }
      setFirebaseUser(user);
      return await verifyAndSyncUser(user, companyName);
    } catch (err: any) {
      pendingCompanyNameRef.current = undefined;
      const formatted = formatFirebaseAuthError(err);
      setAuthError(formatted.message);
      setAuthErrorDetails(formatted);
      return null;
    } finally {
      setLoading(false);
    }
  };

  const connectWorkspace = async (): Promise<string> => {
    const token = await connectGoogleWorkspaceScopes();
    setWorkspaceToken(token);
    return token;
  };

  const getIdToken = async (): Promise<string | null> => {
    if (!firebaseUser) return null;
    return firebaseUser.getIdToken();
  };

  const logout = async () => {
    await firebaseLogout();
    setSessionUser(null);
    setWorkspaceToken(null);
    setRedirectNavReady(false);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        sessionUser,
        workspaceToken,
        loading,
        authError,
        authErrorDetails,
        signInWithGoogle,
        connectWorkspace,
        getIdToken,
        logout,
        clearAuthError: () => {
          setAuthError(null);
          setAuthErrorDetails(null);
        },
        consumeRedirectNavigation,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
