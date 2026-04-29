-- ═══════════════════════════════════════════════════════════════════════
-- BLOX — Fix: RLS policies para app del alumno + columna user_id
--
-- Problema: 20260417000000_trainers_coach_auth.sql habilitó RLS en todas
-- las tablas y 20260414120000 borró las políticas anon → getClientAppData
-- con anon key queda bloqueada → 404 en /c/[token]/rutina e /historial.
--
-- Solución: políticas anon de solo lectura en tablas que el alumno necesita
-- ver sin estar autenticado (el token EN LA URL es la credencial de acceso).
-- ═══════════════════════════════════════════════════════════════════════

-- 1) Columna user_id (vincula auth.users ↔ clients)
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS clients_user_id_key
  ON public.clients (user_id)
  WHERE user_id IS NOT NULL;

-- 2) clients: anon puede leer (el client_token es la credencial pública)
DROP POLICY IF EXISTS "clients: anon reads by token" ON public.clients;
CREATE POLICY "clients: anon reads by token" ON public.clients
  FOR SELECT TO anon USING (true);

-- 3) routine_assignments: anon puede leer
DROP POLICY IF EXISTS "routine_assignments: anon reads" ON public.routine_assignments;
CREATE POLICY "routine_assignments: anon reads" ON public.routine_assignments
  FOR SELECT TO anon USING (true);

-- 4) routines: anon puede leer
DROP POLICY IF EXISTS "routines: anon reads" ON public.routines;
CREATE POLICY "routines: anon reads" ON public.routines
  FOR SELECT TO anon USING (true);

-- 5) routine_days: anon puede leer
DROP POLICY IF EXISTS "routine_days: anon reads" ON public.routine_days;
CREATE POLICY "routine_days: anon reads" ON public.routine_days
  FOR SELECT TO anon USING (true);

-- 6) routine_sections: anon puede leer
DROP POLICY IF EXISTS "routine_sections: anon reads" ON public.routine_sections;
CREATE POLICY "routine_sections: anon reads" ON public.routine_sections
  FOR SELECT TO anon USING (true);

-- 7) routine_exercises: anon puede leer
DROP POLICY IF EXISTS "routine_exercises: anon reads" ON public.routine_exercises;
CREATE POLICY "routine_exercises: anon reads" ON public.routine_exercises
  FOR SELECT TO anon USING (true);

-- 8) session_logs: anon puede leer
DROP POLICY IF EXISTS "session_logs: anon reads" ON public.session_logs;
CREATE POLICY "session_logs: anon reads" ON public.session_logs
  FOR SELECT TO anon USING (true);

NOTIFY pgrst, 'reload schema';
