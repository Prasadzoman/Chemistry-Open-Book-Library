import { createClient } from '@supabase/supabase-js';

export const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
export const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://')
);

/**
 * Only the public anon/publishable key is ever used in the browser.
 * Never place the service_role key in frontend environment variables or code.
 */
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getSupabaseConfigError() {
  if (isSupabaseConfigured) return null;
  if (!supabaseUrl && !supabaseAnonKey) {
    return 'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY) are not configured yet.';
  }
  if (!supabaseUrl.startsWith('https://')) {
    return 'VITE_SUPABASE_URL must be a valid HTTPS URL (e.g. https://your-project.supabase.co).';
  }
  return 'VITE_SUPABASE_ANON_KEY is missing.';
}
