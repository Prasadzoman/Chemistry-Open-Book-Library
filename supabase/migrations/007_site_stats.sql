-- =============================================================================
-- Migration 007: Overall Website Viewers Counter
-- Safe, atomic visitor counter stored in PostgreSQL.
-- Public visitors can read the count and increment it ONLY via the controlled
-- RPC function (no direct UPDATE/DELETE access is granted to clients).
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.site_stats (
  id TEXT PRIMARY KEY,
  value BIGINT NOT NULL DEFAULT 0 CHECK (value >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed the counter row (idempotent)
INSERT INTO public.site_stats (id, value)
VALUES ('total_views', 0)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS
ALTER TABLE public.site_stats ENABLE ROW LEVEL SECURITY;

-- Least-privilege grants: clients can read only; writes go solely through RPC
REVOKE INSERT, UPDATE, DELETE ON public.site_stats FROM anon, authenticated;
GRANT SELECT ON public.site_stats TO anon, authenticated;

DROP POLICY IF EXISTS "Public can view site stats" ON public.site_stats;
CREATE POLICY "Public can view site stats"
  ON public.site_stats
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Atomic increment function
CREATE OR REPLACE FUNCTION public.increment_site_views()
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_count BIGINT;
BEGIN
  INSERT INTO public.site_stats (id, value, updated_at)
  VALUES ('total_views', 1, now())
  ON CONFLICT (id) DO UPDATE
    SET value = public.site_stats.value + 1,
        updated_at = now()
  RETURNING value INTO new_count;

  RETURN new_count;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_site_views() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_site_views() TO anon, authenticated;

-- Reload PostgREST schema cache so the new table & RPC are immediately available
NOTIFY pgrst, 'reload schema';
