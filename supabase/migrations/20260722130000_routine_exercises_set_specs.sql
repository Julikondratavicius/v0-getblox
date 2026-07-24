-- ============================================================================
-- BLOX · Armador v2 — prescripción por serie
-- Agrega set_specs (jsonb) a routine_exercises: una lista con la prescripción
-- de cada serie (reps | tiempo | distancia, carga, por-lado, nota). Habilita
-- reps por serie ("3-3-3-3-3"), secuencias de isometrías, iso con carga y
-- wave/drop sets. Nullable: los ejercicios legacy siguen usando sets/reps/weight.
--
-- No hace falta tocar get_full_routine: los ejercicios ya fluyen con to_jsonb(e).
-- El circuito de bloque (series + pausa) viaja en routine_sections.config (jsonb).
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ============================================================================

alter table public.routine_exercises
  add column if not exists set_specs jsonb;

notify pgrst, 'reload schema';
