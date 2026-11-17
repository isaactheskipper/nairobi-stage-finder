import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const adminConfigured = Boolean(url && anonKey);

/**
 * Browser client using only the public URL and anon/publishable key.
 * Authorization is enforced server-side by RLS and the admin allowlist RPCs.
 */
export const adminSupabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
          storageKey: 'stage.admin.auth.v1',
        },
      })
    : null;
