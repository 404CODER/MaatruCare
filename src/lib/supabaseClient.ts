import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import supabaseConfig from '../../supabase-config.json';

const rawUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ||
  supabaseConfig.url?.trim() ||
  '';

const rawPublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  supabaseConfig.publishableKey?.trim() ||
  '';

if (!rawUrl || !rawPublishableKey) {
  throw new Error(
    'Missing Supabase frontend configuration: set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY or configure supabase-config.json.',
  );
}

/**
 * Deployed production OAuth callback URL configured in Supabase Auth Redirect URLs.
 */
export const GOOGLE_OAUTH_REDIRECT_URL =
  'https://maatrucare-429519540900.asia-south1.run.app/auth/callback';

export interface OAuthCallbackParams {
  code: string | null;
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
  hasHashAccessToken: boolean;
}

function readOAuthParamsFromLocation(): OAuthCallbackParams {
  if (typeof window === 'undefined') {
    return {
      code: null,
      error: null,
      errorCode: null,
      errorDescription: null,
      hasHashAccessToken: false,
    };
  }
  const searchParams = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(rawHash);

  return {
    code: searchParams.get('code'),
    error: searchParams.get('error') || hashParams.get('error'),
    errorCode: searchParams.get('error_code') || hashParams.get('error_code'),
    errorDescription:
      searchParams.get('error_description') || hashParams.get('error_description'),
    hasHashAccessToken: Boolean(hashParams.get('access_token')),
  };
}

// Capture callback query/hash synchronously before Supabase's detectSessionInUrl cleans the URL.
let initialOAuthCallbackSnapshot: OAuthCallbackParams | null = (() => {
  if (typeof window === 'undefined') return null;
  const normalizedPath = window.location.pathname.replace(/\/+$/, '');
  const params = readOAuthParamsFromLocation();
  const hasAnyParam = Boolean(
    params.code ||
      params.error ||
      params.errorCode ||
      params.errorDescription ||
      params.hasHashAccessToken,
  );
  if (normalizedPath === '/auth/callback' || hasAnyParam) {
    return params;
  }
  return null;
})();

export function consumeInitialOAuthCallback(): OAuthCallbackParams {
  const snapshot = initialOAuthCallbackSnapshot;
  initialOAuthCallbackSnapshot = null;
  const live = readOAuthParamsFromLocation();
  return {
    code: live.code || snapshot?.code || null,
    error: live.error || snapshot?.error || null,
    errorCode: live.errorCode || snapshot?.errorCode || null,
    errorDescription: live.errorDescription || snapshot?.errorDescription || null,
    hasHashAccessToken: live.hasHashAccessToken || Boolean(snapshot?.hasHashAccessToken),
  };
}

export const supabaseClient: SupabaseClient = createClient(
  rawUrl,
  rawPublishableKey,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'pkce',
    },
  },
);
