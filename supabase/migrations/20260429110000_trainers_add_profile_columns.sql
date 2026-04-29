-- Agrega campos de perfil extendido al entrenador.

ALTER TABLE public.trainers
  ADD COLUMN IF NOT EXISTS phone           text,
  ADD COLUMN IF NOT EXISTS document_type   text,
  ADD COLUMN IF NOT EXISTS document_number text,
  ADD COLUMN IF NOT EXISTS birth_date      text,
  ADD COLUMN IF NOT EXISTS gender          text;
