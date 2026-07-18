-- ═══════════════════════════════════════════════════════════════════════════
-- Ejercicios — Equipamiento + Disciplina (filtros del picker)
--
-- Dos problemas que resuelve:
--
-- 1. `muscle_group` estaba SOBRECARGADO: mezclaba músculos reales (Glúteos,
--    Pecho) con disciplinas (HYROX, CrossFit) porque el seed de HYROX los metió
--    ahí para que aparecieran como categorías. Con un dropdown de "Zona
--    muscular" eso listaría "HYROX" como si fuera un músculo. Acá se separa:
--    la disciplina se va a su propia columna y `muscle_group` queda solo con
--    músculos de verdad.
--
-- 2. No existía forma de filtrar por equipamiento, que es el filtro más útil
--    para el coach en LATAM ("qué puedo hacer con lo que hay en este gym").
--
-- El backfill de equipamiento es HEURÍSTICO por nombre. Regla: ante la duda,
-- NULL. Un filtro que miente es peor que no tener filtro — lo que queda sin
-- clasificar simplemente no aparece bajo ese filtro y se corrige con el uso.
--
-- Idempotente: se puede correr varias veces.
-- Correr a mano en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS equipment text;

ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS discipline text;

-- muscle_group nació NOT NULL; al mover HYROX/CrossFit a `discipline` esas
-- filas se quedan sin músculo real, así que tiene que admitir NULL.
ALTER TABLE public.exercises
  ALTER COLUMN muscle_group DROP NOT NULL;

-- ── 1. Separar disciplina de músculo ────────────────────────────────────────
UPDATE public.exercises
   SET discipline = muscle_group
 WHERE muscle_group IN ('HYROX', 'CrossFit')
   AND discipline IS NULL;

UPDATE public.exercises
   SET muscle_group = NULL
 WHERE discipline IS NOT NULL
   AND muscle_group IN ('HYROX', 'CrossFit');

-- ── 2. Backfill heurístico de equipamiento ──────────────────────────────────
-- El ORDEN importa: cada UPDATE solo toca lo que quedó en NULL, así que los
-- patrones más específicos van primero. "Peso corporal" va antes que "Barra"
-- para que "Dominadas en barra fija" no quede clasificado como barra.

-- Ergómetros / máquinas de cardio
UPDATE public.exercises SET equipment = 'Ergómetro'
 WHERE equipment IS NULL AND (
   name ILIKE '%skierg%' OR name ILIKE '%ergómetro%' OR name ILIKE '%ergometro%'
   OR name ILIKE '%rowerg%' OR name ILIKE '%assault%' OR name ILIKE '%echo bike%'
   OR name ILIKE '%airbike%' OR name ILIKE '%air bike%' OR name ILIKE '%bike erg%'
   OR name ILIKE '%cinta%' OR name ILIKE '%bicicleta%' OR name ILIKE '%eliptic%'
 );

-- Trineo
UPDATE public.exercises SET equipment = 'Trineo'
 WHERE equipment IS NULL AND (name ILIKE '%sled%' OR name ILIKE '%trineo%');

-- Balón medicinal / wall ball
UPDATE public.exercises SET equipment = 'Balón medicinal'
 WHERE equipment IS NULL AND (
   name ILIKE '%wall ball%' OR name ILIKE '%wallball%'
   OR name ILIKE '%balón medicinal%' OR name ILIKE '%balon medicinal%'
   OR name ILIKE '%med ball%' OR name ILIKE '%pelota medicinal%'
 );

-- Kettlebell / pesa rusa
UPDATE public.exercises SET equipment = 'Kettlebell'
 WHERE equipment IS NULL AND (name ILIKE '%kettlebell%' OR name ILIKE '%pesa rusa%');

-- Mancuernas
UPDATE public.exercises SET equipment = 'Mancuernas'
 WHERE equipment IS NULL AND (name ILIKE '%mancuerna%' OR name ILIKE '%dumbbell%');

-- Polea / cable
UPDATE public.exercises SET equipment = 'Polea'
 WHERE equipment IS NULL AND (
   name ILIKE '%polea%' OR name ILIKE '%cable%'
   OR name ILIKE '%jalón%' OR name ILIKE '%jalon%'
 );

-- Máquina
UPDATE public.exercises SET equipment = 'Máquina'
 WHERE equipment IS NULL AND (
   name ILIKE '%máquina%' OR name ILIKE '%maquina%' OR name ILIKE '%prensa%'
   OR name ILIKE '%smith%'
 );

-- Bandas elásticas
UPDATE public.exercises SET equipment = 'Bandas'
 WHERE equipment IS NULL AND (
   name ILIKE '%banda%' OR name ILIKE '%elástic%' OR name ILIKE '%elastic%'
 );

-- Peso corporal (antes que Barra a propósito)
UPDATE public.exercises SET equipment = 'Peso corporal'
 WHERE equipment IS NULL AND (
   name ILIKE '%dominada%' OR name ILIKE '%flexión%' OR name ILIKE '%flexion%'
   OR name ILIKE '%plancha%' OR name ILIKE '%burpee%' OR name ILIKE '%fondo%'
   OR name ILIKE '%abdominal%' OR name ILIKE '%escalador%'
   OR name ILIKE '%mountain climber%' OR name ILIKE '%salto al cajón%'
   OR name ILIKE '%box jump%' OR name ILIKE '%muscle up%' OR name ILIKE '%pull up%'
   OR name ILIKE '%push up%' OR name ILIKE '%sit up%' OR name ILIKE '%air squat%'
 );

-- Barra
UPDATE public.exercises SET equipment = 'Barra'
 WHERE equipment IS NULL AND (
   name ILIKE '%barra%' OR name ILIKE '%barbell%' OR name ILIKE '%press banca%'
   OR name ILIKE '%thruster%' OR name ILIKE '%clean%' OR name ILIKE '%snatch%'
   OR name ILIKE '%jerk%'
 );

-- ── 3. Índices para los filtros ─────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS exercises_equipment_idx  ON public.exercises (equipment);
CREATE INDEX IF NOT EXISTS exercises_discipline_idx ON public.exercises (discipline);

COMMENT ON COLUMN public.exercises.equipment IS
  'Equipamiento necesario (Barra, Mancuernas, Kettlebell, Máquina, Polea, Peso corporal, Bandas, Balón medicinal, Trineo, Ergómetro). NULL = sin clasificar.';
COMMENT ON COLUMN public.exercises.discipline IS
  'Disciplina/contexto (HYROX, CrossFit). NULL = ejercicio general de gimnasio.';

NOTIFY pgrst, 'reload schema';
