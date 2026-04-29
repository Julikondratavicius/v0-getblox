-- Agrega columna para guardar los 1RM (fuerza base) del alumno.
-- Se almacena como JSONB: { "back_squat": 100, "bench_press": 80, ... }

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS strength_data jsonb DEFAULT '{}'::jsonb;
