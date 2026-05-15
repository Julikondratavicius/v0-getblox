-- Extiende la tabla messages para soporte bidireccional desde la app del alumno
-- channel: agrega 'app' (mensaje enviado desde la app del alumno)
-- read_at:  timestamp de cuando el alumno leyó el mensaje del coach

ALTER TABLE public.messages
  DROP CONSTRAINT IF EXISTS messages_channel_check;

ALTER TABLE public.messages
  ADD CONSTRAINT messages_channel_check
  CHECK (channel IN ('whatsapp', 'note', 'app'));

ALTER TABLE public.messages
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

-- Índice para contar mensajes no leídos eficientemente
CREATE INDEX IF NOT EXISTS messages_unread_idx
  ON public.messages (client_id, direction, read_at)
  WHERE read_at IS NULL;
