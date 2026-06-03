-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — RLS policies para session_logs
--
-- La migración 20260531120000_security_hardening habilitó RLS en session_logs
-- pero no creó ninguna policy. Resultado: ni coaches ni atletas pueden leer
-- sesiones (aunque el INSERT via service_role sigue funcionando).
--
-- Este archivo agrega las policies de lectura necesarias:
--   1. Coach: puede leer sesiones de sus clientes (trainer_id = auth.uid())
--   2. Atleta: puede leer sus propias sesiones (clients.user_id = auth.uid())
--
-- El INSERT sigue siendo exclusivo del API route con service_role (sin policy anon).
-- ═══════════════════════════════════════════════════════════════════════════

-- 1) Coach ve sesiones de sus clientes
DROP POLICY IF EXISTS "session_logs: coach reads" ON public.session_logs;
CREATE POLICY "session_logs: coach reads" ON public.session_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.clients
      WHERE clients.id    = session_logs.client_id
        AND clients.trainer_id = auth.uid()
    )
  );

-- 2) Atleta ve sus propias sesiones (vía user_id en clients)
DROP POLICY IF EXISTS "session_logs: athlete reads own" ON public.session_logs;
CREATE POLICY "session_logs: athlete reads own" ON public.session_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.clients
      WHERE clients.id      = session_logs.client_id
        AND clients.user_id = auth.uid()
    )
  );

NOTIFY pgrst, 'reload schema';
