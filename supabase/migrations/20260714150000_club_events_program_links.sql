-- BLOX - Calendario: links con programas y datos de coordinacion
--
-- Esta migracion amplía club_events sin romper el calendario actual:
-- - permite anclar un evento del club a un objetivo de Programas
-- - deja preparado el link con programa/rutina
-- - agrega campos operativos para compartir y coordinar
-- - agrega tipos de evento pedidos por la nueva experiencia

ALTER TYPE public.event_type ADD VALUE IF NOT EXISTS 'reunion';
ALTER TYPE public.event_type ADD VALUE IF NOT EXISTS 'evaluacion';
ALTER TYPE public.event_type ADD VALUE IF NOT EXISTS 'recuperacion';
ALTER TYPE public.event_type ADD VALUE IF NOT EXISTS 'medica';
ALTER TYPE public.event_type ADD VALUE IF NOT EXISTS 'personalizado';

ALTER TABLE public.club_events
  ADD COLUMN IF NOT EXISTS meeting_point text,
  ADD COLUMN IF NOT EXISTS instructions text,
  ADD COLUMN IF NOT EXISTS share_message text,
  ADD COLUMN IF NOT EXISTS program_event_id uuid REFERENCES public.program_events(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS program_id uuid REFERENCES public.programs(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS linked_routine_id uuid REFERENCES public.routines(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS recurrence_series_id uuid,
  ADD COLUMN IF NOT EXISTS recurrence_rule jsonb NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_club_events_program_event_id
  ON public.club_events(program_event_id)
  WHERE program_event_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_club_events_program_id
  ON public.club_events(program_id)
  WHERE program_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_club_events_recurrence_series_id
  ON public.club_events(recurrence_series_id)
  WHERE recurrence_series_id IS NOT NULL;

COMMENT ON COLUMN public.club_events.meeting_point IS
  'Punto de encuentro visible para el plantel.';

COMMENT ON COLUMN public.club_events.instructions IS
  'Indicaciones adicionales visibles para atletas y staff.';

COMMENT ON COLUMN public.club_events.share_message IS
  'Texto sugerido editable para compartir por WhatsApp.';

COMMENT ON COLUMN public.club_events.program_event_id IS
  'Evento objetivo del modulo Programas asociado al calendario del club.';

COMMENT ON COLUMN public.club_events.program_id IS
  'Programa/cohorte asociado al evento del calendario.';

COMMENT ON COLUMN public.club_events.linked_routine_id IS
  'Rutina asociada al evento como entrada operativa.';

COMMENT ON COLUMN public.club_events.recurrence_rule IS
  'Regla simple de recurrencia usada para generar la serie inicial.';

NOTIFY pgrst, 'reload schema';
