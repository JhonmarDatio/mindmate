-- ============================================================
-- MindMate — Deployment readiness migration (2026-11-28)
--
-- Safe to run more than once. Run this in the Supabase SQL Editor
-- (or `npx supabase db push`) AFTER SUPABASE_SETUP.sql / FULL_FIX.sql.
--
-- What it does:
--   1. Makes sure every column the app uses exists
--   2. Re-creates current_user_role() (non-recursive role lookup)
--   3. Staff RPCs: anonymous-aware assessment list, dashboard stats,
--      analytics, mark-intervention-done (no broad UPDATE policy needed)
--   4. Realtime on chatbot_logs + assessments for counselor alerts
--   5. Rate-limit index for the AI chat Edge Function
-- ============================================================


-- ── 1. COLUMNS ──────────────────────────────────────────────
ALTER TABLE public.assessments  ADD COLUMN IF NOT EXISTS domain_scores          JSONB;
ALTER TABLE public.assessments  ADD COLUMN IF NOT EXISTS intervention_done      BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.assessments  ADD COLUMN IF NOT EXISTS ai_suggestions         JSONB;   -- cached student strategies
ALTER TABLE public.chatbot_logs ADD COLUMN IF NOT EXISTS session_id             TEXT;

-- Counselor recommendations are kept OUT of the assessments row, because
-- students can read their own assessment rows. RLS on with no policies =
-- only the Edge Function (service role) can read/write it.
CREATE TABLE IF NOT EXISTS public.assessment_counselor_notes (
  assessment_id UUID PRIMARY KEY REFERENCES public.assessments(id) ON DELETE CASCADE,
  suggestions   JSONB NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.assessment_counselor_notes ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_chat_user_created ON public.chatbot_logs(user_id, created_at DESC);


-- ── 2. ROLE HELPER ──────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.current_user_role()
  RETURNS TEXT
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = public
AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'none');
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

-- Students must not be able to change their own role.
DROP POLICY IF EXISTS "profiles: own update" ON public.profiles;
CREATE POLICY "profiles: own update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = public.current_user_role());


