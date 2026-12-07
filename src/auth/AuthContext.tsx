import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { getAuthHeaders, setMemoryAccessToken } from '@/lib/authToken';
import { supabaseClient } from '@/lib/supabaseClient';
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
}

type AuthActionResult =
  | { ok: true; session: AuthSession }
  | { ok: true; requiresEmailConfirmation: true; message: string }
  | { ok: false; error: string };

interface AuthContextValue {
  session: AuthSession | null;
  authLoading: boolean;
  signInWithSupabase: (params: SignInParams) => Promise<AuthActionResult>;
  signUpWithSupabase: (params: SignUpParams) => Promise<AuthActionResult>;
  switchRole: (role: UserRole) => Promise<AuthSession | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { state, findPatientByPhone, registerOrFindPatientAccount } = useUnifiedStore();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const submittingAuthRef = useRef<boolean>(false);

  const buildSessionFromSupabase = useCallback(
    (
      supabaseUser: SupabaseUser,
      backendUser?: BackendAuthUser | null,
      fallbackRole?: UserRole,
    ): AuthSession => {
      const meta = (supabaseUser.user_metadata ?? {}) as Record<string, unknown>;
      const metaRole: UserRole = meta.role === 'asha' ? 'asha' : 'patient';
      const metaName =
        typeof meta.full_name === 'string' && meta.full_name.trim()
          ? meta.full_name.trim()
          : null;
      const metaPhone =
        typeof meta.phone === 'string' && meta.phone.trim()
          ? meta.phone.trim()
          : null;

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
            matchedAsha?.name ||
            backendUser?.displayName ||
            metaName ||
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

  // Sync Supabase Auth session state (in-memory only)
  useEffect(() => {
    let active = true;

    const syncUser = async (
      supabaseUser: SupabaseUser | null,
      accessToken: string | null,
    ) => {
      if (!active) return;
      if (!supabaseUser || !accessToken) {
        setMemoryAccessToken(null);
        setSession(null);
        setAuthLoading(false);
        return;
      }

      setMemoryAccessToken(accessToken);

      if (submittingAuthRef.current) {
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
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

    void supabaseClient.auth.getSession().then(({ data }) => {
      void syncUser(data.session?.user ?? null, data.session?.access_token ?? null);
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
      subscriptionData.subscription.unsubscribe();
    };
  }, [buildSessionFromSupabase]);

  const persistRoleToBackend = useCallback(
    async (
      supabaseUser: SupabaseUser,
      accessToken: string,
      role: UserRole,
      displayName?: string,
      phone?: string,
    ): Promise<AuthSession> => {
      const cleanName = displayName?.trim() || undefined;
      const cleanPhone = phone?.trim() || undefined;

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
          displayName: cleanName || ASHA_PROFILE.name,
          linkedPatientId: 'pat-kavita',
          ashaId: ASHA_PROFILE.id,
          workerId: ASHA_PROFILE.workerId,
          phone: cleanPhone || ASHA_PROFILE.phone,
        };
      } else {
        const effectivePhone = cleanPhone || '112233445566';
        const patient = cleanPhone
          ? registerOrFindPatientAccount(effectivePhone, cleanName)
          : state.patients[0];

        rolePayload = {
          role: 'patient',
          displayName: cleanName || patient?.fullName || 'Kavita Sharma',
          linkedPatientId: patient?.id || 'pat-kavita',
          ashaId: ASHA_PROFILE.id,
          workerId: null,
          phone: cleanPhone || patient?.phone || '112233445566',
        };
      }

      try {
        const res = await fetch('/api/auth/me', {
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

        let nextSession: AuthSession;
        if (role) {
          const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
          const metaName =
            typeof meta.full_name === 'string' ? meta.full_name : undefined;
          const metaPhone =
            typeof meta.phone === 'string' ? meta.phone : undefined;
          nextSession = await persistRoleToBackend(
            data.user,
            accessToken,
            role,
            metaName,
            metaPhone,
          );
        } else {
          const res = await fetch('/api/auth/me', {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (res.ok) {
            const backendUser = (await res.json()) as BackendAuthUser;
            nextSession = buildSessionFromSupabase(data.user, backendUser);
          } else {
            nextSession = buildSessionFromSupabase(data.user, null);
          }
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
    [buildSessionFromSupabase, persistRoleToBackend],
  );

  const signUpWithSupabase = useCallback(
    async ({
      email,
      password,
      fullName,
      role,
      phone,
    }: SignUpParams): Promise<AuthActionResult> => {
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
              name: ASHA_PROFILE.name,
              phone: ASHA_PROFILE.phone,
              ashaId: ASHA_PROFILE.id,
              workerId: ASHA_PROFILE.workerId,
            }
          : {
              userId: session.userId,
              role: 'patient',
              name: state.patients[0]?.fullName || 'Kavita Sharma',
              phone: state.patients[0]?.phone || '112233445566',
              patientId: state.patients[0]?.id || 'pat-kavita',
            };

      setSession(updatedLocal);

      try {
        await fetch('/api/auth/me', {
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
    setMemoryAccessToken(null);
    setSession(null);
    try {
      await supabaseClient.auth.signOut();
    } catch {
      // ignore sign-out error
    }
  }, []);

  const value = useMemo(
    () => ({
      session,
      authLoading,
      signInWithSupabase,
      signUpWithSupabase,
      switchRole,
      signOut,
    }),
    [session, authLoading, signInWithSupabase, signUpWithSupabase, switchRole, signOut],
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
