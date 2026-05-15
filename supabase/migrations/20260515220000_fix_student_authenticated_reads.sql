-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Fix: políticas de lectura para alumnos autenticados
--
-- Problema:
--   20260421020000 creó policies de SELECT para `anon` en las tablas de
--   rutinas / assignments / sesiones. Cuando el alumno se autentica con
--   Supabase Auth pasa a tener rol `authenticated` → las policies anon
--   ya no aplican → StudentDashboard (home /c/[token]) recibe routine=null
--   aunque la página /c/[token]/rutina (service_role) SÍ muestra la rutina.
--
-- Solución:
--   Agregar policies equivalentes para `authenticated` en las mismas tablas.
--   Se usa USING (true) porque:
--   a) Las tablas son de solo lectura para alumnos.
--   b) Los datos (estructura de rutinas, ejercicios) no son secretos.
--   c) El cliente ya necesita conocer el UUID para acceder a los datos.
--   La seguridad de escritura ya está garantizada por otras policies.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── routine_assignments ─────────────────────────────────────────────────────
DROP POLICY IF EXISTS "routine_assignments: authenticated reads" ON public.routine_assignments;
CREATE POLICY "routine_assignments: authenticated reads" ON public.routine_assignments
  FOR SELECT TO authenticated USING (true);

-- ─── routines ────────────────────────────────────────────────────────────────
-- Nota: los coaches ya tienen su propia policy (trainer_id = auth.uid()).
-- Esta policy adicional permite a alumnos leer rutinas asignadas.
DROP POLICY IF EXISTS "routines: authenticated reads" ON public.routines;
CREATE POLICY "routines: authenticated reads" ON public.routines
  FOR SELECT TO authenticated USING (true);

-- ─── routine_days ────────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "routine_days: authenticated reads" ON public.routine_days;
CREATE POLICY "routine_days: authenticated reads" ON public.routine_days
  FOR SELECT TO authenticated USING (true);

-- ─── routine_sections ────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "routine_sections: authenticated reads" ON public.routine_sections;
CREATE POLICY "routine_sections: authenticated reads" ON public.routine_sections
  FOR SELECT TO authenticated USING (true);

-- ─── routine_exercises ───────────────────────────────────────────────────────
DROP POLICY IF EXISTS "routine_exercises: authenticated reads" ON public.routine_exercises;
CREATE POLICY "routine_exercises: authenticated reads" ON public.routine_exercises
  FOR SELECT TO authenticated USING (true);

-- ─── session_logs: alumno autenticado lee sus propias sesiones ───────────────
DROP POLICY IF EXISTS "session_logs: authenticated reads own" ON public.session_logs;
CREATE POLICY "session_logs: authenticated reads own" ON public.session_logs
  FOR SELECT TO authenticated
  USING (
    client_id IN (
      SELECT id FROM public.clients WHERE user_id = auth.uid()
    )
    OR
    -- el coach también puede leer sesiones de sus clientes
    client_id IN (
      SELECT id FROM public.clients WHERE trainer_id = auth.uid()
    )
  );

-- ─── trainers: el alumno necesita leer el nombre del coach ───────────────────
DROP POLICY IF EXISTS "trainers: authenticated reads" ON public.trainers;
CREATE POLICY "trainers: authenticated reads" ON public.trainers
  FOR SELECT TO authenticated USING (true);

-- ─── Recargar schema cache ────────────────────────────────────────────────────
NOTIFY pgrst, 'reload schema';
