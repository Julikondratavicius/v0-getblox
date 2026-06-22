-- Agrega contenido flexible a eventos del calendario.
-- description: texto visible de contexto/consigna.
-- plan_items: bloques ordenados para planificar entrenamientos tipo planilla/WhatsApp.

ALTER TABLE public.club_events
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS plan_items jsonb NOT NULL DEFAULT '[]'::jsonb;

COMMENT ON COLUMN public.club_events.description IS
  'Contexto, objetivo o consigna general del evento.';

COMMENT ON COLUMN public.club_events.plan_items IS
  'Bloques ordenados del evento. Cada item puede incluir duration, activity, group y notes.';

NOTIFY pgrst, 'reload schema';
