import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { isAllowedAdminEmail, sanitizeMediaUrl } from '../lib/domain';

interface AuthPagesProps {
  onNavigate: (path: string) => void;
}

export function AuthPages({ onNavigate }: AuthPagesProps) {
  const { sessionUser, loading, authError, signInWithGoogle, clearAuthError } = useAuth();
  const { siteSettings } = useSiteCatalog();

  const brandName = siteSettings.companyName || 'GrowMore';
  const logoSrc = siteSettings.logoUrl ? sanitizeMediaUrl(siteSettings.logoUrl, '') : '';

  useEffect(() => {
    if (sessionUser && isAllowedAdminEmail(sessionUser.email, sessionUser.emailVerified)) {
      onNavigate(sessionUser.destination);
    }
  }, [sessionUser, onNavigate]);

  const handleGoogleLogin = async () => {
    clearAuthError();
    const verified = await signInWithGoogle();
    if (verified && isAllowedAdminEmail(verified.email, verified.emailVerified)) {
      onNavigate(verified.destination);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-24">
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-8 shadow-sm space-y-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2.5">
            {logoSrc && (
              <img
                src={logoSrc}
                alt={`${brandName} logo`}
                className="h-7 w-auto max-w-[110px] object-contain rounded"
              />
            )}
            <span className="font-display text-lg font-extrabold tracking-tight text-[#101214] dark:text-white">
              {brandName}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#101214] dark:text-white">
            Admin Login
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-neutral-300">
            Sign in with your authorized Google account to access the Admin Panel.
          </p>
        </div>

        {authError && (
          <p
            role="alert"
            data-testid="login-error-message"
            className="rounded-xl border border-red-300 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm font-medium text-red-700 dark:text-red-300"
          >
            {authError}
          </p>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          data-testid="google-signin-button"
          className="w-full inline-flex items-center justify-center gap-3 py-3 px-4 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#101214] text-sm font-semibold text-[#101214] dark:text-white hover:bg-neutral-50 dark:hover:bg-neutral-900 disabled:opacity-60 transition-all shadow-xs"
        >
          <svg
            className="w-5 h-5 shrink-0"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{loading ? 'Signing in...' : 'Sign in with Google'}</span>
        </button>
      </div>
    </div>
  );
}
