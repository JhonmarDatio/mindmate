-- ============================================================
-- MindMate — Privacy & integrity hardening (2026-11-28)
-- Run AFTER 20261128000000 and 20261128010000. Safe to run more than once.
--
--   1. Anonymous student_key can no longer be reversed by staff
--      (was md5(user_id); staff can read every profile id)
--   2. Students cannot forge chat logs (only the Edge Function writes them)
--   3. Students cannot pre-set intervention_done / ai_suggestions or
--      submit out-of-range scores when inserting an assessment
-- ============================================================


-- ── 1. SECRET-SALTED STUDENT KEY ────────────────────────────
-- The `private` schema is not exposed through the API, so no client
-- (student or staff) can read the salt.
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM public, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.app_secrets (
  name  TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
REVOKE ALL ON private.app_secrets FROM public, anon, authenticated;

INSERT INTO private.app_secrets (name, value)
VALUES ('student_key_salt', md5(gen_random_uuid()::text || clock_timestamp()::text) || md5(gen_random_uuid()::text))
ON CONFLICT (name) DO NOTHING;

CREATE OR REPLACE FUNCTION private.student_key(p_user_id UUID)
  RETURNS TEXT
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = private, public
AS $$
  SELECT md5((SELECT value FROM private.app_secrets WHERE name = 'student_key_salt') || ':' || p_user_id::text);
$$;
REVOKE ALL ON FUNCTION private.student_key(UUID) FROM public, anon, authenticated;


-- Re-create the two staff RPCs that expose student_key.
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
    private.student_key(b.user_id),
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
    SELECT private.student_key(a.user_id), a.stress_level, a.created_at
    FROM public.assessments a
    ORDER BY a.created_at ASC;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.staff_list_assessments(TEXT, TIMESTAMPTZ, BOOLEAN) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.staff_stress_history()                             FROM anon, public;
GRANT  EXECUTE ON FUNCTION public.staff_list_assessments(TEXT, TIMESTAMPTZ, BOOLEAN) TO authenticated;
GRANT  EXECUTE ON FUNCTION public.staff_stress_history()                             TO authenticated;


-- ── 2. CHAT LOGS: SERVER-ONLY WRITES ────────────────────────
-- The ai-chat Edge Function (service role) saves every message, including
-- when the AI is down, so students no longer need an INSERT policy.
DROP POLICY IF EXISTS "chat: own insert" ON public.chatbot_logs;


-- ── 3. ASSESSMENT INSERT GUARD ──────────────────────────────
CREATE OR REPLACE FUNCTION public.guard_assessment_insert()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Only staff (via staff_mark_intervention_done) and the Edge Function set these.
  NEW.intervention_done := FALSE;
  NEW.ai_suggestions    := NULL;

  -- 21 questions x max 3 points
  IF NEW.score < 0 OR NEW.score > 63 OR NEW.percentage < 0 OR NEW.percentage > 100 THEN
    RAISE EXCEPTION 'Invalid assessment score' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_assessment_insert ON public.assessments;
CREATE TRIGGER guard_assessment_insert
  BEFORE INSERT ON public.assessments
  FOR EACH ROW EXECUTE FUNCTION public.guard_assessment_insert();
