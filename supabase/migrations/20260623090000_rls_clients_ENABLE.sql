-- ═══════════════════════════════════════════════════════════════════════════
-- RLS Fase 1 — PRENDER RLS en `clients`  ⚠️ PASO DELIBERADO
--
-- Auto-contenida y atómica: re-crea las políticas Y prende RLS en la misma
-- transacción, para que NUNCA quede "prendido sin políticas" (eso bloquearía
-- todo). Correr esta sola alcanza, aunque ya hayas corrido la de políticas.
--
-- ┌─────────────────────────────────────────────────────────────────────────┐
-- │ ROLLBACK (si algo no carga, correr esta línea — vuelve al instante):     │
-- │   ALTER TABLE public.clients DISABLE ROW LEVEL SECURITY;                  │
-- └─────────────────────────────────────────────────────────────────────────┘
-- ═══════════════════════════════════════════════════════════════════════════

-- Helper superadmin (idempotente)
CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_superadmin() TO authenticated, anon;

-- Re-crear las políticas (idempotente: limpia y vuelve a crear)
DO $$
DECLARE pol record;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies
             WHERE schemaname = 'public' AND tablename = 'clients'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.clients', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "clients_athlete_select" ON public.clients
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "clients_athlete_update" ON public.clients
  FOR UPDATE USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "clients_coach_all" ON public.clients
  FOR ALL USING (trainer_id = auth.uid()) WITH CHECK (trainer_id = auth.uid());

CREATE POLICY "clients_superadmin_all" ON public.clients
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── PRENDER RLS ──────────────────────────────────────────────────────────────
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
