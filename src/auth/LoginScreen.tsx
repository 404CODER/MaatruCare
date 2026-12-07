import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Baby,
  CheckCircle2,
  ExternalLink,
  Info,
  Loader2,
  Lock,
  Mail,
  Phone,
  QrCode,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { InstallAppButton } from '@/pwa/components/InstallAppButton';
import { PublicNavbar } from '@/shared/components/PublicNavbar';
import type { UserRole } from '@/shared/types/unified';
import { formatOAuthErrorMessage, useAuth } from './AuthContext';

interface LoginScreenProps {
  initialMode?: 'signin' | 'signup';
}

const GoogleLogo: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    aria-hidden="true"
    focusable="false"
  >
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

export const LoginScreen: React.FC<LoginScreenProps> = ({ initialMode = 'signin' }) => {
  const {
    session,
    authLoading,
    googleOAuthPending,
    googleOAuthNotice,
    clearGoogleOAuthNotice,
    signInWithSupabase,
    signUpWithSupabase,
    signInWithGoogle,
    resetGoogleOAuthState,
    consumeIncompleteGoogleOAuthNotice,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialRole: UserRole =
    searchParams.get('role') === 'asha' ? 'asha' : 'patient';

  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [externalOAuthUrl, setExternalOAuthUrl] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    const roleParam = searchParams.get('role');
    if (roleParam === 'asha' || roleParam === 'patient') {
      setSelectedRole(roleParam);
    }
  }, [searchParams]);

  // Reset stale Google OAuth loading state on mount, check OAuth return errors, and surface incomplete-redirect notices.
  useEffect(() => {
    const incompleteNotice = consumeIncompleteGoogleOAuthNotice();
    resetGoogleOAuthState();

    // Check query/hash for direct OAuth error returned to /login
    const rawHash = window.location.hash.startsWith('#')
      ? window.location.hash.slice(1)
      : window.location.hash;
    const hashParams = new URLSearchParams(rawHash);
    const urlError = searchParams.get('error') || hashParams.get('error');
    const urlErrorCode = searchParams.get('error_code') || hashParams.get('error_code');
    const urlErrorDesc =
      searchParams.get('error_description') || hashParams.get('error_description');

    if (urlError || urlErrorCode || urlErrorDesc) {
      const msg = formatOAuthErrorMessage(urlError, urlErrorCode, urlErrorDesc);
      setNotice(msg);
      const preservedRole = searchParams.get('role');
      const cleanPath = preservedRole
        ? `${window.location.pathname}?role=${encodeURIComponent(preservedRole)}`
        : window.location.pathname;
      window.history.replaceState({}, document.title, cleanPath);
      return;
    }

    const state = location.state as { authError?: string; authNotice?: string } | null;
    if (state?.authError && typeof state.authError === 'string') {
      setError(state.authError);
      return;
    }
    if (state?.authNotice && typeof state.authNotice === 'string') {
      setNotice(state.authNotice);
      return;
    }

    // If user used browser Back or returned after starting a Google redirect without completing callback
    if (incompleteNotice) {
      setNotice(incompleteNotice);
    }
  }, [consumeIncompleteGoogleOAuthNotice, location.state, resetGoogleOAuthState, searchParams]);

  // Surface timeout / visibility / focus / back-navigation notices emitted by AuthContext
  useEffect(() => {
    if (googleOAuthNotice) {
      setNotice(googleOAuthNotice);
      clearGoogleOAuthNotice();
    }
  }, [clearGoogleOAuthNotice, googleOAuthNotice]);

  // Handle bfcache and back_forward navigation restores directly inside LoginScreen
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      const navEntry = performance.getEntriesByType?.('navigation')?.[0] as
        | PerformanceNavigationTiming
        | undefined;
      const isBackForward = navEntry?.type === 'back_forward';
      if (event.persisted || isBackForward) {
        const hadPending = googleOAuthPending;
        const staleNotice = consumeIncompleteGoogleOAuthNotice();
        resetGoogleOAuthState();
        if (hadPending || staleNotice) {
          setNotice(
            staleNotice ||
              'Google sign-in was cancelled. You can try again or sign in with your email and password.',
          );
        }
      }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, [consumeIncompleteGoogleOAuthNotice, googleOAuthPending, resetGoogleOAuthState]);

  useEffect(() => {
    if (!authLoading && session) {
      navigate(session.role === 'asha' ? '/asha' : '/patient', { replace: true });
    }
  }, [authLoading, session, navigate]);

  const cancelPendingGoogleIfNeeded = () => {
    if (googleOAuthPending) {
      resetGoogleOAuthState();
    }
  };

  const handleGoogleContinue = async () => {
    if (googleOAuthPending || submitting) return;
    setError(null);
    setNotice(null);
    clearGoogleOAuthNotice();
    setExternalOAuthUrl(null);
    setInfoMessage(null);

    try {
      const result = await signInWithGoogle({
        role: selectedRole,
        mode,
      });
      if (result.ok === false) {
        if (result.cancelled) {
          setNotice(result.error);
        } else {
          setError(result.error);
        }
        setExternalOAuthUrl(result.externalUrl ?? null);
      }
    } catch {
      resetGoogleOAuthState();
      setError('Unable to start Google sign-in. Please try again or use your email and password.');
    }
  };

  const handleCancelGoogle = () => {
    resetGoogleOAuthState();
    setNotice('Google sign-in was cancelled. You can try again or sign in with your email and password.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    // Allow immediate switch to email/password login even if Google OAuth redirect was pending.
    cancelPendingGoogleIfNeeded();
    setError(null);
    setNotice(null);
    setExternalOAuthUrl(null);
    setInfoMessage(null);
    setSubmitting(true);

    try {
      const result =
        mode === 'signin'
          ? await signInWithSupabase({
              email,
              password,
              role: selectedRole,
            })
          : await signUpWithSupabase({
              email,
              password,
              fullName,
              role: selectedRole,
              phone,
            });

      if (result.ok === false) {
        setError(result.error);
        return;
      }

      if ('requiresEmailConfirmation' in result) {
        setInfoMessage(result.message);
        setMode('signin');
        setPassword('');
        return;
      }

      navigate(result.session.role === 'asha' ? '/asha' : '/patient', {
        replace: true,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)] overflow-x-clip">
      <a href="#login-main" className="nurture-skip-link">
        Skip to main content
      </a>

      <PublicNavbar />

      {/* Main Content — auth form appears FIRST on mobile for instant above-the-fold access */}
      <main id="login-main" className="flex-1 flex items-start lg:items-center justify-center px-4 sm:px-6 py-5 sm:py-8 lg:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mhc-fade-up">
          {/* Auth Form Card (First on mobile, right on desktop) */}
          <div className="order-1 lg:order-2 lg:col-span-7 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-[var(--radius-xl)] p-5 sm:p-8 shadow-[var(--shadow-sm)]">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--color-text-primary)] tracking-[-0.015em]">
                  {mode === 'signin' ? 'Sign in to MaatruCare' : 'Create your account'}
                </h1>
                <p className="mt-1 text-xs sm:text-sm text-[var(--color-text-secondary)]">
                  {mode === 'signin'
                    ? 'Continue with Google or use your email and password.'
                    : 'Continue with Google or register with email and password.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Authentication mode"
                className="inline-flex self-start p-1 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-sunken)] border border-[var(--color-border-subtle)] shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => {
                    cancelPendingGoogleIfNeeded();
                    setMode('signin');
                    setError(null);
                    setNotice(null);
                    setExternalOAuthUrl(null);
                    setInfoMessage(null);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'signin'
                      ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-brand)] shadow-[var(--shadow-xs)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => {
                    cancelPendingGoogleIfNeeded();
                    setMode('signup');
                    setError(null);
                    setNotice(null);
                    setExternalOAuthUrl(null);
                    setInfoMessage(null);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    mode === 'signup'
                      ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-brand)] shadow-[var(--shadow-xs)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  Create account
                </button>
              </div>
            </div>

            {/* Portal Role Selector — always interactive unless email form is actively submitting */}
            <div
              role="tablist"
              aria-label="Portal role"
              className="mt-4 sm:mt-5 grid grid-cols-2 gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-sunken)] border border-[var(--color-border-subtle)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedRole === 'patient'}
                disabled={submitting}
                onClick={() => {
                  cancelPendingGoogleIfNeeded();
                  setSelectedRole('patient');
                }}
                className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-[var(--radius-sm)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                  selectedRole === 'patient'
                    ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-brand)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Baby className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Mother / Patient</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={selectedRole === 'asha'}
                disabled={submitting}
                onClick={() => {
                  cancelPendingGoogleIfNeeded();
                  setSelectedRole('asha');
                }}
                className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-[var(--radius-sm)] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap ${
                  selectedRole === 'asha'
                    ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-brand)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ASHA worker</span>
              </button>
            </div>

            {/* Cancellation / Incomplete OAuth Notice */}
            {notice && (
              <div
                role="status"
                className="mt-4 rounded-[var(--radius-md)] border border-[var(--color-status-info-border)] bg-[var(--color-status-info-bg)] px-3.5 py-2.5 text-xs sm:text-sm flex items-start justify-between gap-2.5"
              >
                <div className="flex items-start gap-2">
                  <Info className="w-4 h-4 text-[var(--color-status-info-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="font-medium text-[var(--color-status-info-text)]">{notice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNotice(null);
                    clearGoogleOAuthNotice();
                  }}
                  aria-label="Dismiss notice"
                  className="text-xs font-semibold text-[var(--color-status-info-text)] hover:underline shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Prominent Google OAuth Sign-In / Sign-Up Button */}
            <div className="mt-4 sm:mt-5">
              <button
                type="button"
                disabled={googleOAuthPending || submitting}
                onClick={() => void handleGoogleContinue()}
                className="w-full min-h-[48px] px-4 sm:px-5 py-3 rounded-[var(--radius-md)] bg-white hover:bg-[#F8FAFC] active:bg-[#F1F5F9] text-[#1F1F1F] border border-[#DADCE0] shadow-[0_1px_2px_rgba(16,24,40,0.06)] hover:shadow-[0_2px_6px_rgba(16,24,40,0.1)] text-sm sm:text-[15px] font-semibold inline-flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-65 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {googleOAuthPending ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin text-[#4285F4] shrink-0" aria-hidden="true" />
                    <span>Redirecting to Google…</span>
                  </>
                ) : (
                  <>
                    <GoogleLogo className="w-5 h-5 shrink-0" />
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              {googleOAuthPending ? (
                <div className="mt-2 flex items-center justify-center gap-2 text-xs text-[var(--color-text-secondary)]">
                  <span>Opening Google sign-in.</span>
                  <button
                    type="button"
                    onClick={handleCancelGoogle}
                    className="font-semibold text-[var(--color-text-brand)] hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <p className="mt-1.5 text-center text-xs text-[var(--color-text-tertiary)]">
                  {mode === 'signin' ? 'Opens' : 'Creates account in'}{' '}
                  <span className="font-semibold text-[var(--color-text-secondary)]">
                    {selectedRole === 'asha' ? 'ASHA Saathi' : 'Pregnancy'} portal
                  </span>
                  {' · '}same-email accounts link automatically
                </p>
              )}
            </div>

            {/* Divider */}
            <div className="my-4 sm:my-5 flex items-center gap-3" aria-hidden="true">
              <div className="h-px flex-1 bg-[var(--color-border-subtle)]" />
              <span className="text-xs font-medium text-[var(--color-text-tertiary)] whitespace-nowrap">
                or {mode === 'signin' ? 'sign in' : 'sign up'} with email
              </span>
              <div className="h-px flex-1 bg-[var(--color-border-subtle)]" />
            </div>

            {/* Email & Password Form — ALWAYS usable even while/after Google OAuth fails or cancels */}
            <form onSubmit={handleSubmit} className="space-y-3.5 sm:space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div>
                    <label
                      htmlFor="auth-full-name"
                      className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1.5"
                    >
                      Full name
                    </label>
                    <div className="relative">
                      <UserRound
                        className="w-4 h-4 text-[var(--color-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-full-name"
                        type="text"
                        autoComplete="name"
                        required
                        value={fullName}
                        onFocus={cancelPendingGoogleIfNeeded}
                        onChange={(e) => {
                          cancelPendingGoogleIfNeeded();
                          setFullName(e.target.value);
                          setError(null);
                        }}
                        placeholder={selectedRole === 'asha' ? 'e.g. Sunita Devi' : 'e.g. Kavita Sharma'}
                        className="mhc-input w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1.5"
                    >
                      Phone number <span className="font-normal text-[var(--color-text-tertiary)]">(optional)</span>
                    </label>
                    <div className="relative">
                      <Phone
                        className="w-4 h-4 text-[var(--color-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onFocus={cancelPendingGoogleIfNeeded}
                        onChange={(e) => {
                          cancelPendingGoogleIfNeeded();
                          setPhone(e.target.value);
                        }}
                        placeholder="e.g. 9876543210"
                        className="mhc-input w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm font-medium"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1.5"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[var(--color-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onFocus={cancelPendingGoogleIfNeeded}
                    onChange={(e) => {
                      cancelPendingGoogleIfNeeded();
                      setEmail(e.target.value);
                      setError(null);
                    }}
                    placeholder="you@example.com"
                    className="mhc-input w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm font-medium"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-sm font-semibold text-[var(--color-text-primary)] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-[var(--color-text-tertiary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    required
                    minLength={6}
                    value={password}
                    onFocus={cancelPendingGoogleIfNeeded}
                    onChange={(e) => {
                      cancelPendingGoogleIfNeeded();
                      setPassword(e.target.value);
                      setError(null);
                    }}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
                    className="mhc-input w-full min-h-[46px] pl-10 pr-3.5 py-2 text-sm font-medium"
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="nurture-alert-error px-3.5 py-3 text-xs sm:text-sm space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--color-status-error-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="font-medium text-[var(--color-status-error-text)]">{error}</span>
                  </div>
                  {externalOAuthUrl && (
                    <div className="pl-6 sm:pl-7">
                      <a
                        href="https://maatrucare-429519540900.asia-south1.run.app/login"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-brand)] underline underline-offset-2"
                      >
                        <span>Open live MaatruCare sign-in page</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="nurture-alert-success px-3.5 py-3 text-xs sm:text-sm flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-[var(--color-status-success-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="font-medium text-[var(--color-status-success-text)]">{infoMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="mhc-btn-primary w-full min-h-[48px] px-5 py-3 text-sm sm:text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>{mode === 'signin' ? 'Signing in…' : 'Creating account…'}</span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === 'signin' ? 'Sign in' : 'Create account'} ·{' '}
                      {selectedRole === 'asha' ? 'ASHA portal' : 'Pregnancy portal'}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Brand Context Panel (Below form on mobile so Sign In is immediate; left on desktop) */}
          <aside className="order-2 lg:order-1 lg:col-span-5 rounded-[var(--radius-xl)] border border-[var(--color-berry-200)] bg-[var(--color-bg-brand-subtle)] p-5 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold text-[var(--color-text-brand)]">
                Connected care continuum
              </p>
              <h2 className="mt-2.5 text-xl sm:text-2xl lg:text-[28px] lg:leading-[1.22] font-extrabold tracking-[-0.015em] text-[var(--color-text-primary)] text-balance">
                Connected Care for Every Mother.
              </h2>
              <p className="mt-3 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                Access daily check-ins, trimester nutrition plans, baby growth milestones, private ultrasound records, appointments, and emergency SOS coordination.
              </p>
            </div>

            <div className="mt-6 space-y-3 pt-5 border-t border-[var(--color-berry-200)] text-sm text-[var(--color-text-secondary)]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                <span>One account connects both the Pregnancy and ASHA Saathi portals.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Private ultrasound files stay restricted to the authenticated owner.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                <span>Informational support only — always follow your doctor&apos;s clinical advice.</span>
              </div>

              <div className="pt-3 border-t border-[var(--color-berry-200)]/70 flex flex-wrap items-center gap-2">
                <InstallAppButton variant="compact" />
                <Link
                  to="/qr"
                  className="min-h-[38px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-berry-200)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <QrCode className="w-3.5 h-3.5 text-[var(--color-text-brand)] shrink-0" aria-hidden="true" />
                  <span>Mobile QR</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
