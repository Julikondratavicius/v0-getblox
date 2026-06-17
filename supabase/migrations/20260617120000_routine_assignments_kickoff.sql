-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Kickoff programado de rutinas
--
-- Agrega kickoff_sent_at a routine_assignments para que el cron diario
-- sepa qué asignaciones ya recibieron el email de inicio (o lo recibirán
-- cuando la rutina tenga start_date en el futuro).
--
-- También agrega 'routine_kickoff' al CHECK de tipo de notificaciones.
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Columna en routine_assignments
ALTER TABLE public.routine_assignments
  ADD COLUMN IF NOT EXISTS kickoff_sent_at timestamptz;

-- 2. Backfill: todas las asignaciones activas existentes ya fueron notificadas
--    (el email se envió en el momento de la asignación). Marcarlas como sent.
UPDATE public.routine_assignments
SET kickoff_sent_at = assigned_at
WHERE kickoff_sent_at IS NULL;

-- 3. Índice para el cron (busca asignaciones pendientes de kickoff)
CREATE INDEX IF NOT EXISTS idx_routine_assignments_kickoff_pending
  ON public.routine_assignments (kickoff_sent_at, assigned_at)
  WHERE kickoff_sent_at IS NULL AND unassigned_at IS NULL;

-- 4. Agregar 'routine_kickoff' al CHECK de tipo en notifications
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('routine_expiring', 'routine_expired', 'session_logged', 'routine_kickoff'));

NOTIFY pgrst, 'reload schema';
