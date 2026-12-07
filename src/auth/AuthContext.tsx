import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Session as SupabaseSession, User as SupabaseUser } from '@supabase/supabase-js';
import { getAuthHeaders, setMemoryAccessToken } from '@/lib/authToken';
import {
  consumeInitialOAuthCallback,
  GOOGLE_OAUTH_REDIRECT_URL,
  supabaseClient,
} from '@/lib/supabaseClient';
import { ASHA_PROFILE, SAMPLE_ASHA_WORKERS } from '@/shared/store/seedUnifiedData';
import { useUnifiedStore } from '@/shared/store/UnifiedStoreContext';
import type { AuthSession, UserRole } from '@/shared/types/unified';

interface SignInParams {
  email: string;
  password: string;
  role?: UserRole;
}

interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  role: UserRole;
  phone?: string;
}

interface GoogleSignInParams {
  role: UserRole;
  mode: 'signin' | 'signup';
}

interface BackendAuthUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  linkedPatientId: string | null;
  ashaId: string | null;
  workerId: string | null;
  phone: string | null;
  isNewUser?: boolean;
}

type AuthActionResult =
  | { ok: true; session: AuthSession }
  | { ok: true; requiresEmailConfirmation: true; message: string }
  | { ok: false; error: string };

export type GoogleSignInResult =
  | { ok: true; redirected: true }
  | { ok: false; error: string; externalUrl?: string; cancelled?: boolean };

export type OAuthCallbackResult =
  | { ok: true; session: AuthSession; needsRoleSelection?: false }
  | { ok: true; needsRoleSelection: true; email: string; displayName: string | null }
  | { ok: false; error: string; cancelled?: boolean };

interface AuthContextValue {
  session: AuthSession | null;
  authLoading: boolean;
  googleOAuthPending: boolean;
  googleOAuthNotice: string | null;
  clearGoogleOAuthNotice: () => void;
  signInWithSupabase: (params: SignInParams) => Promise<AuthActionResult>;
  signUpWithSupabase: (params: SignUpParams) => Promise<AuthActionResult>;
  signInWithGoogle: (params: GoogleSignInParams) => Promise<GoogleSignInResult>;
  resetGoogleOAuthState: () => void;
  consumeIncompleteGoogleOAuthNotice: () => string | null;
  completeOAuthCallback: () => Promise<OAuthCallbackResult>;
  finalizeOAuthRole: (role: UserRole) => Promise<AuthActionResult>;
  switchRole: (role: UserRole) => Promise<AuthSession | null>;
  signOut: () => Promise<void>;
}

const PENDING_OAUTH_KEY = 'maatrucare_pending_oauth_v1';
const PENDING_OAUTH_TTL_MS = 15 * 60 * 1000;
const OAUTH_REQUEST_TIMEOUT_MS = 12_000;
const OAUTH_REDIRECT_RESET_TIMEOUT_MS = 10_000;
const AUTH_BOOT_TIMEOUT_MS = 8_000;
const AUTH_ME_FETCH_TIMEOUT_MS = 7_000;

interface PendingOAuthIntent {
  role: UserRole;
  mode: 'signin' | 'signup';
  createdAt: number;
  redirectStarted?: boolean;
}

// Guard against duplicate single-use PKCE exchanges (e.g. React StrictMode double effects).
const attemptedOAuthCodes = new Set<string>();

function savePendingOAuthIntent(
  role: UserRole,
  mode: 'signin' | 'signup',
  redirectStarted = false,
): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: PendingOAuthIntent = {
      role: role === 'asha' ? 'asha' : 'patient',
      mode: mode === 'signup' ? 'signup' : 'signin',
      createdAt: Date.now(),
      redirectStarted,
    };
    window.localStorage.setItem(PENDING_OAUTH_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota/privacy-mode errors
  }
}

function clearPendingOAuthIntent(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_OAUTH_KEY);
  } catch {
    // ignore storage errors
  }
}

function consumePendingOAuthIntent(): PendingOAuthIntent | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_OAUTH_KEY);
    window.localStorage.removeItem(PENDING_OAUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingOAuthIntent>;
    if (
      (parsed.role !== 'patient' && parsed.role !== 'asha') ||
      (parsed.mode !== 'signin' && parsed.mode !== 'signup') ||
      typeof parsed.createdAt !== 'number'
    ) {
      return null;
    }
    if (Date.now() - parsed.createdAt > PENDING_OAUTH_TTL_MS) {
      return null;
    }
    return {
      role: parsed.role,
      mode: parsed.mode,
      createdAt: parsed.createdAt,
      redirectStarted: Boolean(parsed.redirectStarted),
    };
  } catch {
    return null;
  }
}

