-- ═══════════════════════════════════════════════════════════════════════════
-- Notas de salud estructuradas: clients.health_data
--
-- Reemplaza el campo libre "notes" para datos médicos por una estructura
-- JSONB con 3 listas + observaciones. El coach tiene exposición legal si no
-- registra lesiones / condiciones / medicación de sus alumnos.
--
-- Shape:
--   {
--     "lesiones":    [{ "id", "zona", "descripcion", "activa", "fecha_inicio?" }],
--     "condiciones": [{ "id", "tipo", "detalle" }],
--     "medicacion":  [{ "id", "nombre", "notas" }],
--     "observaciones": "string"
--   }
--
-- Las policies existentes en clients (trainer_id = auth.uid()) ya cubren
-- el acceso. health_data NO se expone al alumno en V1.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS health_data jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN public.clients.health_data IS
  'Datos de salud estructurados: lesiones, condiciones, medicación, observaciones. Solo accesible al coach.';

NOTIFY pgrst, 'reload schema';
