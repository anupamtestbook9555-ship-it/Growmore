import React, { createContext, useContext, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  connectGoogleWorkspaceScopes,
  firebaseLogout,
  googleSignIn,
  subscribeToAuth,
  testFirestoreConnection,
} from '../lib/firebase';
import { resolveAccountDestination, UserRole } from '../lib/domain';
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
  signInWithGoogle: (includeWorkspace?: boolean, companyName?: string) => Promise<VerifiedSessionUser | null>;
  connectWorkspace: () => Promise<string>;
  getIdToken: () => Promise<string | null>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [sessionUser, setSessionUser] = useState<VerifiedSessionUser | null>(null);
  const [workspaceToken, setWorkspaceToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();

    const unsub = subscribeToAuth(async (user, token) => {
      setFirebaseUser(user);
      setWorkspaceToken(token);

      if (!user) {
        setSessionUser(null);
        setLoading(false);
        return;
      }

      try {
        const idToken = await user.getIdToken();
        const res = await fetch('/api/auth/session', {
          headers: { Authorization: `Bearer ${idToken}` },
        });
        if (!res.ok) {
          throw new Error('Could not verify account role with server.');
        }
        const data = await res.json();
        const verified: VerifiedSessionUser = {
          uid: data.uid,
          email: data.email,
          displayName: user.displayName || data.name || data.email,
          emailVerified: Boolean(data.emailVerified),
          role: data.role,
          destination: data.destination || resolveAccountDestination(data.role),
        };
        setSessionUser(verified);

        await syncUserProfileToFirestore({
          uid: verified.uid,
          displayName: verified.displayName,
          email: verified.email,
          role: verified.role,
        });

        if (verified.role === 'SUPER_ADMIN') {
          await seedDemoWorkspaceIfEmpty(verified.uid, verified.email);
        }
      } catch (err: any) {
        console.error('Session verification error:', err);
        setAuthError(err?.message || 'Authentication verification failed.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, []);

  const signInWithGoogle = async (
    includeWorkspace = false,
    companyName?: string
  ): Promise<VerifiedSessionUser | null> => {
    setAuthError(null);
    setLoading(true);
    try {
      const { user, accessToken } = await googleSignIn(includeWorkspace);
      if (accessToken) {
        setWorkspaceToken(accessToken);
      }
      const idToken = await user.getIdToken();
      const res = await fetch('/api/auth/session', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!res.ok) {
        throw new Error('Server role verification failed.');
      }
      const data = await res.json();
      const verified: VerifiedSessionUser = {
        uid: data.uid,
        email: data.email,
        displayName: user.displayName || data.name || data.email,
        emailVerified: Boolean(data.emailVerified),
        role: data.role,
        destination: data.destination || resolveAccountDestination(data.role),
      };
      setSessionUser(verified);
      await syncUserProfileToFirestore({
        uid: verified.uid,
        displayName: verified.displayName,
        email: verified.email,
        role: verified.role,
        companyName,
      });
      if (verified.role === 'SUPER_ADMIN') {
        await seedDemoWorkspaceIfEmpty(verified.uid, verified.email);
      }
      return verified;
    } catch (err: any) {
      const message = err?.message || 'Sign-in cancelled or failed.';
      setAuthError(message);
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
