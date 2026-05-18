-- Agregar campos de duración a routine_assignments para tracking de vencimiento.

ALTER TABLE public.routine_assignments
  ADD COLUMN IF NOT EXISTS duration_weeks int,
  ADD COLUMN IF NOT EXISTS end_date timestamptz;

-- Backfill: asignaciones activas toman duration_weeks de la rutina asociada
UPDATE public.routine_assignments ra
SET
  duration_weeks = r.duration_weeks,
  end_date       = ra.assigned_at + (r.duration_weeks || ' weeks')::interval
FROM public.routines r
WHERE ra.routine_id = r.id
  AND ra.unassigned_at IS NULL
  AND ra.duration_weeks IS NULL;

-- Índice parcial para queries de notificaciones (solo asignaciones activas)
CREATE INDEX IF NOT EXISTS idx_routine_assignments_end_date_active
  ON public.routine_assignments (end_date)
  WHERE unassigned_at IS NULL;

NOTIFY pgrst, 'reload schema';
