-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Testeos: reps en test_results
--
-- La decisión de Testeos es "mejor intento = peso + reps" por ejercicio. El
-- motor de Marcas (test_results, migración 20260713120000) guarda solo `value`
-- (el peso / la marca). Falta la rep del mejor intento (ej. banca 100 × 1,
-- cargada 80 × 3). Se agrega nullable para no romper resultados existentes ni
-- los tests cuya unidad no lleva reps (tiempos, saltos, niveles).
--
-- Aditivo e idempotente. Correr a mano en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

alter table public.test_results
  add column if not exists reps smallint check (reps is null or reps > 0);

comment on column public.test_results.reps is
  'Reps del mejor intento (peso × reps). Nullable: tests sin reps (tiempo/salto/nivel) van null.';

notify pgrst, 'reload schema';
