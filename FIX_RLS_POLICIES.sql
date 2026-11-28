-- ============================================================
-- FIX: Remove recursive RLS policies on profiles table
--      AND close privilege-escalation via user_metadata (S1 CRITICAL)
-- Run this in: Supabase Dashboard → SQL Editor
-- ============================================================
-- IMPORTANT: The old version read role from
--   auth.jwt() -> 'user_metadata' ->> 'role'
-- user_metadata is writable by the user, so any student could call
--   supabase.auth.updateUser({ data: { role: 'superadmin' } })
-- and instantly gain superadmin access. This version replaces every
-- user_metadata check with public.current_user_role(), a SECURITY
-- DEFINER function that reads directly from public.profiles.
-- ============================================================

-- 1. Create the SECURITY DEFINER helper
--    STABLE + SET search_path = fast, non-recursive, non-forgeable.
CREATE OR REPLACE FUNCTION public.current_user_role()
  RETURNS TEXT
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM public;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

-- 2. Rebuild every staff policy on the helper instead of user_metadata
DROP POLICY IF EXISTS "profiles: staff read all"        ON public.profiles;
DROP POLICY IF EXISTS "profiles: superadmin update all" ON public.profiles;
DROP POLICY IF EXISTS "profiles: superadmin delete"     ON public.profiles;

CREATE POLICY "profiles: staff read all"
  ON public.profiles FOR SELECT
  USING (public.current_user_role() IN ('counselor', 'superadmin'));

CREATE POLICY "profiles: superadmin update all"
  ON public.profiles FOR UPDATE
  USING (public.current_user_role() = 'superadmin');

CREATE POLICY "profiles: superadmin delete"
  ON public.profiles FOR DELETE
  USING (public.current_user_role() = 'superadmin');

DROP POLICY IF EXISTS "assessments: staff read consented" ON public.assessments;
CREATE POLICY "assessments: staff read consented"
  ON public.assessments FOR SELECT
  USING (
    auth.uid() = user_id
    OR (
      consent_status = TRUE
      AND public.current_user_role() IN ('counselor', 'superadmin')
    )
  );

DROP POLICY IF EXISTS "chat: staff read risk" ON public.chatbot_logs;
CREATE POLICY "chat: staff read risk"
  ON public.chatbot_logs FOR SELECT
  USING (
    auth.uid() = user_id
    OR (
      risk_flag = TRUE
      AND public.current_user_role() IN ('counselor', 'superadmin')
    )
  );

-- 3. Stop users from editing their own role through the profiles table.
--    (WITH CHECK is required — a USING-only UPDATE policy lets the row be
--     rewritten to anything, including role='superadmin'.)
DROP POLICY IF EXISTS "profiles: own update" ON public.profiles;
CREATE POLICY "profiles: own update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = public.current_user_role());

-- ============================================================
-- DONE ✅ — Recursive RLS policies replaced with SECURITY DEFINER
--           helper. user_metadata can no longer escalate privileges.
--           Own-update policy now enforces WITH CHECK.
-- ============================================================
