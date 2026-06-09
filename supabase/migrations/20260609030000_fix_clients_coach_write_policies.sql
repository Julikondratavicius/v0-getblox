-- ═══════════════════════════════════════════════════════════════════════════
-- Fix: políticas de escritura para el coach autenticado en clients
--
-- Problema:
--   security_hardening habilitó RLS en clients con una sola política INSERT
--   para rol `anon`. El coach, autenticado vía Supabase Auth, usa el rol
--   `authenticated` → no tiene política INSERT/UPDATE/DELETE → 400 al crear
--   o editar clientes desde el panel.
--
-- Solución:
--   Policies para `authenticated` que le permiten al coach gestionar
--   sus propios clientes (trainer_id = auth.uid()).
-- ═══════════════════════════════════════════════════════════════════════════

-- GRANT de escritura para el rol authenticated
GRANT INSERT, UPDATE, DELETE ON TABLE public.clients TO authenticated;

-- INSERT: el coach solo puede insertar clientes donde él es el trainer
DROP POLICY IF EXISTS "clients: coach inserts own clients" ON public.clients;
CREATE POLICY "clients: coach inserts own clients" ON public.clients
  FOR INSERT TO authenticated
  WITH CHECK (trainer_id = auth.uid());

-- UPDATE: el coach solo puede actualizar sus propios clientes
DROP POLICY IF EXISTS "clients: coach updates own clients" ON public.clients;
CREATE POLICY "clients: coach updates own clients" ON public.clients
  FOR UPDATE TO authenticated
  USING (trainer_id = auth.uid())
  WITH CHECK (trainer_id = auth.uid());

-- DELETE: el coach solo puede eliminar sus propios clientes
DROP POLICY IF EXISTS "clients: coach deletes own clients" ON public.clients;
CREATE POLICY "clients: coach deletes own clients" ON public.clients
  FOR DELETE TO authenticated
  USING (trainer_id = auth.uid());

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
