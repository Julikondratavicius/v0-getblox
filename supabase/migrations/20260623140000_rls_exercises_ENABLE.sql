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

-- NOTA: no se crea política de escritura del creador. La columna created_by no
-- existe en todas las instancias, y NO hay escrituras directas de exercises
-- desde el browser — el alta/edición va por API routes con service_role (saltea
-- RLS). Si en el futuro hay escritura directa, agregar la política acá.

-- Superadmin
CREATE POLICY "exercises_superadmin_all" ON public.exercises
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── PRENDER RLS ──────────────────────────────────────────────────────────────
ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
