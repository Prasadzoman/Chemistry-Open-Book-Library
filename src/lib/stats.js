import { isSupabaseConfigured, supabase } from './supabase';

const SESSION_FLAG_KEY = 'chem_library_view_counted';

/**
 * Fetches the current overall website viewer count (read-only).
 * Returns null if the site_stats migration has not been run yet.
 */
export async function fetchTotalViews() {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const { data, error } = await supabase
      .from('site_stats')
      .select('value')
      .eq('id', 'total_views')
      .maybeSingle();

    if (error) {
      console.warn('[site_stats] fetchTotalViews failed:', error.message);
      return null;
    }
    if (!data) return null;
    return Number(data.value) || 0;
  } catch (err) {
    console.warn('[site_stats] fetchTotalViews error:', err);
    return null;
  }
}

let inFlightCountPromise = null;

/**
 * Increments the website viewer counter at most once per browser session,
 * then returns the latest overall count. Deduplicates concurrent calls (e.g.
 * React StrictMode double-mount) and fails gracefully if migration 007
 * has not been run yet.
 */
export async function recordAndFetchTotalViews() {
  if (!isSupabaseConfigured || !supabase) return null;

  if (inFlightCountPromise) {
    return inFlightCountPromise;
  }

  inFlightCountPromise = (async () => {
    try {
      const alreadyCounted =
        typeof sessionStorage !== 'undefined' &&
        sessionStorage.getItem(SESSION_FLAG_KEY) === '1';

      if (alreadyCounted) {
        return await fetchTotalViews();
      }

      // Mark optimistically to prevent duplicate increments on concurrent mounts
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(SESSION_FLAG_KEY, '1');
      }

      const { data, error } = await supabase.rpc('increment_site_views');
      if (error) {
        console.warn('[site_stats] increment_site_views failed:', error.message);
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem(SESSION_FLAG_KEY);
        }
        return await fetchTotalViews();
      }

      return Number(data) || 0;
    } catch (err) {
      console.warn('[site_stats] recordAndFetchTotalViews error:', err);
      return null;
    } finally {
      inFlightCountPromise = null;
    }
  })();

  return inFlightCountPromise;
}
