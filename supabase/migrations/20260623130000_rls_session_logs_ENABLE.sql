-- ═══════════════════════════════════════════════════════════════════════════
-- RLS Fase 2 — PRENDER RLS en `session_logs`  ⚠️ PASO DELIBERADO
--
-- Requisito: RPCs get_client_session_logs / update_session_rpe ya desplegados
-- (migración 20260623120000).
--
-- ┌─────────────────────────────────────────────────────────────────────────┐
-- │ ROLLBACK:  ALTER TABLE public.session_logs DISABLE ROW LEVEL SECURITY;   │
-- └─────────────────────────────────────────────────────────────────────────┘
--
-- Cobertura:
--   • Atleta → sus propias sesiones (vía clients.user_id = auth.uid())
--   • Coach  → sesiones de SUS clientes (vía clients.trainer_id = auth.uid())
--   • Superadmin → todo
--   • Insert de sesión y lecturas server → service_role / RPCs, saltean RLS
--
-- Los EXISTS sobre clients respetan la RLS de clients (ya prendida): el coach
-- ve sus clientes, el atleta el suyo → el subquery devuelve lo correcto.
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE pol record;
BEGIN
  FOR pol IN SELECT policyname FROM pg_policies
             WHERE schemaname = 'public' AND tablename = 'session_logs'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.session_logs', pol.policyname);
  END LOOP;
END $$;

-- Atleta: lee sus propias sesiones
CREATE POLICY "session_logs_athlete_select" ON public.session_logs
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.clients c
            WHERE c.id = session_logs.client_id AND c.user_id = auth.uid())
  );

-- Atleta: edita sus propias sesiones (red de seguridad; el RPE va por RPC)
CREATE POLICY "session_logs_athlete_update" ON public.session_logs
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.clients c
            WHERE c.id = session_logs.client_id AND c.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.clients c
            WHERE c.id = session_logs.client_id AND c.user_id = auth.uid())
  );

-- Coach: gestiona las sesiones de sus clientes
CREATE POLICY "session_logs_coach_all" ON public.session_logs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.clients c
            WHERE c.id = session_logs.client_id AND c.trainer_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.clients c
            WHERE c.id = session_logs.client_id AND c.trainer_id = auth.uid())
  );

-- Superadmin
CREATE POLICY "session_logs_superadmin_all" ON public.session_logs
  FOR ALL USING (public.is_superadmin()) WITH CHECK (public.is_superadmin());

-- ── PRENDER RLS ──────────────────────────────────────────────────────────────
ALTER TABLE public.session_logs ENABLE ROW LEVEL SECURITY;

NOTIFY pgrst, 'reload schema';
