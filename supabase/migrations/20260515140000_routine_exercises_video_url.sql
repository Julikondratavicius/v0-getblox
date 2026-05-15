-- Agrega columna video_url a routine_exercises para que el coach
-- pueda adjuntar un link de video (YouTube, Instagram, etc.) por ejercicio.
alter table public.routine_exercises
  add column if not exists video_url text;
