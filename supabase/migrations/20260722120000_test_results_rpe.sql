-- ============================================================================
-- BLOX · Testeos — RPE por resultado
-- Agrega rpe (1..10, esfuerzo percibido) a cada marca cargada en un testeo.
-- Nullable: el RPE es opcional. Sirve para registrar el esfuerzo de cada
-- intento junto al peso/reps.
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ============================================================================

alter table public.test_results
  add column if not exists rpe smallint;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'test_results_rpe_check'
      and conrelid = 'public.test_results'::regclass
  ) then
    alter table public.test_results
      add constraint test_results_rpe_check
      check (rpe is null or rpe between 1 and 10);
  end if;
end $$;

notify pgrst, 'reload schema';
