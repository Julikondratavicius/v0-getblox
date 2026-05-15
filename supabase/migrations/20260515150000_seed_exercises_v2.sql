-- Migración: seed_exercises_v2
-- 1. Renombra ejercicios con nombres en inglés a español rioplatense (solo is_custom = false).
-- 2. Inserta ~70 ejercicios nuevos cubriendo todos los grupos musculares principales.
--    Idempotente: no inserta si ya existe un ejercicio con el mismo nombre.

-- ─────────────────────────────────────────────
-- PASO 1 — Normalizar nombres en inglés → español
-- ─────────────────────────────────────────────

UPDATE public.exercises SET name = 'Sentadilla trasera con barra'          WHERE lower(name) = lower('Barbell Squat')                    AND is_custom = false;
UPDATE public.exercises SET name = 'Peso muerto con barra'                 WHERE lower(name) = lower('Barbell Deadlift')                  AND is_custom = false;
UPDATE public.exercises SET name = 'Press banca con barra'                 WHERE lower(name) = lower('Bench Press')                       AND is_custom = false;
UPDATE public.exercises SET name = 'Dominadas'                             WHERE lower(name) = lower('Pull Up')                           AND is_custom = false;
UPDATE public.exercises SET name = 'Dominadas'                             WHERE lower(name) = lower('Pull-Up')                           AND is_custom = false;
UPDATE public.exercises SET name = 'Dominadas supinas'                     WHERE lower(name) = lower('Chin Up')                           AND is_custom = false;
UPDATE public.exercises SET name = 'Dominadas supinas'                     WHERE lower(name) = lower('Chin-Up')                           AND is_custom = false;
UPDATE public.exercises SET name = 'Hip Thrust con barra'                  WHERE lower(name) = lower('Hip Thrust')                        AND is_custom = false;
UPDATE public.exercises SET name = 'Puente de glúteos'                     WHERE lower(name) = lower('Glute Bridge')                      AND is_custom = false;
UPDATE public.exercises SET name = 'Jalón al pecho en polea'               WHERE lower(name) = lower('Lat Pulldown')                      AND is_custom = false;
UPDATE public.exercises SET name = 'Press militar con barra'               WHERE lower(name) = lower('Overhead Press')                    AND is_custom = false;
UPDATE public.exercises SET name = 'Remo con barra'                        WHERE lower(name) = lower('Bent Over Row')                     AND is_custom = false;
UPDATE public.exercises SET name = 'Peso muerto rumano con barra'          WHERE lower(name) = lower('Romanian Deadlift')                 AND is_custom = false;
UPDATE public.exercises SET name = 'Elevación lateral con mancuernas'      WHERE lower(name) = lower('Lateral Raise')                     AND is_custom = false;
UPDATE public.exercises SET name = 'Curl con barra recta'                  WHERE lower(name) = lower('Bicep Curl')                        AND is_custom = false;
UPDATE public.exercises SET name = 'Curl con barra recta'                  WHERE lower(name) = lower('Bicep Curl with Barbell')           AND is_custom = false;
UPDATE public.exercises SET name = 'Extensión de tríceps en polea alta'    WHERE lower(name) = lower('Tricep Extension')                  AND is_custom = false;
UPDATE public.exercises SET name = 'Extensión de tríceps en polea alta'    WHERE lower(name) = lower('Triceps Extension')                 AND is_custom = false;
UPDATE public.exercises SET name = 'Prensa de piernas'                     WHERE lower(name) = lower('Leg Press')                         AND is_custom = false;
UPDATE public.exercises SET name = 'Curl de isquios en máquina acostado'   WHERE lower(name) = lower('Leg Curl')                          AND is_custom = false;
UPDATE public.exercises SET name = 'Extensión de cuádriceps en máquina'    WHERE lower(name) = lower('Leg Extension')                     AND is_custom = false;
UPDATE public.exercises SET name = 'Elevación de gemelos'                  WHERE lower(name) = lower('Calf Raise')                        AND is_custom = false;
UPDATE public.exercises SET name = 'Plancha frontal'                       WHERE lower(name) = lower('Plank')                             AND is_custom = false;
UPDATE public.exercises SET name = 'Plancha lateral'                       WHERE lower(name) = lower('Side Plank')                        AND is_custom = false;
UPDATE public.exercises SET name = 'Escalador'                             WHERE lower(name) = lower('Mountain Climber')                  AND is_custom = false;
UPDATE public.exercises SET name = 'Giro ruso con peso'                    WHERE lower(name) = lower('Russian Twist')                     AND is_custom = false;

