-- ═══════════════════════════════════════════════════════════════════════════
-- RLS Fase 2 — PRENDER RLS en el grupo de RUTINAS  ⚠️ PASO DELIBERADO
-- routines, routine_assignments, routine_days, routine_sections, routine_exercises
--
-- Requisito: RPC get_client_routine_preview ya desplegado (migración 20260623150000).
--
-- ┌─────────────────────────────────────────────────────────────────────────┐
-- │ ROLLBACK (correr las 5):                                                 │
-- │   ALTER TABLE public.routines           DISABLE ROW LEVEL SECURITY;      │
-- │   ALTER TABLE public.routine_assignments DISABLE ROW LEVEL SECURITY;     │
-- │   ALTER TABLE public.routine_days        DISABLE ROW LEVEL SECURITY;     │
-- │   ALTER TABLE public.routine_sections    DISABLE ROW LEVEL SECURITY;     │
-- │   ALTER TABLE public.routine_exercises   DISABLE ROW LEVEL SECURITY;     │
-- └─────────────────────────────────────────────────────────────────────────┘
--
-- Cobertura:
--   • Escrituras (armado de rutinas) → API routes service_role, saltean RLS
--   • Atleta lee su rutina → páginas server (getClientAppData) + RPC preview
--   • Coach lee routines/assignments en el browser → políticas por ownership
--   • Políticas por cadena (routine.trainer_id / assignment→client) cubren
--     también el fallback directo y cualquier read autenticado.
-- ═══════════════════════════════════════════════════════════════════════════

-- Limpia políticas previas de las 5 tablas
DO $$
DECLARE pol record; tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['routines','routine_assignments','routine_days','routine_sections','routine_exercises']
  LOOP
    FOR pol IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=tbl
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', pol.policyname, tbl);
    END LOOP;
  END LOOP;
END $$;

-- ── routines ─────────────────────────────────────────────────────────────────
CREATE POLICY "routines_coach_all" ON public.routines
  FOR ALL USING (trainer_id = auth.uid()) WITH CHECK (trainer_id = auth.uid());

CREATE POLICY "routines_athlete_select" ON public.routines
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.routine_assignments ra
    JOIN public.clients c ON c.id = ra.client_id
    WHERE ra.routine_id = routines.id AND c.user_id = auth.uid()
  ));

CREATE POLICY "routines_superadmin_all" ON public.routines
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── routine_assignments ──────────────────────────────────────────────────────
CREATE POLICY "routine_assignments_coach_all" ON public.routine_assignments
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.clients c
    WHERE c.id = routine_assignments.client_id AND c.trainer_id = auth.uid()
  )) WITH CHECK (EXISTS (
    SELECT 1 FROM public.clients c
    WHERE c.id = routine_assignments.client_id AND c.trainer_id = auth.uid()
  ));

CREATE POLICY "routine_assignments_athlete_select" ON public.routine_assignments
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.clients c
    WHERE c.id = routine_assignments.client_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "routine_assignments_superadmin_all" ON public.routine_assignments
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── routine_days ─────────────────────────────────────────────────────────────
CREATE POLICY "routine_days_coach_all" ON public.routine_days
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.routines r
    WHERE r.id = routine_days.routine_id AND r.trainer_id = auth.uid()
  )) WITH CHECK (EXISTS (
    SELECT 1 FROM public.routines r
    WHERE r.id = routine_days.routine_id AND r.trainer_id = auth.uid()
  ));

CREATE POLICY "routine_days_athlete_select" ON public.routine_days
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.routine_assignments ra
    JOIN public.clients c ON c.id = ra.client_id
    WHERE ra.routine_id = routine_days.routine_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "routine_days_superadmin_all" ON public.routine_days
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── routine_sections ─────────────────────────────────────────────────────────
CREATE POLICY "routine_sections_coach_all" ON public.routine_sections
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.routine_days d
    JOIN public.routines r ON r.id = d.routine_id
    WHERE d.id = routine_sections.day_id AND r.trainer_id = auth.uid()
  )) WITH CHECK (EXISTS (
    SELECT 1 FROM public.routine_days d
    JOIN public.routines r ON r.id = d.routine_id
    WHERE d.id = routine_sections.day_id AND r.trainer_id = auth.uid()
  ));

CREATE POLICY "routine_sections_athlete_select" ON public.routine_sections
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.routine_days d
    JOIN public.routine_assignments ra ON ra.routine_id = d.routine_id
    JOIN public.clients c ON c.id = ra.client_id
    WHERE d.id = routine_sections.day_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "routine_sections_superadmin_all" ON public.routine_sections
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── routine_exercises ────────────────────────────────────────────────────────
CREATE POLICY "routine_exercises_coach_all" ON public.routine_exercises
  FOR ALL USING (EXISTS (
    SELECT 1 FROM public.routine_sections s
    JOIN public.routine_days d ON d.id = s.day_id
    JOIN public.routines r ON r.id = d.routine_id
    WHERE s.id = routine_exercises.section_id AND r.trainer_id = auth.uid()
  )) WITH CHECK (EXISTS (
    SELECT 1 FROM public.routine_sections s
    JOIN public.routine_days d ON d.id = s.day_id
    JOIN public.routines r ON r.id = d.routine_id
    WHERE s.id = routine_exercises.section_id AND r.trainer_id = auth.uid()
  ));

CREATE POLICY "routine_exercises_athlete_select" ON public.routine_exercises
  FOR SELECT USING (EXISTS (
    SELECT 1 FROM public.routine_sections s
    JOIN public.routine_days d ON d.id = s.day_id
    JOIN public.routine_assignments ra ON ra.routine_id = d.routine_id
    JOIN public.clients c ON c.id = ra.client_id
    WHERE s.id = routine_exercises.section_id AND c.user_id = auth.uid()
  ));

CREATE POLICY "routine_exercises_superadmin_all" ON public.routine_exercises
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── PRENDER RLS en las 5 ─────────────────────────────────────────────────────
ALTER TABLE public.routines            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_days        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_sections    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_exercises   ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
