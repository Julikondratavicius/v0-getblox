-- Fix: infinite recursion in routines RLS policies.
--
-- Root cause: routine_assignments_club_staff_select queries public.routines
-- directly, which triggers routines_athlete_select, which queries
-- routine_assignments, creating a cycle.
--
-- Fix: use SECURITY DEFINER helper functions that read club_id / trainer_id
-- from routines/routine_days/routine_sections bypassing RLS, so the policies
-- on child tables never re-enter the RLS graph on the parent.

-- ── Helper: routine_club_id(uuid) ────────────────────────────────────────────
-- Returns club_id of a routine without triggering RLS on routines.
CREATE OR REPLACE FUNCTION public.routine_club_id(p_routine_id uuid)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT club_id FROM public.routines WHERE id = p_routine_id;
$$;

-- ── Helper: routine_day_club_id(uuid) ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.routine_day_club_id(p_day_id uuid)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT r.club_id
  FROM public.routine_days d
  JOIN public.routines r ON r.id = d.routine_id
  WHERE d.id = p_day_id;
$$;

-- ── Helper: routine_section_club_id(uuid) ────────────────────────────────────
CREATE OR REPLACE FUNCTION public.routine_section_club_id(p_section_id uuid)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT r.club_id
  FROM public.routine_sections s
  JOIN public.routine_days d ON d.id = s.day_id
  JOIN public.routines r ON r.id = d.routine_id
  WHERE s.id = p_section_id;
$$;

GRANT EXECUTE ON FUNCTION public.routine_club_id(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.routine_day_club_id(uuid) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.routine_section_club_id(uuid) TO authenticated, anon;

-- ── Re-create club-staff policies on child tables without direct routines join ─

-- routine_assignments: SELECT
DROP POLICY IF EXISTS "routine_assignments_club_staff_select" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_select" ON public.routine_assignments
  FOR SELECT
  USING (
    public.can_manage_club_routines(public.routine_club_id(routine_id))
  );

-- routine_assignments: INSERT
DROP POLICY IF EXISTS "routine_assignments_club_staff_insert" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_insert" ON public.routine_assignments
  FOR INSERT
  WITH CHECK (
    public.can_manage_club_routines(public.routine_club_id(routine_id))
  );

-- routine_assignments: UPDATE
DROP POLICY IF EXISTS "routine_assignments_club_staff_update" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_update" ON public.routine_assignments
  FOR UPDATE
  USING  (public.can_manage_club_routines(public.routine_club_id(routine_id)))
  WITH CHECK (public.can_manage_club_routines(public.routine_club_id(routine_id)));

-- routine_assignments: DELETE
DROP POLICY IF EXISTS "routine_assignments_club_staff_delete" ON public.routine_assignments;
CREATE POLICY "routine_assignments_club_staff_delete" ON public.routine_assignments
  FOR DELETE
  USING (public.can_manage_club_routines(public.routine_club_id(routine_id)));

-- routine_days: club staff
DROP POLICY IF EXISTS "routine_days_club_staff_all" ON public.routine_days;
CREATE POLICY "routine_days_club_staff_all" ON public.routine_days
  FOR ALL
  USING  (public.can_manage_club_routines(public.routine_club_id(routine_id)))
  WITH CHECK (public.can_manage_club_routines(public.routine_club_id(routine_id)));

-- routine_sections: club staff
DROP POLICY IF EXISTS "routine_sections_club_staff_all" ON public.routine_sections;
CREATE POLICY "routine_sections_club_staff_all" ON public.routine_sections
  FOR ALL
  USING  (public.can_manage_club_routines(public.routine_day_club_id(day_id)))
  WITH CHECK (public.can_manage_club_routines(public.routine_day_club_id(day_id)));

-- routine_exercises: club staff
DROP POLICY IF EXISTS "routine_exercises_club_staff_all" ON public.routine_exercises;
CREATE POLICY "routine_exercises_club_staff_all" ON public.routine_exercises
  FOR ALL
  USING  (public.can_manage_club_routines(public.routine_section_club_id(section_id)))
  WITH CHECK (public.can_manage_club_routines(public.routine_section_club_id(section_id)));

NOTIFY pgrst, 'reload schema';
