-- Fix: infinite recursion en RLS entre routines ↔ routine_assignments.
--
-- El problema:
--   "routines: student reads assigned" consulta routine_assignments (con RLS)
--   "routine_assignments: coach" consulta routines (con RLS)
--   → loop infinito cada vez que se lee la tabla routines.
--
-- La solución: funciones SECURITY DEFINER que consultan las tablas
-- padre sin pasar por RLS, cortando el ciclo.

-- ── Helpers SECURITY DEFINER ──────────────────────────────────────────────────

-- ¿La rutina le pertenece al coach autenticado?
CREATE OR REPLACE FUNCTION public.is_own_routine(p_routine_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.routines
    WHERE id = p_routine_id AND trainer_id = auth.uid()
  );
$$;

-- ¿El día de rutina le pertenece al coach autenticado?
CREATE OR REPLACE FUNCTION public.is_own_routine_day(p_day_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.routine_days rd
    JOIN public.routines r ON r.id = rd.routine_id
    WHERE rd.id = p_day_id AND r.trainer_id = auth.uid()
  );
$$;

-- ¿La sección de rutina le pertenece al coach autenticado?
CREATE OR REPLACE FUNCTION public.is_own_routine_section(p_section_id uuid)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.routine_sections rs
    JOIN public.routine_days rd ON rd.id = rs.day_id
    JOIN public.routines r ON r.id = rd.routine_id
    WHERE rs.id = p_section_id AND r.trainer_id = auth.uid()
  );
$$;

-- ── routine_assignments ───────────────────────────────────────────────────────

DROP POLICY IF EXISTS "routine_assignments: coach" ON public.routine_assignments;
CREATE POLICY "routine_assignments: coach" ON public.routine_assignments
  FOR ALL USING (public.is_own_routine(routine_id));

-- ── routine_days ─────────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "routine_days: coach" ON public.routine_days;
CREATE POLICY "routine_days: coach" ON public.routine_days
  FOR ALL USING (public.is_own_routine(routine_id));

-- ── routine_sections ─────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "routine_sections: coach" ON public.routine_sections;
CREATE POLICY "routine_sections: coach" ON public.routine_sections
  FOR ALL USING (public.is_own_routine_day(day_id));

-- ── routine_exercises ────────────────────────────────────────────────────────

DROP POLICY IF EXISTS "routine_exercises: coach" ON public.routine_exercises;
CREATE POLICY "routine_exercises: coach" ON public.routine_exercises
  FOR ALL USING (public.is_own_routine_section(section_id));
