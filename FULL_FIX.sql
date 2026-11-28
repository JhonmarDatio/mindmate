-- ============================================================
-- FULL FIX — Run this entire script in Supabase SQL Editor
-- ============================================================


-- ============================================================
-- PART 0: FIX THE AUTH PROFILE TRIGGER
-- ============================================================
-- The trigger runs during auth.users inserts. Keep it independent
-- of client RLS policies and never trust writable user metadata
-- for authorization-sensitive profile fields.
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role, consent_status)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', ''),
    'student',
    FALSE
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ============================================================
-- PART 1: FIX RLS POLICIES (removes recursive queries + closes
--         privilege-escalation via user_metadata — S1 CRITICAL)
-- ============================================================
-- user_metadata is writable by the user. Policies must NOT read
-- role from there. Instead we use a SECURITY DEFINER helper that
-- reads role from public.profiles, which only the service-role
-- key can modify.
-- ============================================================

-- 1a. Create the SECURITY DEFINER helper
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

-- 1b. Rebuild profiles policies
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

-- 1c. Fix own-update policy — add WITH CHECK so students cannot
--     write a different role into their own row (second escalation path)
DROP POLICY IF EXISTS "profiles: own update" ON public.profiles;
CREATE POLICY "profiles: own update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = public.current_user_role());

-- 1d. Fix assessments policy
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

-- 1e. Fix chatbot policy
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


-- ============================================================
-- PART 2: CREATE MISSING PROFILES
-- ============================================================
-- NOTE: Role is intentionally defaulted to 'student' regardless of
-- user_metadata to prevent privilege escalation. Assign real roles
-- explicitly in PART 3 below.
-- ============================================================

INSERT INTO public.profiles (id, email, name, role, consent_status)
SELECT 
  id,
  email,
  COALESCE(NULLIF(raw_user_meta_data->>'name', ''), split_part(email, '@', 1)),
  'student',   -- always default to student; set real roles in PART 3
  false
FROM auth.users
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  name  = CASE WHEN profiles.name = '' THEN EXCLUDED.name ELSE profiles.name END;
  -- role is NOT updated here — only PART 3 explicit assignments change it


-- ============================================================
-- PART 3: SET CORRECT ROLES FOR TEST ACCOUNTS
-- ============================================================

-- ⚠ DEVELOPMENT ONLY — DO NOT RUN ON PRODUCTION.
-- Anyone who registers one of these emails would be promoted. On production,
-- assign roles from the Super Admin "Manage Accounts" page instead, and
-- delete these test accounts before going live.
-- UPDATE public.profiles SET role = 'superadmin' WHERE email = 'admin@test.com';
-- UPDATE public.profiles SET role = 'counselor'  WHERE email = 'counselor@test.com';
-- UPDATE public.profiles SET role = 'student'    WHERE email = 'student@test.com';


-- ============================================================
-- PART 4: SYNC ROLES TO AUTH USER METADATA (cosmetic only)
-- ============================================================
-- Authorization now reads from public.profiles via current_user_role(),
-- NOT from user_metadata. This sync is kept only so that display name
-- and role are visible in the Supabase Auth dashboard. It has zero
-- effect on RLS decisions.
-- ============================================================

UPDATE auth.users
SET raw_user_meta_data = 
  COALESCE(raw_user_meta_data, '{}'::jsonb) || 
  jsonb_build_object('role', p.role, 'name', p.name)
FROM public.profiles p
WHERE auth.users.id = p.id;


-- ============================================================
-- VERIFY — Check results
-- ============================================================

SELECT 
  u.email,
  u.raw_user_meta_data->>'role' AS jwt_role,
  p.role AS profile_role,
  p.name
FROM auth.users u
JOIN public.profiles p ON p.id = u.id
ORDER BY p.role;
