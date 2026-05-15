-- Agrega columna avatar_url al perfil del entrenador.

ALTER TABLE public.trainers
  ADD COLUMN IF NOT EXISTS avatar_url text;
