-- ═══════════════════════════════════════════════════════════════════════════
-- Fix: acceso de alumnos autenticados a la tabla clients
--
-- Problema:
--   security_hardening habilitó RLS en clients pero solo hay una policy
--   para `anon` (leer por client_token). Cuando el alumno tiene sesión
--   activa (rol `authenticated`), las queries que filtran por `user_id`
--   devuelven 400 porque:
--   a) No hay policy `authenticated` para clients
--   b) El GRANT de SELECT sobre la columna user_id puede estar ausente
--
-- Solución:
--   1. Garantizar GRANT SELECT completo para authenticated sobre clients
--   2. Policy que permite al alumno leer su propio registro (user_id = auth.uid)
--   3. Policy que permite al coach leer los registros de sus clientes (trainer_id)
--      desde el browser (listClientsByTrainer usa supabase browser client)
-- ═══════════════════════════════════════════════════════════════════════════

-- 1) Garantizar GRANT SELECT sobre toda la tabla (incluye user_id)
--    authenticated necesita poder filtrar por cualquier columna
GRANT SELECT ON TABLE public.clients TO authenticated;
GRANT SELECT ON TABLE public.clients TO anon;

-- 2) Policy: alumno autenticado lee su propio registro
--    (necesario para que student-dashboard y hooks encuentren el perfil por user_id)
DROP POLICY IF EXISTS "clients: authenticated reads own" ON public.clients;
CREATE POLICY "clients: authenticated reads own" ON public.clients
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- 3) Policy: coach autenticado lee los registros de SUS clientes
--    (listClientsByTrainer en el browser usa filter trainer_id=eq.{id})
DROP POLICY IF EXISTS "clients: coach reads own clients" ON public.clients;
CREATE POLICY "clients: coach reads own clients" ON public.clients
  FOR SELECT TO authenticated
  USING (trainer_id = auth.uid());

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