-- ── 3a. STAFF: ASSESSMENT LIST (anonymous-aware) ────────────
-- Returns ALL assessments to counselors/superadmins. When the student
-- did NOT consent, identity fields (user_id, name, email) are NULL so
-- the record shows as "Anonymous" but still counts and can be acted on.
DROP FUNCTION IF EXISTS public.staff_list_assessments(TEXT, TIMESTAMPTZ, BOOLEAN);
CREATE OR REPLACE FUNCTION public.staff_list_assessments(
  p_stress_level TEXT        DEFAULT NULL,
  p_since        TIMESTAMPTZ DEFAULT NULL,
  p_latest_only  BOOLEAN     DEFAULT FALSE
)
RETURNS TABLE (
  id                UUID,
  user_id           UUID,
  student_key       TEXT,
  student_name      TEXT,
  student_email     TEXT,
  score             INTEGER,
  percentage        INTEGER,
  stress_level      TEXT,
  consent_status    BOOLEAN,
  intervention_done BOOLEAN,
  domain_scores     JSONB,
  created_at        TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(public.current_user_role(), 'none') NOT IN ('counselor', 'superadmin') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  WITH base AS (
    SELECT a.*,
           ROW_NUMBER() OVER (PARTITION BY a.user_id ORDER BY a.created_at DESC) AS rn
    FROM public.assessments a
  )
  SELECT
    b.id,
    CASE WHEN b.consent_status THEN b.user_id END,
    md5(b.user_id::text),
    CASE WHEN b.consent_status THEN p.name  END,
    CASE WHEN b.consent_status THEN p.email END,
    b.score,
    b.percentage,
    b.stress_level,
    b.consent_status,
    b.intervention_done,
    b.domain_scores,
    b.created_at
  FROM base b
  LEFT JOIN public.profiles p ON p.id = b.user_id
  WHERE (p_stress_level IS NULL OR b.stress_level = p_stress_level)
    AND (p_since IS NULL OR b.created_at >= p_since)
    AND (NOT p_latest_only OR b.rn = 1)
  ORDER BY b.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_list_assessments(TEXT, TIMESTAMPTZ, BOOLEAN) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_list_assessments(TEXT, TIMESTAMPTZ, BOOLEAN) TO authenticated;


-- ── 3b. STAFF: MARK INTERVENTION DONE ───────────────────────
-- Only flips intervention_done; counselors cannot edit scores.
CREATE OR REPLACE FUNCTION public.staff_mark_intervention_done(p_assessment_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(public.current_user_role(), 'none') NOT IN ('counselor', 'superadmin') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  UPDATE public.assessments
     SET intervention_done = TRUE
   WHERE id = p_assessment_id;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_mark_intervention_done(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_mark_intervention_done(UUID) TO authenticated;


-- ── 3c. STAFF: DASHBOARD STATS (aggregates only, no identities) ──
CREATE OR REPLACE FUNCTION public.staff_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSONB;
BEGIN
  IF COALESCE(public.current_user_role(), 'none') NOT IN ('counselor', 'superadmin') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'totalStudents',    (SELECT COUNT(*) FROM public.profiles WHERE role = 'student'),
    'totalAssessments', (SELECT COUNT(*) FROM public.assessments),
    'consentedCount',   (SELECT COUNT(*) FROM public.assessments WHERE consent_status),
    'chatLogs',         (SELECT COUNT(*) FROM public.chatbot_logs),
    'flaggedChats',     (SELECT COUNT(*) FROM public.chatbot_logs WHERE risk_flag),
    'moodLogs',         (SELECT COUNT(*) FROM public.mood_tracking),
    'stressDistribution', jsonb_build_object(
      'Low',      (SELECT COUNT(*) FROM public.assessments WHERE stress_level = 'Low'),
      'Mild',     (SELECT COUNT(*) FROM public.assessments WHERE stress_level = 'Mild'),
      'Moderate', (SELECT COUNT(*) FROM public.assessments WHERE stress_level = 'Moderate'),
      'High',     (SELECT COUNT(*) FROM public.assessments WHERE stress_level = 'High')
    )
  ) INTO result;

  RETURN result;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_dashboard_stats() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_dashboard_stats() TO authenticated;


-- ── 3d. STAFF: ACTIVITY FEED FOR ANALYTICS (timestamps only) ──
CREATE OR REPLACE FUNCTION public.staff_activity_since(p_since TIMESTAMPTZ)
RETURNS TABLE (kind TEXT, created_at TIMESTAMPTZ)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(public.current_user_role(), 'none') NOT IN ('counselor', 'superadmin') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT 'assessment'::TEXT, a.created_at FROM public.assessments   a WHERE a.created_at >= p_since
    UNION ALL
    SELECT 'mood'::TEXT,       m.created_at FROM public.mood_tracking m WHERE m.created_at >= p_since
    UNION ALL
    SELECT 'chat'::TEXT,       c.created_at FROM public.chatbot_logs  c WHERE c.created_at >= p_since;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_activity_since(TIMESTAMPTZ) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_activity_since(TIMESTAMPTZ) TO authenticated;


-- ── 3e. STAFF: STRESS HISTORY PER (hashed) STUDENT ──────────
CREATE OR REPLACE FUNCTION public.staff_stress_history()
RETURNS TABLE (student_key TEXT, stress_level TEXT, created_at TIMESTAMPTZ)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(public.current_user_role(), 'none') NOT IN ('counselor', 'superadmin') THEN
    RAISE EXCEPTION 'Not authorized' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
    SELECT md5(a.user_id::text), a.stress_level, a.created_at
    FROM public.assessments a
    ORDER BY a.created_at ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_stress_history() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_stress_history() TO authenticated;


-- ── 4. REALTIME (counselor alerts) ──────────────────────────
-- Realtime respects RLS: counselors only receive risk-flagged chats
-- and consented assessments, exactly what they can already SELECT.
-- (Anonymous High assessments are picked up by polling in RiskAlerts.jsx.)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'chatbot_logs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.chatbot_logs;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'assessments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.assessments;
  END IF;
END $$;
