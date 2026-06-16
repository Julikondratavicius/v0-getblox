-- ──────────────────────────────────────────────────────────────
-- Progresión programada por ejercicio.
--
-- En vez de explotar una fila por cada semana, guardamos la lógica de
-- progresión como un objeto JSON sobre la prescripción base del ejercicio.
-- El sistema resuelve el valor de cada semana al vuelo (ver lib/blox-admin/progression.ts).
--
-- Shape esperado (todos los campos opcionales):
--   {
--     "mode": "linear" | "manual",   -- generador usado en el wizard
--     "target": "weight" | "reps",   -- qué progresa (default: weight)
--     "step": 2.5,                    -- incremento por semana (modo linear)
--     "stepUnit": "kg" | "pct",       -- unidad del incremento (modo linear)
--     "weeks": [                      -- override resuelto por semana (index 0 = semana 1)
--       { "weight": "70", "reps": "8", "weightType": "pct_rm", "isDeload": false },
--       ...
--     ]
--   }
--
-- `weeks` es la fuente de verdad para mostrarle al atleta: el resolver lee
-- weeks[weekIndex] y cae en la prescripción base si no existe.
-- ──────────────────────────────────────────────────────────────

alter table public.routine_exercises
  add column if not exists progression jsonb;

comment on column public.routine_exercises.progression is
  'Progresión programada por semana (JSON). null = prescripción fija. Ver lib/blox-admin/progression.ts.';

-- Recargar el schema cache de PostgREST para que la columna sea visible vía API.
notify pgrst, 'reload schema';
