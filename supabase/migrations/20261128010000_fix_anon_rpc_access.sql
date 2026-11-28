-- ============================================================
-- MindMate — URGENT FIX (2026-11-28)
-- The staff RPCs were callable by logged-out (anon) visitors:
-- current_user_role() returned NULL, and "NULL NOT IN (...)" is not
-- TRUE, so the authorization check was skipped.
-- Safe to run more than once.
-- ============================================================

-- 1. Role helper never returns NULL anymore
CREATE OR REPLACE FUNCTION public.current_user_role()
  RETURNS TEXT
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = public
AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'none');
$$;

-- 2. Logged-out visitors cannot call any staff function at all
REVOKE EXECUTE ON FUNCTION public.current_user_role()                                      FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.staff_list_assessments(TEXT, TIMESTAMPTZ, BOOLEAN)       FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.staff_mark_intervention_done(UUID)                       FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.staff_dashboard_stats()                                  FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.staff_activity_since(TIMESTAMPTZ)                        FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.staff_stress_history()                                   FROM anon, public;

GRANT EXECUTE ON FUNCTION public.current_user_role()                                TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_list_assessments(TEXT, TIMESTAMPTZ, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_mark_intervention_done(UUID)                 TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_dashboard_stats()                            TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_activity_since(TIMESTAMPTZ)                  TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_stress_history()                             TO authenticated;
