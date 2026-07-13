-- ═══════════════════════════════════════════════════════════════════════════
-- Seed — Ejercicios HYROX + CrossFit para la biblioteca general
--
-- La biblioteca no tenía movimientos de HYROX ni CrossFit, así que buscar
-- "Wall Ball", "Thruster" o "Sled Push" en el picker no devolvía nada (aunque
-- sí aparecen en las sesiones prearmadas). Esto los agrega para que sean
-- buscables y usables en cualquier bloque.
--
-- Nombres en el uso real del box (Wall Ball, Snatch, Thruster…) porque así los
-- busca el coach; descripción en español rioplatense. muscle_group 'HYROX' /
-- 'CrossFit' → aparecen como categorías propias en el picker.
--
-- Idempotente (no inserta si ya existe un ejercicio con ese nombre).
-- Correr a mano en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

INSERT INTO public.exercises (name, muscle_group, measurement_type, description)
SELECT v.name, v.muscle_group, v.measurement_type, v.description
FROM (VALUES

  -- ── HYROX (estaciones oficiales) ────────────────────────────────────────────
  ('SkiErg',                     'HYROX',    'distance',    'Estación HYROX 1: ergómetro de ski, 1000 m.'),
  ('Sled Push',                  'HYROX',    'distance',    'Estación HYROX 2: empuje de trineo, 50 m.'),
  ('Sled Pull',                  'HYROX',    'distance',    'Estación HYROX 3: arrastre de trineo con soga, 50 m.'),
  ('Burpee Broad Jump',          'HYROX',    'distance',    'Estación HYROX 4: burpee con salto largo, 80 m.'),
  ('Row (RowErg)',               'HYROX',    'distance',    'Estación HYROX 5: remoergómetro, 1000 m.'),
  ('Farmers Carry',              'HYROX',    'distance',    'Estación HYROX 6: transporte de kettlebells, 200 m.'),
  ('Sandbag Lunges',             'HYROX',    'distance',    'Estación HYROX 7: zancadas con sandbag al hombro, 100 m.'),

  -- ── CrossFit — gimnásticos ──────────────────────────────────────────────────
  ('Wall Ball',                  'CrossFit', 'reps_weight', 'Sentadilla con lanzamiento de pelota a un objetivo en la pared.'),
  ('Box Jump',                   'CrossFit', 'reps_weight', 'Salto al cajón con extensión completa de cadera arriba.'),
  ('Box Jump Over',             'CrossFit', 'reps_weight', 'Salto sobre el cajón pasando al otro lado.'),
  ('Double Under',               'CrossFit', 'reps_weight', 'Doble paso de soga por salto.'),
  ('Toes to Bar',                'CrossFit', 'reps_weight', 'Colgado de la barra, llevar los pies hasta tocarla.'),
  ('Chest to Bar',               'CrossFit', 'reps_weight', 'Dominada llevando el pecho a la barra.'),
  ('Muscle Up',                  'CrossFit', 'reps_weight', 'Transición de dominada a fondo por encima de la barra o anillas.'),
  ('Handstand Push Up',          'CrossFit', 'reps_weight', 'Flexión en parada de manos contra la pared (HSPU).'),
  ('Handstand Walk',             'CrossFit', 'distance',    'Caminata en parada de manos.'),
  ('Rope Climb',                 'CrossFit', 'reps_weight', 'Trepa de soga hasta la marca.'),
  ('Pistol Squat',               'CrossFit', 'reps_weight', 'Sentadilla a una pierna con la otra extendida al frente.'),
  ('Burpee',                     'CrossFit', 'reps_weight', 'Del suelo al salto con palmada arriba, ciclo completo.'),
  ('Bar Muscle Up',             'CrossFit', 'reps_weight', 'Muscle up en barra fija.'),

  -- ── CrossFit — halterofilia y potencia ──────────────────────────────────────
  ('Snatch',                     'CrossFit', 'reps_weight', 'Arranque: del suelo a por encima de la cabeza en un tiempo.'),
  ('Power Snatch',               'CrossFit', 'reps_weight', 'Arranque de potencia, recepción por encima del cuarto de sentadilla.'),
  ('Clean',                      'CrossFit', 'reps_weight', 'Cargada: del suelo a los hombros.'),
  ('Power Clean',                'CrossFit', 'reps_weight', 'Cargada de potencia, recepción alta.'),
  ('Clean and Jerk',             'CrossFit', 'reps_weight', 'Cargada y envión por encima de la cabeza.'),
  ('Thruster',                   'CrossFit', 'reps_weight', 'Front squat encadenado con push press.'),
  ('Overhead Squat',             'CrossFit', 'reps_weight', 'Sentadilla con la barra sostenida arriba en bloqueo.'),
  ('Push Press',                 'CrossFit', 'reps_weight', 'Empuje de hombros con impulso de piernas.'),
  ('Push Jerk',                  'CrossFit', 'reps_weight', 'Envión con recepción en semisentadilla.'),
  ('Devil Press',                'CrossFit', 'reps_weight', 'Burpee con mancuernas a snatch por encima de la cabeza.'),
  ('Kettlebell Swing',           'CrossFit', 'reps_weight', 'Balanceo de kettlebell por impulso de cadera.')

) AS v(name, muscle_group, measurement_type, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public.exercises e WHERE e.name = v.name
);
