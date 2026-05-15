-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Fix: INSERT policy para session_logs via anon (API route server-side)
--
-- Problema: POST /api/blox-app/sessions usa la anon key en el servidor.
-- session_logs tiene RLS habilitado con policies solo para 'authenticated'.
-- Cuando el servidor llama con anon key, auth.uid() = null → policy falla
-- silenciosamente → las sesiones no se guardan.
--
-- Solución A (aplicada acá): permitir INSERT anon con validación básica.
-- Solución B (aplicada en código): cambiar la route a service_role key.
-- Ambas protecciones juntas son más robustas.
-- ═══════════════════════════════════════════════════════════════════════════

-- Permitir INSERT desde anon (usado por el route handler server-side)
-- La validación de ownership se hace a nivel de código (no exponemos endpoint público)
DROP POLICY IF EXISTS "session_logs: anon insert" ON public.session_logs;
CREATE POLICY "session_logs: anon insert" ON public.session_logs
  FOR INSERT TO anon
  WITH CHECK (
    -- client_id debe existir en clients (integridad referencial básica)
    EXISTS (SELECT 1 FROM public.clients WHERE id = client_id)
  );

NOTIFY pgrst, 'reload schema';
