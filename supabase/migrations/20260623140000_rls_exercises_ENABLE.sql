-- ═══════════════════════════════════════════════════════════════════════════
-- RLS Fase 2 — PRENDER RLS en `exercises`  ⚠️ PASO DELIBERADO
--
-- exercises es un CATÁLOGO (sin PII): nombres, videos, grupos musculares.
-- Lectura pública (el atleta lee los ejercicios de su rutina); escritura solo
-- del creador (custom) o por API routes (service_role, saltean RLS).
--
-- ┌─────────────────────────────────────────────────────────────────────────┐
-- │ ROLLBACK:  ALTER TABLE public.exercises DISABLE ROW LEVEL SECURITY;      │
-- └─────────────────────────────────────────────────────────────────────────┘
--
-- No requiere refactor de código: no hay escrituras directas del browser y las
-- lecturas las cubre la política pública.
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE pol record;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies
             WHERE schemaname = 'public' AND tablename = 'exercises'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.exercises', pol.policyname);
  END LOOP;
END $$;

-- Lectura pública del catálogo (atleta, coach, anon)
CREATE POLICY "exercises_public_select" ON public.exercises
  FOR SELECT USING (true);

-- Escritura: solo el creador del ejercicio custom (red de seguridad; el alta
-- real va por API route con service_role)
CREATE POLICY "exercises_creator_all" ON public.exercises
  FOR ALL USING (created_by = auth.uid())
  WITH CHECK (created_by = auth.uid());

-- Superadmin
CREATE POLICY "exercises_superadmin_all" ON public.exercises
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── PRENDER RLS ──────────────────────────────────────────────────────────────
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
