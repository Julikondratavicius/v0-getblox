-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Notificaciones de sesión completada
--
-- Cambios:
-- 1. routine_assignment_id pasa a ser nullable:
--    las notificaciones de tipo 'session_logged' no tienen asignación de rutina.
-- 2. Se agrega 'session_logged' al CHECK de type.
-- 3. Se agrega 'info' al CHECK de severity (para notificaciones neutras/positivas).
-- ═══════════════════════════════════════════════════════════════════════════

-- 1. Hacer routine_assignment_id nullable
ALTER TABLE public.notifications
  ALTER COLUMN routine_assignment_id DROP NOT NULL;

-- 2. Reemplazar CHECK de type
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('routine_expiring', 'routine_expired', 'session_logged'));

-- 3. Reemplazar CHECK de severity
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS notifications_severity_check;
ALTER TABLE public.notifications
  ADD CONSTRAINT notifications_severity_check
  CHECK (severity IN ('warning', 'danger', 'info'));

-- 4. Índice para consultas de sesiones por cliente
CREATE INDEX IF NOT EXISTS idx_notifications_client_type
  ON public.notifications (client_id, type, created_at DESC);

NOTIFY pgrst, 'reload schema';
