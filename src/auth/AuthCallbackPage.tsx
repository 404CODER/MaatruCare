import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Baby,
  Home,
  Loader2,
  Stethoscope,
} from 'lucide-react';
import { PublicNavbar } from '@/shared/components/PublicNavbar';
import type { UserRole } from '@/shared/types/unified';
import { useAuth } from './AuthContext';

export const AuthCallbackPage: React.FC = () => {
  const { completeOAuthCallback, finalizeOAuthRole, resetGoogleOAuthState } = useAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState<'loading' | 'choose_role' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [accountInfo, setAccountInfo] = useState<{
    email: string;
    displayName: string | null;
  } | null>(null);
  const [selectedRole, setSelectedRole] = useState<UserRole>('patient');
  const [savingRole, setSavingRole] = useState(false);

  useEffect(() => {
    let active = true;

    // Hard safeguard so /auth/callback can never spin indefinitely if a network request hangs.
    const stallTimer = window.setTimeout(() => {
      if (active) {
        resetGoogleOAuthState();
        setErrorMessage(
          'Google sign-in took too long to complete. Please return to the sign-in screen and try again or use your email and password.',
        );
        setStatus('error');
      }
    }, 15_000);

    void completeOAuthCallback().then((result) => {
      window.clearTimeout(stallTimer);
      if (!active) return;

      if (result.ok === false) {
        resetGoogleOAuthState();
        // When user explicitly cancels on Google account picker, bounce straight back to /login cleanly
        // so both Google and email/password sign-in are immediately usable.
        if (result.cancelled) {
          navigate('/login', {
            replace: true,
            state: { authNotice: result.error },
          });
          return;
        }
        setErrorMessage(result.error);
        setStatus('error');
        return;
      }

      if (result.needsRoleSelection === true) {
        setAccountInfo({
          email: result.email,
          displayName: result.displayName,
        });
        setStatus('choose_role');
        return;
      }

      if ('session' in result) {
        navigate(result.session.role === 'asha' ? '/asha' : '/patient', {
          replace: true,
        });
      }
    });

    return () => {
      active = false;
      window.clearTimeout(stallTimer);
    };
  }, [completeOAuthCallback, navigate, resetGoogleOAuthState]);

  const handleConfirmRole = async () => {
    if (savingRole) return;
    setSavingRole(true);
    setErrorMessage(null);
    try {
      const result = await finalizeOAuthRole(selectedRole);
      if (result.ok === false) {
        setErrorMessage(result.error);
        return;
      }
      if ('session' in result) {
        navigate(result.session.role === 'asha' ? '/asha' : '/patient', {
          replace: true,
        });
      }
    } finally {
      setSavingRole(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)] overflow-x-clip">
      <PublicNavbar />

      <main className="flex-1 flex items-center justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] rounded-[var(--radius-xl)] p-6 sm:p-8 shadow-[var(--shadow-sm)] mhc-fade-up">
          {status === 'loading' && (
            <div className="text-center space-y-4 py-4">
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-bg-brand-subtle)] border border-[var(--color-berry-200)] text-[var(--color-text-brand)] flex items-center justify-center mx-auto">
                <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
                Completing Google sign-in…
              </h1>
              <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                Verifying your session and syncing your MaatruCare profile. Please wait a moment.
              </p>
              <div className="pt-2">
                <Link
                  to="/login"
                  replace
                  onClick={() => resetGoogleOAuthState()}
                  className="text-xs font-semibold text-[var(--color-text-brand)] hover:text-[var(--color-text-brand-hover)] underline underline-offset-2"
                >
                  Cancel and return to Sign in
                </Link>
              </div>
            </div>
          )}

          {status === 'choose_role' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-[var(--color-text-primary)]">
                  Choose your MaatruCare portal
                </h1>
                <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
                  Welcome{accountInfo?.displayName ? `, ${accountInfo.displayName}` : ''}.
                  {accountInfo?.email ? ` Signed in as ${accountInfo.email}.` : ''} Select how you want to continue.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3" role="radiogroup" aria-label="Portal role">
                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedRole === 'patient'}
                  onClick={() => setSelectedRole('patient')}
                  className={`min-h-[44px] p-4 rounded-[var(--radius-lg)] border text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                    selectedRole === 'patient'
                      ? 'border-[var(--color-action-primary-bg)] bg-[var(--color-bg-brand-subtle)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-brand)] flex items-center justify-center shrink-0">
                    <Baby className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--color-text-primary)]">
                      Mother / Patient
                    </div>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      Track baby growth, ultrasound scans, daily check-ins, community, and care appointments.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={selectedRole === 'asha'}
                  onClick={() => setSelectedRole('asha')}
                  className={`min-h-[44px] p-4 rounded-[var(--radius-lg)] border text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                    selectedRole === 'asha'
                      ? 'border-[var(--color-action-primary-bg)] bg-[var(--color-bg-brand-subtle)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)]'
                  }`}
                >
                  <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] text-[var(--color-text-brand)] flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[var(--color-text-primary)]">
                      ASHA worker
                    </div>
                    <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">
                      Manage maternal household follow-ups, escalations, offline sync, and beneficiary visits.
                    </p>
                  </div>
                </button>
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="nurture-alert-error px-4 py-3 text-sm flex items-start gap-2.5"
                >
                  <AlertCircle className="w-5 h-5 text-[var(--color-status-error-icon)] shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="font-medium text-[var(--color-status-error-text)]">
                    {errorMessage}
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={savingRole}
                onClick={() => void handleConfirmRole()}
                className="mhc-btn-primary w-full min-h-[48px] px-5 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {savingRole ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Opening portal…</span>
                  </>
                ) : (
                  <>
                    <span>
                      Continue to {selectedRole === 'asha' ? 'ASHA portal' : 'Pregnancy portal'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          )}

          {status === 'error' && (
            <div className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--color-status-error-bg)] border border-[var(--color-status-error-border)] text-[var(--color-status-error-icon)] flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-[var(--color-text-primary)]">
                    Google sign-in could not be completed
                  </h1>
                  <p className="mt-1.5 text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {errorMessage || 'Please return to the sign-in screen and try again.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <Link
                  to="/login"
                  replace
                  onClick={() => resetGoogleOAuthState()}
                  className="mhc-btn-primary flex-1 min-h-[44px] px-4 py-2.5 text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Back to Sign in</span>
                </Link>
                <Link
                  to="/"
                  replace
                  onClick={() => resetGoogleOAuthState()}
                  className="min-h-[44px] px-4 py-2.5 rounded-[var(--radius-md)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] hover:bg-[var(--color-bg-surface-hover)] text-sm font-semibold text-[var(--color-text-primary)] inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
                >
                  <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Home</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
