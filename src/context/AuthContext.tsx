import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import {
  auth,
  connectGoogleWorkspaceScopes,
  ensureAuthPersistence,
  firebaseLogout,
  googleSignIn,
  resolveFirebaseRedirectSignIn,
  subscribeToAuth,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  ADMIN_ACCESS_DENIED_MESSAGE,
  isAllowedAdminEmail,
  mapGoogleLoginErrorMessage,
  normalizeEmail,
  resolveAccountDestination,
  UserRole,
} from '../lib/domain';
import {
  ensureBootstrappedAdminRecord,
  seedDemoWorkspaceIfEmpty,
  syncUserProfileToFirestore,
} from '../lib/firestoreRepo';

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
  signInWithGoogle: () => Promise<VerifiedSessionUser | null>;
  connectWorkspace: () => Promise<string>;
  getIdToken: () => Promise<string | null>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function buildAuthorizedAdminSession(user: User): VerifiedSessionUser {
  const email = normalizeEmail(user.email || '');
  const displayName = user.displayName || email.split('@')[0] || 'Admin';
  return {
    uid: user.uid,
    email,
    displayName,
    emailVerified: Boolean(user.emailVerified),
    role: 'SUPER_ADMIN',
    destination: resolveAccountDestination('SUPER_ADMIN'),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [sessionUser, setSessionUser] = useState<VerifiedSessionUser | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const inFlightVerificationRef = useRef<Map<string, Promise<VerifiedSessionUser>>>(new Map());

  const verifyAndSyncUser = useCallback(async (user: User): Promise<VerifiedSessionUser> => {
    const existingPromise = inFlightVerificationRef.current.get(user.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const work = (async () => {
      const verified = buildAuthorizedAdminSession(user);
      setSessionUser(verified);

      try {
        await ensureBootstrappedAdminRecord(verified.uid, verified.email);
      } catch (adminErr) {
        console.warn('Non-fatal super-admin record sync warning:', adminErr);
      }

      try {
        await syncUserProfileToFirestore({
          uid: verified.uid,
          displayName: verified.displayName,
          email: verified.email,
          role: verified.role,
        });
      } catch (syncErr) {
        console.warn('Non-fatal profile sync warning:', syncErr);
      }

      try {
        await seedDemoWorkspaceIfEmpty(verified.uid, verified.email);
      } catch (seedErr) {
        console.warn('Non-fatal demo seed warning:', seedErr);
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
    void testFirestoreConnection();
    void ensureAuthPersistence();

    resolveFirebaseRedirectSignIn()
      .then(async (redirectResult) => {
        if (!mounted || !redirectResult?.user) return;
        const { user, accessToken } = redirectResult;
        if (accessToken) {
          setWorkspaceToken(accessToken);
        }
        if (!isAllowedAdminEmail(user.email, Boolean(user.emailVerified))) {
          await firebaseLogout();
          if (mounted) {
            setFirebaseUser(null);
            setSessionUser(null);
            setAuthError(ADMIN_ACCESS_DENIED_MESSAGE);
          }
        }
      })
      .catch((err) => {
        if (mounted) {
          setAuthError(mapGoogleLoginErrorMessage(err));
        }
      });

    const unsub = subscribeToAuth(async (user, token) => {
      if (!mounted) return;
      setWorkspaceToken(token);

      if (!user) {
        setFirebaseUser(null);
        setSessionUser(null);
        setLoading(false);
        return;
      }

      if (!isAllowedAdminEmail(user.email, Boolean(user.emailVerified))) {
        await firebaseLogout();
        if (mounted) {
          setFirebaseUser(null);
          setSessionUser(null);
          setAuthError(ADMIN_ACCESS_DENIED_MESSAGE);
          setLoading(false);
        }
        return;
      }

      try {
        await verifyAndSyncUser(user);
        if (!mounted) return;
        setFirebaseUser(user);
      } catch (err) {
        console.warn('Admin session check warning:', err);
        if (mounted && !auth.currentUser) {
          setFirebaseUser(null);
          setSessionUser(null);
        }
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

  const signInWithGoogle = async (): Promise<VerifiedSessionUser | null> => {
    setAuthError(null);
    setLoading(true);
    try {
      const result = await googleSignIn(false);
      if (result.redirected || !result.user) {
        return null;
      }

      const user = result.user;
      if (!isAllowedAdminEmail(user.email, Boolean(user.emailVerified))) {
        await firebaseLogout();
        setFirebaseUser(null);
        setSessionUser(null);
        setAuthError(ADMIN_ACCESS_DENIED_MESSAGE);
        return null;
      }

      const verified = await verifyAndSyncUser(user);
      setFirebaseUser(user);
      setSessionUser(verified);
      return verified;
    } catch (err: any) {
      setAuthError(mapGoogleLoginErrorMessage(err));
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
    setFirebaseUser(null);
    setSessionUser(null);
    setWorkspaceToken(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        sessionUser,
        workspaceToken,
        loading,
        authError,
        signInWithGoogle,
        connectWorkspace,
        getIdToken,
        logout,
        clearAuthError: () => setAuthError(null),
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
