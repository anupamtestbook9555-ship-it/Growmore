import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthPagesProps {
  mode: 'login' | 'register' | 'forgot-password';
  onNavigate: (path: string) => void;
}

export function GoogleSignInButton({
  onClick,
  disabled,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="gsi-material-button"
    >
      <div className="gsi-material-button-state" />
      <div className="gsi-material-button-content-wrapper">
        <div className="gsi-material-button-icon">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        </div>
        <span className="gsi-material-button-contents">{label}</span>
      </div>
    </button>
  );
}

export function AuthPages({ mode, onNavigate }: AuthPagesProps) {
  const { sessionUser, loading, authError, signInWithGoogle, clearAuthError } = useAuth();
  const [companyName, setCompanyName] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (sessionUser) {
      onNavigate(sessionUser.destination);
    }
  }, [sessionUser, onNavigate]);

  const handleLogin = async () => {
    setLocalError(null);
    clearAuthError();
    const verified = await signInWithGoogle(false);
    if (verified) {
      onNavigate(verified.destination);
    }
  };

  const handleClientRegister = async () => {
    setLocalError(null);
    clearAuthError();
    if (!termsAccepted) {
      setLocalError('Please accept the Service Terms & Privacy Policy before registering.');
      return;
    }
    const verified = await signInWithGoogle(false, companyName.trim());
    if (verified) {
      onNavigate(verified.destination);
    }
  };

  if (mode === 'forgot-password') {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-8 space-y-5">
          <h1 className="font-display text-2xl font-bold">Account Recovery</h1>
          <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            GrowMore uses verified Google Sign-In for all client and administrator accounts. If you are locked out of your Google account, recover access directly through Google Account Recovery, or contact your GrowMore administrator for assistance.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="w-full py-2.5 rounded-xl gm-btn-primary text-sm font-semibold"
          >
            Back to Sign In
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#20252B] p-8 space-y-6">
        <div className="space-y-2">
          <p className="font-mono text-xs text-[#777F89]">
            {mode === 'register' ? 'Account Registration' : 'GrowMore Authentication'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">
            {mode === 'register' ? 'Create GrowMore Account' : 'Sign in to GrowMore'}
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-neutral-300 leading-relaxed">
            {mode === 'register'
              ? 'Public registration creates a verified GrowMore client account and returns you to the public site.'
              : 'Sign in with Google for your GrowMore client account or authorized administrator console.'}
          </p>
        </div>

        {mode === 'register' && (
          <div className="space-y-4">
            <div>
              <label htmlFor="reg-company" className="block text-xs font-medium mb-1.5">
                Company / Organization Name (Optional)
              </label>
              <input
                id="reg-company"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Ventures Pvt Ltd"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214]"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#4B5563] dark:text-neutral-300">
              <input
                type="checkbox"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                I accept the GrowMore Service Terms and Privacy Policy.
              </span>
            </label>
          </div>
        )}

        <GoogleSignInButton
          onClick={mode === 'register' ? handleClientRegister : handleLogin}
          disabled={loading}
          label={
            loading
              ? 'Verifying account...'
              : mode === 'register'
              ? 'Register with Google'
              : 'Sign in with Google'
          }
        />

        {(localError || authError) && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400 font-medium">
            {localError || authError}
          </p>
        )}

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-[#F8FAFC] dark:bg-[#101214] p-4 flex items-start gap-3 text-xs text-[#4B5563] dark:text-neutral-300">
          <ShieldCheck className="w-4 h-4 gm-accent-text mt-0.5 shrink-0" />
          <span>
            Role access is server-controlled. Only explicitly allowlisted emails can access administrative dashboards.
          </span>
        </div>

        <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs">
          {mode === 'register' ? (
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="font-semibold text-[#3B82F6] hover:underline"
            >
              Already have an account? Sign in
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('/register')}
                className="font-semibold text-[#3B82F6] hover:underline"
              >
                New client? Register here
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/forgot-password')}
                className="text-[#777F89] hover:text-[#101214] dark:hover:text-white"
              >
                Account recovery
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
