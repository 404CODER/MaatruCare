import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Baby,
  CheckCircle2,
  HeartHandshake,
  Loader2,
  Lock,
  Mail,
  Phone,
  QrCode,
  ShieldCheck,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import { InstallAppButton } from '@/pwa/components/InstallAppButton';
import type { UserRole } from '@/shared/types/unified';
import { useAuth } from './AuthContext';

export const LoginScreen: React.FC = () => {
  const { session, authLoading, signInWithSupabase, signUpWithSupabase } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [selectedRole, setSelectedRole] = useState<UserRole>('patient');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && session) {
      navigate(session.role === 'asha' ? '/asha' : '/patient', { replace: true });
    }
  }, [authLoading, session, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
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
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      <a href="#login-main" className="nurture-skip-link">
        Skip to main content
      </a>

      {/* Top Bar */}
      <header className="mhc-glass-nav sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-action-primary-bg)] text-[var(--color-text-inverse)] flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-[var(--color-text-primary)] block leading-tight">
                Maathru Care
              </span>
              <span className="text-xs font-medium text-[var(--color-text-secondary)] block leading-tight">
                Pregnancy care &amp; ASHA Saathi unified platform
              </span>
            </div>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] text-xs font-semibold text-[var(--color-text-brand)]">
            <ShieldCheck className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
            <span>Supabase Auth</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="login-main" className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch mhc-fade-up">
          {/* Left Hero Brand Card */}
          <div className="lg:col-span-5 mhc-hero p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.04em] text-[var(--color-text-brand)] mb-3">
                <Baby className="w-4 h-4 text-[var(--color-text-brand)]" aria-hidden="true" />
                <span>Connected care continuum</span>
              </div>
              <h1 className="text-2xl sm:text-[28px] sm:leading-[36px] font-bold tracking-[-0.01em] text-[var(--color-text-primary)]">
                Calm, connected maternal care backed by Supabase.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[var(--color-text-secondary)] leading-relaxed">
                Track daily check-ins, nutrition, 3D baby growth, ultrasound scans, and book doctor or ASHA worker appointments in one secure place.
              </p>
            </div>

            <div className="relative z-10 mt-6 space-y-3 pt-6 border-t border-[var(--color-berry-200)] text-sm text-[var(--color-text-secondary)]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0 mt-1" aria-hidden="true" />
                <span>
                  Every appointment booking and form submission saves directly to your Supabase database.
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[var(--color-status-success-icon)] shrink-0 mt-1" aria-hidden="true" />
                <span>
                  Sign in with your email and password to access either the Pregnancy Portal or the ASHA Worker Portal.
                </span>
              </div>

              <div className="pt-3 border-t border-[var(--color-berry-200)]/70">
                <InstallAppButton variant="secondary" showQrLink />
              </div>
            </div>
          </div>

          {/* Right Auth Form Card */}
          <div className="lg:col-span-7 bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-[var(--radius-xl)] p-6 sm:p-8 shadow-[var(--shadow-sm)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[var(--color-text-primary)] tracking-[-0.01em]">
                  {mode === 'signin' ? 'Sign in to your account' : 'Create your account'}
                </h2>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  {mode === 'signin'
                    ? 'Sign in with your Supabase account credentials.'
                    : 'Register a new account with email and password.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Authentication mode"
                className="inline-flex p-1 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-sunken)] border border-[var(--color-border-subtle)]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signin'}
                  onClick={() => {
                    setMode('signin');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`px-3 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold transition-all cursor-pointer ${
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
                    setMode('signup');
                    setError(null);
                    setInfoMessage(null);
                  }}
                  className={`px-3 py-1.5 rounded-[var(--radius-sm)] text-xs font-semibold transition-all cursor-pointer ${
                    mode === 'signup'
                      ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-brand)] shadow-[var(--shadow-xs)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  Create account
                </button>
              </div>
            </div>

            {/* Portal Role Selector */}
            <div
              role="tablist"
              aria-label="Portal role"
              className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-[var(--radius-md)] bg-[var(--color-bg-surface-sunken)] border border-[var(--color-border-subtle)]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={selectedRole === 'patient'}
                onClick={() => setSelectedRole('patient')}
                className={`min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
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
                onClick={() => setSelectedRole('asha')}
                className={`min-h-[44px] px-3 py-2 rounded-[var(--radius-sm)] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  selectedRole === 'asha'
                    ? 'bg-[var(--color-bg-surface)] text-[var(--color-text-brand)] shadow-[var(--shadow-xs)]'
                    : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>ASHA worker</span>
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        onChange={(e) => {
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
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 112233445566"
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
                    onChange={(e) => {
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
                    onChange={(e) => {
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
                  className="nurture-alert-error px-4 py-3 text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-5 h-5 text-[var(--color-status-error-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="font-medium text-[var(--color-status-error-text)]">{error}</span>
                </div>
              )}

              {infoMessage && (
                <div
                  role="status"
                  className="nurture-alert-success px-4 py-3 text-sm flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-5 h-5 text-[var(--color-status-success-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="font-medium text-[var(--color-status-success-text)]">{infoMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || authLoading}
                className="mhc-btn-primary w-full min-h-[48px] px-5 py-3 text-base inline-flex items-center justify-center gap-2.5 cursor-pointer"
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
        </div>
      </main>

      <footer className="border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-4 sm:px-6 py-4">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-text-secondary)]">
          <span>MaatruCare · Unified Maternal &amp; ASHA Healthcare Portal</span>
          <div className="flex flex-wrap items-center gap-2">
            <InstallAppButton variant="compact" />
            <Link
              to="/install"
              className="min-h-[36px] px-3 py-1.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-xs font-semibold text-[var(--color-text-primary)] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 text-[var(--color-text-brand)]" aria-hidden="true" />
              <span>QR Install Page (/install)</span>
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
