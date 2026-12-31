-- =============================================================================
-- Migration 004: One-Time Manual Administrator Setup Template
--
-- SECURITY NOTICE:
-- Do NOT hardcode passwords or commit personal credentials to Git.
-- Follow these steps manually in your Supabase Dashboard:
--
-- 1. Go to Authentication -> Providers -> Email and make sure:
--    - "Enable Email provider" is ON
--    - "Confirm email" is ON (recommended)
-- 2. Go to Authentication -> Settings (or Sign In / Users) and DISABLE
--    "Allow new users to sign up" so public self-registration is blocked.
-- 3. Go to Authentication -> Users -> "Add user" -> "Create new user".
--    Enter the Department administrator's email and a strong unique password.
--    Enable "Auto Confirm User" so the account is immediately ready.
-- 4. Copy the generated User UID (or use their email below) and run ONLY the
--    INSERT statement below in the Supabase SQL Editor.
-- 5. Verify with: SELECT * FROM public.admin_users;
-- =============================================================================

/*
INSERT INTO public.admin_users (id, role)
SELECT id, 'admin'
FROM auth.users
WHERE email = 'REPLACE_WITH_ADMIN_EMAIL@college.edu'
ON CONFLICT (id) DO NOTHING;
*/

-- Verification query (safe to run anytime):
SELECT
  a.id,
  u.email,
  a.role,
  a.created_at
FROM public.admin_users a
JOIN auth.users u ON u.id = a.id;
