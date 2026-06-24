-- ═══════════════════════════════════════════════════════════════════════════
-- RLS Fase 2 — PRENDER RLS en `trainers`  ⚠️ PASO DELIBERADO
--
-- Atómica: re-crea políticas + prende RLS en la misma transacción.
-- Requisito: el RPC get_coach_public_info ya debe estar desplegado (migración
-- 20260623100000) — el atleta lee el nombre del coach por ahí.
--
-- ┌─────────────────────────────────────────────────────────────────────────┐
-- │ ROLLBACK (si algo no carga):                                             │
-- │   ALTER TABLE public.trainers DISABLE ROW LEVEL SECURITY;                │
-- └─────────────────────────────────────────────────────────────────────────┘
--
-- Cobertura:
--   • Coach → su propio registro            (id = auth.uid())
--   • Superadmin → todo (org management)     (is_superadmin())
--   • Atleta → nombre/avatar del coach        vía RPC get_coach_public_info
--   • API routes → service_role, saltean RLS
--
-- is_superadmin() es SECURITY DEFINER → lee trainers sin recursión bajo RLS.
-- ═══════════════════════════════════════════════════════════════════════════

-- Helper (idempotente, por si esta migración se corre sola)
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_superadmin() TO authenticated, anon;

-- Limpiar políticas previas de trainers
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies
             WHERE schemaname = 'public' AND tablename = 'trainers'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.trainers', pol.policyname);
  END LOOP;
END $$;

-- Coach: su propio registro (lee, crea en el upsert del access-gate, edita perfil)
CREATE POLICY "trainers_self" ON public.trainers
  FOR ALL USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Superadmin: todo (gestión de organizaciones)
CREATE POLICY "trainers_superadmin" ON public.trainers
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── PRENDER RLS ──────────────────────────────────────────────────────────────
ALTER TABLE public.trainers ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
