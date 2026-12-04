import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  auth,
  connectGoogleWorkspaceScopes,
  db,
  emailPasswordSignIn,
  ensureAuthPersistence,
  firebaseLogout,
  subscribeToAuth,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  classifySessionVerificationResponse,
  isPrivilegedRole,
  mapLoginErrorMessage,
  normalizeEmail,
  resolveAccountDestination,
  resolveVerifiedAdminRole,
  SUPER_ADMIN_EMAIL,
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
  signInWithEmail: (email: string, password: string) => Promise<VerifiedSessionUser | null>;
  connectWorkspace: () => Promise<string>;
  getIdToken: () => Promise<string | null>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function resolveVerifiedSessionUser(user: User): Promise<VerifiedSessionUser> {
  const fallbackEmail = normalizeEmail(user.email || '');
  const fallbackDisplayName = user.displayName || fallbackEmail.split('@')[0] || 'Admin';

  // 1. Check cloud Firestore /admins/{uid} record first (real-time Manage Admins source of truth)
  let adminDocData: { role?: string; status?: string } | null = null;
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    if (adminSnap.exists()) {
      const data = adminSnap.data();
      adminDocData = {
        role: typeof data?.role === 'string' ? data.role : undefined,
        status: typeof data?.status === 'string' ? data.status : undefined,
      };
    }
  } catch {
    // Fall through to allowlist/backend verification if admin doc lookup is unavailable
  }

  let resolvedRole: UserRole = resolveVerifiedAdminRole({
    email: fallbackEmail,
    emailVerified: Boolean(user.emailVerified),
    adminDoc: adminDocData,
    superAdminEmail: SUPER_ADMIN_EMAIL,
  });

  // 2. If not yet in Firestore /admins/{uid} and not bootstrapped super admin, check optional backend session allowlist
  if (!isPrivilegedRole(resolvedRole) && !adminDocData) {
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
        const serverRole = data.role as UserRole;
        if (isPrivilegedRole(serverRole)) {
          resolvedRole = serverRole;
        }
      }
    } catch {
      // Static hosting (e.g. Vercel without serverless env) relies solely on Firebase Auth + Firestore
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

  const inFlightVerificationRef = useRef<Map<string, Promise<VerifiedSessionUser>>>(new Map());

  const verifyAndSyncUser = useCallback(async (user: User): Promise<VerifiedSessionUser> => {
    const existingPromise = inFlightVerificationRef.current.get(user.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const work = (async () => {
      const verified = await resolveVerifiedSessionUser(user);
      if (!isPrivilegedRole(verified.role)) {
        return verified;
      }

      setSessionUser(verified);

      if (verified.role === 'SUPER_ADMIN') {
        try {
          await ensureBootstrappedAdminRecord(verified.uid, verified.email);
        } catch (adminErr) {
          console.warn('Non-fatal super-admin record sync warning:', adminErr);
        }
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
    void testFirestoreConnection();
    void ensureAuthPersistence();

    const unsub = subscribeToAuth(async (user, token) => {
      if (!mounted) return;
      setWorkspaceToken(token);

      if (!user) {
        setFirebaseUser(null);
        setSessionUser(null);
        setLoading(false);
        return;
      }

      try {
        const verified = await verifyAndSyncUser(user);
        if (!mounted) return;

        if (!isPrivilegedRole(verified.role)) {
          // Enforce admin-only access: reject & sign out non-admin or revoked accounts
          await firebaseLogout();
          if (mounted) {
            setFirebaseUser(null);
            setSessionUser(null);
          }
          return;
        }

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

  const signInWithEmail = async (
    email: string,
    password: string
  ): Promise<VerifiedSessionUser | null> => {
    setAuthError(null);
    setLoading(true);
    try {
      const user = await emailPasswordSignIn(email, password);
      const verified = await verifyAndSyncUser(user);

      if (!isPrivilegedRole(verified.role)) {
        await firebaseLogout();
        setFirebaseUser(null);
        setSessionUser(null);
        setAuthError(mapLoginErrorMessage({ code: 'auth/unauthorized-admin' }));
        return null;
      }

      setFirebaseUser(user);
      setSessionUser(verified);
      return verified;
    } catch (err: any) {
      setAuthError(mapLoginErrorMessage(err));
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
        signInWithEmail,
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