function extractSupabaseUserName(supabaseUser: SupabaseUser): string | null {
  const meta = (supabaseUser.user_metadata ?? {}) as Record<string, unknown>;
  if (typeof meta.full_name === 'string' && meta.full_name.trim()) {
    return meta.full_name.trim();
  }
  if (typeof meta.name === 'string' && meta.name.trim()) {
    return meta.name.trim();
  }
  return null;
}

function extractSupabaseUserPhone(supabaseUser: SupabaseUser): string | null {
  const meta = (supabaseUser.user_metadata ?? {}) as Record<string, unknown>;
  if (typeof meta.phone === 'string' && meta.phone.trim()) {
    return meta.phone.trim();
  }
  if (typeof supabaseUser.phone === 'string' && supabaseUser.phone.trim()) {
    return supabaseUser.phone.trim();
  }
  return null;
}

function sanitizeUntrustedErrorText(raw: string): string {
  const cleaned = raw
    .replace(/\+/g, ' ')
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length > 220 ? `${cleaned.slice(0, 217)}...` : cleaned;
}

export function isOAuthCancellationError(
  error: string | null,
  errorCode: string | null,
  errorDescription: string | null,
): boolean {
  const combined = `${error ?? ''} ${errorCode ?? ''} ${errorDescription ?? ''}`.toLowerCase();
  return (
    combined.includes('access_denied') ||
    combined.includes('user_cancelled') ||
    combined.includes('user_canceled') ||
    combined.includes('cancelled') ||
    combined.includes('canceled')
  );
}

export function formatOAuthErrorMessage(
  error: string | null,
  errorCode: string | null,
  errorDescription: string | null,
): string {
  const combined = `${error ?? ''} ${errorCode ?? ''} ${errorDescription ?? ''}`.toLowerCase();

  if (isOAuthCancellationError(error, errorCode, errorDescription)) {
    return 'Google sign-in was cancelled. You can try again or sign in with your email and password.';
  }
  if (combined.includes('provider is not enabled') || combined.includes('unsupported provider')) {
    return 'Google sign-in is not enabled yet in Supabase Authentication. Please use email and password or enable the Google provider in Supabase.';
  }
  if (combined.includes('redirect_uri_mismatch') || combined.includes('redirect url')) {
    return 'Google OAuth redirect URL is not allowlisted yet. Confirm the callback URL is configured in Supabase Auth and Google Cloud Console.';
  }
  if (combined.includes('code verifier') || combined.includes('flow_state') || combined.includes('bad_oauth_state')) {
    return 'Your Google sign-in session expired or was started from a different website origin. Please start Google sign-in again from the deployed app.';
  }
  if (combined.includes('identity_already_exists') || combined.includes('email_exists')) {
    return 'An account with this email already exists. Please sign in with your email and password or enable automatic identity linking in Supabase Auth.';
  }
  if (combined.includes('user_banned')) {
    return 'This account is currently disabled. Please contact support for assistance.';
  }
  if (combined.includes('timed out') || combined.includes('timeout')) {
    return 'Google sign-in took too long to respond. Please check your connection and try again, or use your email and password.';
  }
  if (errorDescription && errorDescription.trim()) {
    return sanitizeUntrustedErrorText(errorDescription);
  }
  return 'Unable to complete Google sign-in. Please try again or use your email and password.';
}

function scrubOAuthCallbackUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    if (window.location.search || window.location.hash) {
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  } catch {
    // ignore history errors
  }
}

function isOnOAuthCallbackPath(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname.replace(/\/+$/, '') === '/auth/callback';
}

