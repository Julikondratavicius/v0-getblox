-- Tabla de notificaciones del coach: alertas de rutinas por vencer o vencidas.

CREATE TABLE IF NOT EXISTS public.notifications (
  id                    uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id            uuid        NOT NULL REFERENCES public.trainers(id) ON DELETE CASCADE,
  client_id             uuid        NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  routine_assignment_id uuid        NOT NULL REFERENCES public.routine_assignments(id) ON DELETE CASCADE,
  message               text        NOT NULL,
  type                  text        NOT NULL CHECK (type IN ('routine_expiring', 'routine_expired')),
  status                text        NOT NULL DEFAULT 'unread' CHECK (status IN ('unread', 'read')),
  severity              text        NOT NULL CHECK (severity IN ('warning', 'danger')),
  created_at            timestamptz NOT NULL DEFAULT now()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_notifications_trainer_status
  ON public.notifications (trainer_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_assignment_type
  ON public.notifications (routine_assignment_id, type);

-- RLS: trainer solo ve/modifica sus propias notificaciones
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY notifications_select_own ON public.notifications
  FOR SELECT TO authenticated
  USING (trainer_id = auth.uid());

CREATE POLICY notifications_insert_own ON public.notifications
  FOR INSERT TO authenticated
  WITH CHECK (trainer_id = auth.uid());

CREATE POLICY notifications_update_own ON public.notifications
  FOR UPDATE TO authenticated
  USING (trainer_id = auth.uid())
  WITH CHECK (trainer_id = auth.uid());

CREATE POLICY notifications_delete_own ON public.notifications
  FOR DELETE TO authenticated
  USING (trainer_id = auth.uid());

NOTIFY pgrst, 'reload schema';
