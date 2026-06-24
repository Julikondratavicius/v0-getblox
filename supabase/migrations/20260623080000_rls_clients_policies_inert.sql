-- ═══════════════════════════════════════════════════════════════════════════
-- RLS Fase 1 — POLÍTICAS de `clients` (INERTES)
--
-- ⚠️ Esta migración NO prende RLS. Solo define las políticas. Mientras RLS esté
-- apagado en `clients`, estas políticas NO enforzan nada — son inofensivas.
-- El paso de prender RLS (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`) es
-- DELIBERADO y se hace aparte, probando cada pantalla, con rollback de 1 línea.
--
-- Modelo de acceso a `clients`:
--   • Atleta  → su propio cliente            (user_id = auth.uid())
--   • Coach   → los clientes que él gestiona  (trainer_id = auth.uid())
--   • Superadmin → todo
--   • service_role (API routes) → saltea RLS siempre, no necesita política
--
-- Las ESCRITURAS del atleta ya pasan por RPCs SECURITY DEFINER (fuerza, info,
-- avatar) que saltean RLS. La política de UPDATE del atleta queda igual como red
-- de seguridad para la transición (solo puede tocar su propia fila).
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Helper: ¿el usuario actual es superadmin? ────────────────────────────────
-- SECURITY DEFINER para que la política no dependa de la RLS de `trainers`
-- (evita recursión cuando prendamos RLS ahí en la Fase 2).

CREATE OR REPLACE FUNCTION public.is_superadmin()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trainers
    WHERE id = auth.uid() AND is_superadmin = true
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_superadmin() TO authenticated, anon;

-- ── Limpiar políticas previas de clients (las viejas del 20260410/11) ────────

DO $$
DECLARE pol record;
BEGIN
  FOR pol IN
    SELECT policyname FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'clients'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.clients', pol.policyname);
  END LOOP;
END $$;

-- ── Políticas canónicas ──────────────────────────────────────────────────────

-- Atleta: lee su propio cliente
CREATE POLICY "clients_athlete_select" ON public.clients
  FOR SELECT USING (user_id = auth.uid());

-- Atleta: edita su propio cliente (red de seguridad; las escrituras van por RPC)
CREATE POLICY "clients_athlete_update" ON public.clients
  FOR UPDATE USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Coach: gestiona los clientes que le pertenecen
CREATE POLICY "clients_coach_all" ON public.clients
  FOR ALL USING (trainer_id = auth.uid())
  WITH CHECK (trainer_id = auth.uid());

-- Superadmin: acceso total
CREATE POLICY "clients_superadmin_all" ON public.clients
  FOR ALL USING (public.is_superadmin())
  WITH CHECK (public.is_superadmin());

-- ⚠️ NO se prende RLS acá. Eso es un paso aparte, deliberado y probado.

NOTIFY pgrst, 'reload schema';