function hasLiveOAuthParams(): boolean {
  if (typeof window === 'undefined') return false;
  const search = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hash = new URLSearchParams(rawHash);
  return Boolean(
    search.get('code') ||
      search.get('error') ||
      hash.get('access_token') ||
      hash.get('error'),
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = AUTH_ME_FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

function waitForSupabaseSession(timeoutMs = 3000): Promise<SupabaseSession | null> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (sess: SupabaseSession | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      subscriptionData.subscription.unsubscribe();
      resolve(sess);
    };

    const { data: subscriptionData } = supabaseClient.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (nextSession?.user && nextSession.access_token) {
          finish(nextSession);
        }
      },
    );

    const timer = window.setTimeout(() => {
      void supabaseClient.auth
        .getSession()
        .then(({ data }) => finish(data.session ?? null))
        .catch(() => finish(null));
    }, timeoutMs);
  });
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { state, findPatientByPhone, registerOrFindPatientAccount } = useUnifiedStore();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [googleOAuthPending, setGoogleOAuthPending] = useState<boolean>(false);
  const [googleOAuthNotice, setGoogleOAuthNotice] = useState<string | null>(null);

  const clearGoogleOAuthNotice = useCallback(() => {
    setGoogleOAuthNotice(null);
  }, []);

  const submittingAuthRef = useRef<boolean>(false);
  const googleInFlightRef = useRef<boolean>(false);
  const googleAttemptIdRef = useRef<number>(0);
  const googleStartedAtRef = useRef<number>(0);
  const googleTimeoutRef = useRef<number | null>(null);
  const inflightCallbackRef = useRef<Promise<OAuthCallbackResult> | null>(null);

  /**
   * Safely resets ONLY the transient Google OAuth loading/pending UI state.
   * Never touches or clears a valid authenticated Supabase session.
   */
  const resetGoogleOAuthState = useCallback((clearStoredIntent = true) => {
    googleAttemptIdRef.current += 1;
    googleInFlightRef.current = false;
    googleStartedAtRef.current = 0;
    if (googleTimeoutRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(googleTimeoutRef.current);
      googleTimeoutRef.current = null;
    }
    setGoogleOAuthPending(false);
    if (clearStoredIntent && !isOnOAuthCallbackPath() && !hasLiveOAuthParams()) {
      clearPendingOAuthIntent();
    }
  }, []);

  /**
   * Checks whether the user returned to /login after initiating Google OAuth without completing it.
   * Clears the stale pending marker and returns a friendly notice message if applicable.
   */
  const consumeIncompleteGoogleOAuthNotice = useCallback((): string | null => {
    if (typeof window === 'undefined') return null;
    if (isOnOAuthCallbackPath() || hasLiveOAuthParams()) return null;
    const pending = consumePendingOAuthIntent();
    if (!pending) return null;
    if (pending.redirectStarted) {
      return 'Google sign-in was not completed. You can try again or sign in with your email and password.';
    }
    return null;
  }, []);

  // Global recovery listeners for browser back (bfcache), tab return, focus return, and popstate.
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const recoverIfReturningFromOAuth = (reason: 'pageshow' | 'visibility' | 'focus' | 'popstate') => {
      if (!googleInFlightRef.current) return;
      if (isOnOAuthCallbackPath() || hasLiveOAuthParams()) return;

      const elapsed = Date.now() - googleStartedAtRef.current;
      // On bfcache pageshow or popstate, always reset immediately with a clear user notice.
      if (reason === 'pageshow' || reason === 'popstate') {
        resetGoogleOAuthState(true);
        setGoogleOAuthNotice(
          'Google sign-in was cancelled. You can try again or sign in with your email and password.',
        );
        return;
      }
      // On visibility/focus return after redirect initiation, allow a brief window so normal browser redirect unload isn't raced.
      if (elapsed >= 500) {
        resetGoogleOAuthState(true);
        setGoogleOAuthNotice(
          'Google sign-in was not completed. You can try again or sign in with your email and password.',
        );
      }
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      const navEntry = performance.getEntriesByType?.('navigation')?.[0] as
        | PerformanceNavigationTiming
        | undefined;
      const isBackForward = navEntry?.type === 'back_forward';
      if (event.persisted || isBackForward || googleInFlightRef.current) {
        recoverIfReturningFromOAuth('pageshow');
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        recoverIfReturningFromOAuth('visibility');
      }
    };

    const handleWindowFocus = () => {
      recoverIfReturningFromOAuth('focus');
    };

    const handlePopState = () => {
      recoverIfReturningFromOAuth('popstate');
    };

    window.addEventListener('pageshow', handlePageShow);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleWindowFocus);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleWindowFocus);
      window.removeEventListener('popstate', handlePopState);
      if (googleTimeoutRef.current !== null) {
        window.clearTimeout(googleTimeoutRef.current);
        googleTimeoutRef.current = null;
      }
    };
  }, [resetGoogleOAuthState]);

  const buildSessionFromSupabase = useCallback(
    (
      supabaseUser: SupabaseUser,
      backendUser?: BackendAuthUser | null,
      fallbackRole?: UserRole,
    ): AuthSession => {
      const meta = (supabaseUser.user_metadata ?? {}) as Record<string, unknown>;
      const metaRole: UserRole = meta.role === 'asha' ? 'asha' : 'patient';
      const metaName = extractSupabaseUserName(supabaseUser);
      const metaPhone = extractSupabaseUserPhone(supabaseUser);

      const role: UserRole =
        fallbackRole ??
        (backendUser?.role === 'asha'
          ? 'asha'
          : backendUser?.role === 'patient'
            ? 'patient'
            : metaRole);

      if (role === 'asha') {
        const matchedAsha =
          SAMPLE_ASHA_WORKERS.find((w) => w.id === backendUser?.ashaId) || null;
        return {
          userId: supabaseUser.id,
          role: 'asha',
          name:
            backendUser?.displayName ||
            metaName ||
            matchedAsha?.name ||
            ASHA_PROFILE.name,
          phone:
            backendUser?.phone ||
            metaPhone ||
            matchedAsha?.phone ||
            ASHA_PROFILE.phone,
          ashaId: backendUser?.ashaId || ASHA_PROFILE.id,
          workerId: backendUser?.workerId || ASHA_PROFILE.workerId,
        };
      }

      const linkedPatient =
        (backendUser?.linkedPatientId &&
          state.patients.find((p) => p.id === backendUser.linkedPatientId)) ||
        (backendUser?.phone ? findPatientByPhone(backendUser.phone) : undefined) ||
        state.patients[0];

      return {
        userId: supabaseUser.id,
        role: 'patient',
        name:
          backendUser?.displayName ||
          metaName ||
          linkedPatient?.fullName ||
          supabaseUser.email?.split('@')[0] ||
          'Kavita Sharma',
        phone:
          backendUser?.phone ||
          metaPhone ||
          linkedPatient?.phone ||
          '112233445566',
        patientId: linkedPatient?.id || backendUser?.linkedPatientId || 'pat-kavita',
      };
    },
    [findPatientByPhone, state.patients],
  );

  // Sync Supabase Auth session state on boot and across token refreshes
  useEffect(() => {
    let active = true;

    // Never allow initial boot spinner to stall indefinitely on degraded networks
    const bootGuardTimer = window.setTimeout(() => {
      if (active) {
        setAuthLoading(false);
      }
    }, AUTH_BOOT_TIMEOUT_MS);

    const syncUser = async (
      supabaseUser: SupabaseUser | null,
      accessToken: string | null,
    ) => {
      if (!active) return;

      // Let AuthCallbackPage orchestrate the initial /api/auth/me sync and role resolution on /auth/callback
      if (isOnOAuthCallbackPath()) {
        if (accessToken) {
          setMemoryAccessToken(accessToken);
        }
        return;
      }

      if (!supabaseUser || !accessToken) {
        setMemoryAccessToken(null);
        setSession(null);
        setAuthLoading(false);
        return;
      }

      // Valid session established — clear any leftover OAuth loading spinner & notice without touching session.
      resetGoogleOAuthState(false);
      setGoogleOAuthNotice(null);
      setMemoryAccessToken(accessToken);

      if (submittingAuthRef.current) {
        return;
      }

      try {
        const res = await fetchWithTimeout('/api/auth/me', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (!active) return;
        if (res.ok) {
          const backendUser = (await res.json()) as BackendAuthUser;
          setSession(buildSessionFromSupabase(supabaseUser, backendUser));
        } else {
          setSession(buildSessionFromSupabase(supabaseUser, null));
        }
      } catch {
        if (active) {
          setSession((prev) => prev ?? buildSessionFromSupabase(supabaseUser, null));
        }
      } finally {
        if (active && !submittingAuthRef.current) {
          setAuthLoading(false);
        }
      }
    };

    void supabaseClient.auth
      .getSession()
      .then(({ data }) => {
        void syncUser(data.session?.user ?? null, data.session?.access_token ?? null);
      })
      .catch(() => {
        if (active) {
          setAuthLoading(false);
        }
      });

    const { data: subscriptionData } = supabaseClient.auth.onAuthStateChange(
      (_event, nextSupabaseSession) => {
        void syncUser(
          nextSupabaseSession?.user ?? null,
          nextSupabaseSession?.access_token ?? null,
        );
      },
    );

    return () => {
      active = false;
      window.clearTimeout(bootGuardTimer);
      subscriptionData.subscription.unsubscribe();
    };
  }, [buildSessionFromSupabase, resetGoogleOAuthState]);

  const persistRoleToBackend = useCallback(
    async (
      supabaseUser: SupabaseUser,
      accessToken: string,
      role: UserRole,
      displayName?: string,
      phone?: string,
      existingBackendUser?: BackendAuthUser | null,
    ): Promise<AuthSession> => {
      const cleanName =
        displayName?.trim() ||
        existingBackendUser?.displayName?.trim() ||
        extractSupabaseUserName(supabaseUser) ||
        undefined;
      const cleanPhone =
        phone?.trim() ||
        existingBackendUser?.phone?.trim() ||
        extractSupabaseUserPhone(supabaseUser) ||
        undefined;
      const emailPrefix = supabaseUser.email?.split('@')[0]?.trim() || undefined;

      let rolePayload: {
        role: UserRole;
        displayName: string;
        linkedPatientId: string | null;
        ashaId: string | null;
        workerId: string | null;
        phone: string;
      };

      if (role === 'asha') {
        rolePayload = {
          role: 'asha',
          displayName: cleanName || emailPrefix || ASHA_PROFILE.name,
          linkedPatientId: existingBackendUser?.linkedPatientId || 'pat-kavita',
          ashaId: existingBackendUser?.ashaId || ASHA_PROFILE.id,
          workerId: existingBackendUser?.workerId || ASHA_PROFILE.workerId,
          phone: cleanPhone || ASHA_PROFILE.phone,
        };
      } else {
        const effectivePhone = cleanPhone || '112233445566';
        const patient =
          (existingBackendUser?.linkedPatientId &&
            state.patients.find((p) => p.id === existingBackendUser.linkedPatientId)) ||
          (cleanPhone ? registerOrFindPatientAccount(effectivePhone, cleanName) : state.patients[0]);

        rolePayload = {
          role: 'patient',
          displayName: cleanName || emailPrefix || patient?.fullName || 'Kavita Sharma',
          linkedPatientId: existingBackendUser?.linkedPatientId || patient?.id || 'pat-kavita',
          ashaId: existingBackendUser?.ashaId || ASHA_PROFILE.id,
          workerId: existingBackendUser?.workerId ?? null,
          phone: cleanPhone || patient?.phone || '112233445566',
        };
      }

      try {
        const res = await fetchWithTimeout('/api/auth/me', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify(rolePayload),
        });
        if (res.ok) {
          const backendUser = (await res.json()) as BackendAuthUser;
          return buildSessionFromSupabase(supabaseUser, backendUser, role);
        }
      } catch {
        // fall through to local session construction
      }

      return {
        userId: supabaseUser.id,
        role: rolePayload.role,
        name: rolePayload.displayName,
        phone: rolePayload.phone,
        patientId: rolePayload.linkedPatientId ?? undefined,
        ashaId: rolePayload.ashaId ?? undefined,
        workerId: rolePayload.workerId ?? undefined,
      };
    },
    [buildSessionFromSupabase, registerOrFindPatientAccount, state.patients],
  );

  const signInWithSupabase = useCallback(
    async ({ email, password, role }: SignInParams): Promise<AuthActionResult> => {
      // If a user immediately switches to email/password login after a stalled/cancelled OAuth attempt, unlock OAuth state first.
      if (googleInFlightRef.current) {
        resetGoogleOAuthState(true);
      }
      setGoogleOAuthNotice(null);

      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) {
        return { ok: false, error: 'Please enter both your email address and password.' };
      }

      submittingAuthRef.current = true;
      try {
        const { data, error } = await supabaseClient.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error || !data.session || !data.user) {
          return {
            ok: false,
            error: error?.message || 'Unable to sign in. Please check your email and password.',
          };
        }

        const accessToken = data.session.access_token;
        setMemoryAccessToken(accessToken);

        let existingBackendUser: BackendAuthUser | null = null;
        try {
          const meRes = await fetchWithTimeout('/api/auth/me', {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (meRes.ok) {
            existingBackendUser = (await meRes.json()) as BackendAuthUser;
          }
        } catch {
          // non-fatal, persistRoleToBackend handles fallback
        }

        let nextSession: AuthSession;
        if (role) {
          const preferredName =
            existingBackendUser?.displayName ||
            extractSupabaseUserName(data.user) ||
            undefined;
          const preferredPhone =
            existingBackendUser?.phone ||
            extractSupabaseUserPhone(data.user) ||
            undefined;
          nextSession = await persistRoleToBackend(
            data.user,
            accessToken,
            role,
            preferredName,
            preferredPhone,
            existingBackendUser,
          );
        } else {
          nextSession = buildSessionFromSupabase(data.user, existingBackendUser);
        }

        setSession(nextSession);
        setAuthLoading(false);
        return { ok: true, session: nextSession };
      } catch (err: unknown) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to complete sign-in.',
        };
      } finally {
        submittingAuthRef.current = false;
      }
    },
    [buildSessionFromSupabase, persistRoleToBackend, resetGoogleOAuthState],
  );

  const signUpWithSupabase = useCallback(
    async ({
      email,
      password,
      fullName,
      role,
      phone,
    }: SignUpParams): Promise<AuthActionResult> => {
      if (googleInFlightRef.current) {
        resetGoogleOAuthState(true);
      }
      setGoogleOAuthNotice(null);

      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      const cleanPhone = phone?.trim() || '';

      if (!cleanEmail || !password || !cleanName) {
        return {
          ok: false,
          error: 'Please enter your name, email address, and password (at least 6 characters).',
        };
      }
      if (password.length < 6) {
        return {
          ok: false,
          error: 'Password must be at least 6 characters long.',
        };
      }

      submittingAuthRef.current = true;
      try {
        const { data, error } = await supabaseClient.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              full_name: cleanName,
              role,
              phone: cleanPhone || null,
            },
          },
        });

        if (error) {
          return { ok: false, error: error.message };
        }

        if (data.session && data.user) {
          const accessToken = data.session.access_token;
          setMemoryAccessToken(accessToken);
          const nextSession = await persistRoleToBackend(
            data.user,
            accessToken,
            role,
            cleanName,
            cleanPhone || undefined,
          );
          setSession(nextSession);
          setAuthLoading(false);
          return { ok: true, session: nextSession };
        }

        return {
          ok: true,
          requiresEmailConfirmation: true,
          message:
            'Account created! Please check your email inbox to confirm your Supabase account, then sign in.',
        };
      } catch (err: unknown) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to create account.',
        };
      } finally {
        submittingAuthRef.current = false;
      }
    },
    [persistRoleToBackend, resetGoogleOAuthState],
  );

  const signInWithGoogle = useCallback(
    async ({ role, mode }: GoogleSignInParams): Promise<GoogleSignInResult> => {
      // Prevent duplicate concurrent OAuth requests on rapid clicks
      if (googleInFlightRef.current) {
        return { ok: true, redirected: true };
      }

      const attemptId = ++googleAttemptIdRef.current;
      googleInFlightRef.current = true;
      googleStartedAtRef.current = Date.now();
      setGoogleOAuthNotice(null);
      setGoogleOAuthPending(true);
      savePendingOAuthIntent(role, mode, false);

      const isEmbedded = (() => {
        if (typeof window === 'undefined') return false;
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();

      let requestTimer: number | null = null;
      try {
        // Race signInWithOAuth against a hard timeout so stalled requests always recover cleanly.
        const oauthPromise = supabaseClient.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: GOOGLE_OAUTH_REDIRECT_URL,
            skipBrowserRedirect: true,
            queryParams: {
              prompt: 'select_account',
            },
          },
        });

        const timeoutPromise = new Promise<never>((_resolve, reject) => {
          requestTimer = window.setTimeout(
            () => reject(new Error('Google sign-in request timed out.')),
            OAUTH_REQUEST_TIMEOUT_MS,
          );
        });

        const { data, error } = await Promise.race([oauthPromise, timeoutPromise]);
        if (requestTimer !== null) {
          window.clearTimeout(requestTimer);
          requestTimer = null;
        }

        // If user cancelled or started email login while waiting for OAuth URL, abort quietly.
        if (attemptId !== googleAttemptIdRef.current) {
          return {
            ok: false,
            cancelled: true,
            error: 'Google sign-in was cancelled. You can try again or sign in with your email and password.',
          };
        }

        if (error) {
          resetGoogleOAuthState(true);
          return {
            ok: false,
            error: formatOAuthErrorMessage(error.name, error.code ?? null, error.message),
          };
        }

        const rawUrl = data?.url;
        if (!rawUrl) {
          resetGoogleOAuthState(true);
          return {
            ok: false,
            error: 'Could not prepare the Google sign-in link. Please try again or use email and password.',
          };
        }

        let safeExternalUrl: string;
        try {
          const parsed = new URL(rawUrl);
          if (parsed.protocol !== 'https:') {
            throw new Error('Insecure OAuth URL');
          }
          safeExternalUrl = parsed.toString();
        } catch {
          resetGoogleOAuthState(true);
          return {
            ok: false,
            error: 'Received an invalid Google sign-in URL. Please use email and password instead.',
          };
        }

        if (isEmbedded) {
          resetGoogleOAuthState(true);
          return {
            ok: false,
            error:
              'Google blocks sign-in inside embedded preview frames. Open the live MaatruCare site in a full browser tab to continue with Google.',
            externalUrl: safeExternalUrl,
          };
        }

        // Mark redirect as actively started so returning to /login without finishing callback shows a helpful notice.
        savePendingOAuthIntent(role, mode, true);

        // Safety recovery timer: if the browser blocks/cancels navigation and stays on this page, auto-reset button.
        if (googleTimeoutRef.current !== null) {
          window.clearTimeout(googleTimeoutRef.current);
        }
        googleTimeoutRef.current = window.setTimeout(() => {
          if (attemptId === googleAttemptIdRef.current && googleInFlightRef.current) {
            resetGoogleOAuthState(true);
            setGoogleOAuthNotice(
              'Google sign-in did not open automatically. You can try again or sign in with your email and password.',
            );
          }
        }, OAUTH_REDIRECT_RESET_TIMEOUT_MS);

        // Preserve full Supabase PKCE flow and navigate the top-level window.
        window.location.assign(safeExternalUrl);
        return { ok: true, redirected: true };
      } catch (err: unknown) {
        if (requestTimer !== null) {
          window.clearTimeout(requestTimer);
          requestTimer = null;
        }
        if (attemptId === googleAttemptIdRef.current) {
          resetGoogleOAuthState(true);
        }
        return {
          ok: false,
          error:
            err instanceof Error
              ? formatOAuthErrorMessage(null, null, err.message)
              : 'Unable to start Google sign-in. Please try again.',
        };
      }
    },
    [resetGoogleOAuthState],
  );

  const completeOAuthCallback = useCallback(async (): Promise<OAuthCallbackResult> => {
    if (inflightCallbackRef.current) {
      return inflightCallbackRef.current;
    }

    const run = (async (): Promise<OAuthCallbackResult> => {
      submittingAuthRef.current = true;
      // Clear any pending button spinner state from before navigation without dropping stored role intent yet
      resetGoogleOAuthState(false);

      try {
        const params = consumeInitialOAuthCallback();

        if (params.error || params.errorCode || params.errorDescription) {
          const cancelled = isOAuthCancellationError(
            params.error,
            params.errorCode,
            params.errorDescription,
          );
          clearPendingOAuthIntent();
          scrubOAuthCallbackUrl();
          setAuthLoading(false);
          return {
            ok: false,
            cancelled,
            error: formatOAuthErrorMessage(
              params.error,
              params.errorCode,
              params.errorDescription,
            ),
          };
        }

        // Wait for Supabase's built-in URL session detection/initialization first.
        const initialResult = await supabaseClient.auth.getSession();
        let activeSession: SupabaseSession | null = initialResult.data.session ?? null;

        if (!activeSession && params.code && !attemptedOAuthCodes.has(params.code)) {
          attemptedOAuthCodes.add(params.code);
          const { data: exchanged, error: exchangeError } =
            await supabaseClient.auth.exchangeCodeForSession(params.code);

          if (exchangeError) {
            // In case detectSessionInUrl finished concurrently and populated the session:
            const retrySession = await supabaseClient.auth.getSession();
            if (retrySession.data.session) {
              activeSession = retrySession.data.session;
            } else {
              clearPendingOAuthIntent();
              scrubOAuthCallbackUrl();
              setAuthLoading(false);
              return {
                ok: false,
                error: formatOAuthErrorMessage(
                  exchangeError.name,
                  exchangeError.code ?? null,
                  exchangeError.message,
                ),
              };
            }
          } else {
            activeSession = exchanged.session ?? null;
          }
        }

        if (!activeSession && (params.code || params.hasHashAccessToken)) {
          activeSession = await waitForSupabaseSession(3000);
        }

        scrubOAuthCallbackUrl();

        if (!activeSession?.user || !activeSession.access_token) {
          clearPendingOAuthIntent();
          setAuthLoading(false);
          return {
            ok: false,
            error:
              'We could not restore your Google sign-in session. Please return to the sign-in screen and try again.',
          };
        }

        const supabaseUser = activeSession.user;
        const accessToken = activeSession.access_token;
        setMemoryAccessToken(accessToken);

        // Sync (create or reuse/relink) user profile strictly by authenticated Supabase Auth UUID
        let backendUser: BackendAuthUser | null = null;
        try {
          const meRes = await fetchWithTimeout('/api/auth/me', {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (meRes.ok) {
            backendUser = (await meRes.json()) as BackendAuthUser;
          }
        } catch {
          // Non-fatal fallback; session can still be established and synced later
        }

        const pendingIntent = consumePendingOAuthIntent();
        const bestName =
          backendUser?.displayName?.trim() ||
          extractSupabaseUserName(supabaseUser) ||
          supabaseUser.email?.split('@')[0]?.trim() ||
          undefined;
        const bestPhone =
          backendUser?.phone?.trim() ||
          extractSupabaseUserPhone(supabaseUser) ||
          undefined;

        if (pendingIntent) {
          const savedRole: UserRole = backendUser?.role === 'asha' ? 'asha' : 'patient';
          const needsBackendUpdate =
            !backendUser ||
            Boolean(backendUser.isNewUser) ||
            savedRole !== pendingIntent.role ||
            (!backendUser.displayName?.trim() && Boolean(bestName));

          const nextSession = needsBackendUpdate
            ? await persistRoleToBackend(
                supabaseUser,
                accessToken,
                pendingIntent.role,
                bestName,
                bestPhone,
                backendUser,
              )
            : buildSessionFromSupabase(supabaseUser, backendUser, savedRole);

          setSession(nextSession);
          setAuthLoading(false);
          return { ok: true, session: nextSession };
        }

        // Brand-new Google user arrived without a stored pre-selected role (e.g. fresh tab on mobile)
        if (backendUser?.isNewUser) {
          setAuthLoading(false);
          return {
            ok: true,
            needsRoleSelection: true,
            email: supabaseUser.email || '',
            displayName: bestName ?? null,
          };
        }

        // Returning user (existing email/password or Google account) — preserve saved profile & role
        const nextSession = buildSessionFromSupabase(supabaseUser, backendUser);
        setSession(nextSession);
        setAuthLoading(false);
        return { ok: true, session: nextSession };
      } catch (err: unknown) {
        clearPendingOAuthIntent();
        scrubOAuthCallbackUrl();
        setAuthLoading(false);
        return {
          ok: false,
          error:
            err instanceof Error
              ? formatOAuthErrorMessage(null, null, err.message)
              : 'Unable to complete Google sign-in. Please try again.',
        };
      } finally {
        submittingAuthRef.current = false;
        inflightCallbackRef.current = null;
      }
    })();

    inflightCallbackRef.current = run;
    return run;
  }, [buildSessionFromSupabase, persistRoleToBackend, resetGoogleOAuthState]);

  const finalizeOAuthRole = useCallback(
    async (role: UserRole): Promise<AuthActionResult> => {
      submittingAuthRef.current = true;
      try {
        const { data } = await supabaseClient.auth.getSession();
        const activeSession = data.session;
        if (!activeSession?.user || !activeSession.access_token) {
          return {
            ok: false,
            error: 'Your sign-in session expired. Please sign in with Google again.',
          };
        }

        const accessToken = activeSession.access_token;
        setMemoryAccessToken(accessToken);

        let existingBackendUser: BackendAuthUser | null = null;
        try {
          const meRes = await fetchWithTimeout('/api/auth/me', {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (meRes.ok) {
            existingBackendUser = (await meRes.json()) as BackendAuthUser;
          }
        } catch {
          // continue with local defaults
        }

        const nextSession = await persistRoleToBackend(
          activeSession.user,
          accessToken,
          role,
          existingBackendUser?.displayName || extractSupabaseUserName(activeSession.user) || undefined,
          existingBackendUser?.phone || extractSupabaseUserPhone(activeSession.user) || undefined,
          existingBackendUser,
        );
        setSession(nextSession);
        setAuthLoading(false);
        return { ok: true, session: nextSession };
      } catch (err: unknown) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Unable to save your selected role.',
        };
      } finally {
        submittingAuthRef.current = false;
      }
    },
    [persistRoleToBackend],
  );

  const switchRole = useCallback(
    async (nextRole: UserRole): Promise<AuthSession | null> => {
      if (!session) return null;

      const updatedLocal: AuthSession =
        nextRole === 'asha'
          ? {
              userId: session.userId,
              role: 'asha',
              name: session.name || ASHA_PROFILE.name,
              phone: session.phone || ASHA_PROFILE.phone,
              ashaId: session.ashaId || ASHA_PROFILE.id,
              workerId: session.workerId || ASHA_PROFILE.workerId,
            }
          : {
              userId: session.userId,
              role: 'patient',
              name: session.name || state.patients[0]?.fullName || 'Kavita Sharma',
              phone: session.phone || state.patients[0]?.phone || '112233445566',
              patientId: session.patientId || state.patients[0]?.id || 'pat-kavita',
            };

      setSession(updatedLocal);

      try {
        await fetchWithTimeout('/api/auth/me', {
          method: 'PUT',
          headers: await getAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            role: updatedLocal.role,
            displayName: updatedLocal.name,
            linkedPatientId: updatedLocal.patientId ?? 'pat-kavita',
            ashaId: updatedLocal.ashaId ?? ASHA_PROFILE.id,
            workerId: updatedLocal.workerId ?? null,
            phone: updatedLocal.phone,
          }),
        });
      } catch {
        // non-fatal if offline
      }

      return updatedLocal;
    },
    [session, state.patients],
  );

  const signOut = useCallback(async () => {
    resetGoogleOAuthState(true);
    setGoogleOAuthNotice(null);
    clearPendingOAuthIntent();
    setMemoryAccessToken(null);
    setSession(null);
    try {
      await supabaseClient.auth.signOut();
    } catch {
      // ignore sign-out error
    }
  }, [resetGoogleOAuthState]);

  const value = useMemo(
    () => ({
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
      completeOAuthCallback,
      finalizeOAuthRole,
      switchRole,
      signOut,
    }),
    [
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
      completeOAuthCallback,
      finalizeOAuthRole,
      switchRole,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
