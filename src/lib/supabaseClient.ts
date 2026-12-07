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

export const supabaseClient: SupabaseClient = createClient(
  rawUrl,
  rawPublishableKey,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);
