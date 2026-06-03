-- Restaura la política SELECT anon en exercises.
-- La migración 20260531120000_security_hardening re-habilitó RLS en exercises
-- pero no recreó la policy de lectura pública. El catálogo de ejercicios
-- es global y de lectura pública por diseño.

CREATE POLICY "exercises_select_anon" ON public.exercises
  FOR SELECT TO anon
  USING (true);

NOTIFY pgrst, 'reload schema';
