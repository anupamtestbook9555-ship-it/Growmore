import React, { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSiteCatalog } from '../context/SiteCatalogContext';
import { sanitizeMediaUrl } from '../lib/domain';

interface AuthPagesProps {
  onNavigate: (path: string) => void;
}

export function AuthPages({ onNavigate }: AuthPagesProps) {
  const { sessionUser, loading, authError, signInWithEmail, clearAuthError } = useAuth();
  const { siteSettings } = useSiteCatalog();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const brandName = siteSettings.companyName || 'GrowMore';
  const logoSrc = siteSettings.logoUrl ? sanitizeMediaUrl(siteSettings.logoUrl, '') : '';

  useEffect(() => {
    if (sessionUser) {
      onNavigate(sessionUser.destination);
    }
  }, [sessionUser, onNavigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    clearAuthError();

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setLocalError('Please enter your password.');
      return;
    }

    const verified = await signInWithEmail(cleanEmail, password);
    if (verified) {
      onNavigate(verified.destination);
    }
  };

  const displayError = localError || authError;

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:py-20">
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
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="admin-login-email"
              className="block text-xs font-semibold text-[#101214] dark:text-neutral-200 mb-1.5"
            >
              Email
            </label>
            <input
              id="admin-login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (localError) setLocalError(null);
                if (authError) clearAuthError();
              }}
              placeholder="admin@gmail.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-700/40"
            />
          </div>

          <div>
            <label
              htmlFor="admin-login-password"
              className="block text-xs font-semibold text-[#101214] dark:text-neutral-200 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="admin-login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (localError) setLocalError(null);
                  if (authError) clearAuthError();
                }}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] text-[#101214] dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-700/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-[#777F89] hover:text-[#101214] dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {displayError && (
            <p
              role="alert"
              data-testid="login-error-message"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/30 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {displayError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            data-testid="admin-login-submit"
            className="w-full py-2.5 px-4 rounded-xl gm-btn-primary text-sm font-semibold disabled:opacity-60 transition-all"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