-- ─────────────────────────────────────────────
-- PASO 2 — Insertar ejercicios nuevos (idempotente por nombre)
-- ─────────────────────────────────────────────

INSERT INTO public.exercises (name, muscle_group, measurement_type, is_custom, description)
SELECT v.name, v.muscle_group, v.measurement_type, false, v.description
FROM (VALUES

  -- ── PECHO ──────────────────────────────────────────────────────────────────
  ('Press banca con barra',                    'Pecho',            'reps_weight', 'Press de pecho clásico con barra en banco plano.'),
  ('Press banca con mancuernas',               'Pecho',            'reps_weight', 'Press de pecho con mancuernas en banco plano.'),
  ('Press banca inclinado con mancuernas',     'Pecho',            'reps_weight', 'Press de pecho inclinado, énfasis en pecho superior.'),
  ('Press banca declinado con barra',          'Pecho',            'reps_weight', 'Press de pecho declinado, énfasis en pecho inferior.'),
  ('Apertura con mancuernas',                  'Pecho',            'reps_weight', 'Apertura en banco plano, codos ligeramente flexionados.'),
  ('Apertura en cable',                        'Pecho',            'reps_weight', 'Apertura con polea cruzada, gran recorrido de movimiento.'),
  ('Flexión de brazos',                        'Pecho',            'reps_weight', 'Posición de tabla, cuerpo recto de cabeza a pies.'),
  ('Flexión con pies elevados',                'Pecho',            'reps_weight', 'Flexión con pies en banco, mayor activación del pecho superior.'),
  ('Fondos en paralelas',                      'Pecho',            'reps_weight', 'Dips en paralelas, énfasis en pecho y tríceps.'),
  ('Press en máquina',                         'Pecho',            'reps_weight', 'Press de pecho en máquina guiada.'),

  -- ── ESPALDA ────────────────────────────────────────────────────────────────
  ('Jalón al pecho en polea',                  'Espalda',          'reps_weight', 'Tirón vertical con polea alta, agarre prono.'),
  ('Jalón al pecho agarre supino',             'Espalda',          'reps_weight', 'Tirón vertical con polea alta, agarre supino.'),
  ('Remo con barra',                           'Espalda',          'reps_weight', 'Remo inclinado con barra, espalda baja paralela al piso.'),
  ('Remo con mancuerna a una mano',            'Espalda',          'reps_weight', 'Remo unilateral con apoyo en banco.'),
  ('Dominadas',                                'Espalda',          'reps_weight', 'Jalón con peso corporal, agarre prono al ancho de hombros.'),
  ('Dominadas supinas',                        'Espalda',          'reps_weight', 'Jalón con peso corporal, agarre supino más angosto.'),
  ('Remo en polea baja',                       'Espalda',          'reps_weight', 'Remo horizontal sentado en polea baja.'),
  ('Pull-over con mancuerna',                  'Espalda',          'reps_weight', 'Desde banco, brazos extendidos por encima de la cabeza.'),
  ('Remo al mentón con barra',                 'Espalda',          'reps_weight', 'Tirón vertical hasta el mentón, codos por encima de los hombros.'),
  ('Jalón al pecho en agarre neutro',          'Espalda',          'reps_weight', 'Tirón vertical con barra V o agarre neutro.'),
  ('Face pull en polea',                       'Espalda',          'reps_weight', 'Tirón a la cara con cuerda, trabajo de rotadores externos.'),

  -- ── HOMBROS ────────────────────────────────────────────────────────────────
  ('Press militar con barra',                  'Hombros',          'reps_weight', 'Press de hombros vertical con barra, de pie o sentado.'),
  ('Press de hombros con mancuernas',          'Hombros',          'reps_weight', 'Press vertical bilateral con mancuernas.'),
  ('Press Arnold con mancuernas',              'Hombros',          'reps_weight', 'Press con rotación interna a externa de muñeca.'),
  ('Elevación lateral con mancuernas',         'Hombros',          'reps_weight', 'Elevación lateral hasta la altura del hombro.'),
  ('Elevación frontal con mancuernas',         'Hombros',          'reps_weight', 'Elevación frontal bilateral o alternada.'),
  ('Vuelo posterior con mancuernas',           'Hombros',          'reps_weight', 'Pájaro inclinado, trabaja deltoides posterior.'),
  ('Elevación lateral en polea baja',          'Hombros',          'reps_weight', 'Elevación lateral con cable, tensión constante.'),

  -- ── BÍCEPS ─────────────────────────────────────────────────────────────────
  ('Curl con barra recta',                     'Bíceps',           'reps_weight', 'Curl de bíceps con barra en posición supina.'),
  ('Curl con barra EZ',                        'Bíceps',           'reps_weight', 'Curl de bíceps con barra EZ, menor tensión en muñecas.'),
  ('Curl con mancuernas',                      'Bíceps',           'reps_weight', 'Curl de bíceps bilateral o alternado.'),
  ('Curl martillo con mancuernas',             'Bíceps',           'reps_weight', 'Curl con agarre neutro, trabaja braquial y braquiorradial.'),
  ('Curl en polea baja',                       'Bíceps',           'reps_weight', 'Curl de bíceps con cable, tensión constante en todo el recorrido.'),
  ('Curl predicador con barra EZ',             'Bíceps',           'reps_weight', 'Curl en banco predicador, aísla el bíceps.'),
  ('Curl concentrado con mancuerna',           'Bíceps',           'reps_weight', 'Curl de concentración apoyado en la pierna.'),

  -- ── TRÍCEPS ────────────────────────────────────────────────────────────────
  ('Press francés con barra EZ',               'Tríceps',          'reps_weight', 'Extensión de tríceps acostado, codos fijos.'),
  ('Extensión de tríceps en polea alta',       'Tríceps',          'reps_weight', 'Empuje hacia abajo con cuerda o barra.'),
  ('Extensión con mancuerna sobre la cabeza',  'Tríceps',          'reps_weight', 'Extensión unilateral por encima de la cabeza.'),
  ('Fondos en banco',                          'Tríceps',          'reps_weight', 'Dips con manos en banco, pies apoyados o elevados.'),
  ('Patada de tríceps con mancuerna',          'Tríceps',          'reps_weight', 'Kickback inclinado con extensión completa de codo.'),
  ('Press de tríceps en polea alta',           'Tríceps',          'reps_weight', 'Empuje hacia abajo con agarre prono.'),

  -- ── CUÁDRICEPS ─────────────────────────────────────────────────────────────
  ('Sentadilla trasera con barra',             'Cuádriceps',       'reps_weight', 'Sentadilla clásica con barra en espalda alta o baja.'),
  ('Sentadilla frontal con barra',             'Cuádriceps',       'reps_weight', 'Sentadilla con barra en la parte frontal, mayor activación de cuádriceps.'),
  ('Sentadilla goblet con mancuerna',          'Cuádriceps',       'reps_weight', 'Sentadilla con mancuerna frente al pecho.'),
  ('Prensa de piernas',                        'Cuádriceps',       'reps_weight', 'Prensa 45° o horizontal, pies al ancho de cadera.'),
  ('Extensión de cuádriceps en máquina',       'Cuádriceps',       'reps_weight', 'Extensión de rodilla en máquina sentado.'),
  ('Zancada frontal con mancuernas',           'Cuádriceps',       'reps_weight', 'Zancada bilateral con paso hacia adelante.'),
  ('Sentadilla búlgara',                       'Cuádriceps',       'reps_weight', 'Split squat con pie trasero elevado en banco.'),
  ('Subida al cajón con mancuernas',           'Cuádriceps',       'reps_weight', 'Subida unilateral a cajón o escalón.'),

  -- ── ISQUIOTIBIALES ─────────────────────────────────────────────────────────
  ('Peso muerto con barra',                    'Isquiotibiales',   'reps_weight', 'Peso muerto convencional, uno de los ejercicios fundamentales.'),
  ('Peso muerto rumano con barra',             'Isquiotibiales',   'reps_weight', 'RDL con énfasis en isquiotibiales y glúteos.'),
  ('Peso muerto rumano con mancuernas',        'Isquiotibiales',   'reps_weight', 'RDL bilateral con mancuernas.'),
  ('Curl de isquios en máquina acostado',      'Isquiotibiales',   'reps_weight', 'Curl de pierna acostado en máquina.'),
  ('Curl de isquios de pie',                   'Isquiotibiales',   'reps_weight', 'Curl de pierna de pie unilateral en máquina o polea.'),
  ('Nordic Curl',                              'Isquiotibiales',   'reps_weight', 'Curl nórdico excéntrico de isquiotibiales, alta intensidad.'),
  ('Buenos días con barra',                    'Isquiotibiales',   'reps_weight', 'Good morning con barra en espalda, bisagra de cadera.'),

  -- ── GLÚTEOS ────────────────────────────────────────────────────────────────
  ('Hip Thrust con barra',                     'Glúteos',          'reps_weight', 'Empuje de cadera con barra apoyado en banco.'),
  ('Hip Thrust con mancuerna',                 'Glúteos',          'reps_weight', 'Empuje de cadera unilateral o bilateral con mancuerna.'),
  ('Puente de glúteos',                        'Glúteos',          'reps_weight', 'Elevación de cadera desde el piso, sin banco.'),
  ('Elevación de cadera en una pierna',        'Glúteos',          'reps_weight', 'Puente de glúteos unilateral.'),
  ('Patada trasera en cable',                  'Glúteos',          'reps_weight', 'Extensión de cadera con polea baja.'),
  ('Patada lateral en cable',                  'Glúteos',          'reps_weight', 'Abducción de cadera con polea baja.'),
  ('Abducción de cadera en máquina',           'Glúteos',          'reps_weight', 'Apertura lateral en máquina sentado.'),
  ('Fire Hydrant',                             'Glúteos',          'reps_weight', 'Abducción lateral desde cuatro puntos, con o sin banda.'),

  -- ── CORE ───────────────────────────────────────────────────────────────────
  ('Plancha frontal',                          'Core',             'time',        'Plancha en antebrazos, cuerpo en línea recta de cabeza a pies.'),
  ('Crunch abdominal',                         'Core',             'reps_weight', 'Flexión de tronco clásica, recorrido corto y controlado.'),
  ('Crunch en polea',                          'Core',             'reps_weight', 'Crunch de rodillas frente a polea alta con cuerda.'),
  ('Elevación de piernas colgado',             'Core',             'reps_weight', 'Piernas extendidas o flexionadas suspendido en barra.'),
  ('Rueda abdominal de rodillas',              'Core',             'reps_weight', 'Roll-out con rueda abdominal desde posición de rodillas.'),
  ('Giro ruso con peso',                       'Core',             'reps_weight', 'Rotación de tronco sentado con peso externo.'),
  ('Rotación con cable',                       'Core',             'reps_weight', 'Rotación de tronco de pie con polea.'),
  ('Elevación de piernas en paralelas',        'Core',             'reps_weight', 'Con codos apoyados en dip station, piernas al frente.'),

  -- ── FULL BODY / CARDIO ─────────────────────────────────────────────────────
  ('Burpee',                                   'Full body',        'reps_weight', 'Combinación de flexión, salto y palmas sobre la cabeza.'),
  ('Kettlebell Swing',                         'Full body',        'reps_weight', 'Balanceo de kettlebell, potencia de cadera y core.'),
  ('Sentadilla con salto',                     'Full body',        'reps_weight', 'Sentadilla explosiva con salto al tope.'),
  ('Escalador',                                'Full body',        'time',        'Mountain climber, rodillas alternadas al pecho en posición de plancha.'),
  ('Turkish Get Up',                           'Full body',        'reps_weight', 'Levantada turca con mancuerna o kettlebell.'),
  ('Farmer Carry',                             'Full body',        'distance',    'Caminata cargada con mancuernas pesadas, bilateral.'),
  ('Jalón con polea horizontal',               'Espalda',          'reps_weight', 'Remo unilateral o bilateral horizontal en polea.')

) AS v(name, muscle_group, measurement_type, description)
WHERE NOT EXISTS (
  SELECT 1 FROM public.exercises e WHERE e.name = v.name
);
