-- Agrega campos de contacto y perfil atlético a la tabla players.
-- Necesarios para el flujo de invitación al plantel de un club.
-- Idempotente: usa ADD COLUMN IF NOT EXISTS.

ALTER TABLE public.players
  ADD COLUMN IF NOT EXISTS email                text,
  ADD COLUMN IF NOT EXISTS whatsapp             text,
  ADD COLUMN IF NOT EXISTS training_days_per_week smallint,
  ADD COLUMN IF NOT EXISTS notes                text,
  ADD COLUMN IF NOT EXISTS goal                 text;
