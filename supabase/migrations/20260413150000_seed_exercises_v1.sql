-- Seed inicial: 15 ejercicios seleccionados de la planilla oficial.
-- Traducidos al español rioplatense. Cubrimos múltiples grupos musculares.
-- Ejecutar en Supabase SQL Editor. Idempotente: no inserta duplicados por nombre.

insert into public.exercises (name, muscle_group, measurement_type, is_custom, description)
select * from (values
  ('Dead Bug',                               'Abdominales',          'reps_weight', false, 'Desde decúbito supino, extendé brazo y pierna opuestos manteniendo la zona lumbar pegada al piso.'),
  ('Puente de glúteos',                      'Glúteos',              'reps_weight', false, 'Elevá la cadera desde el piso apretando glúteos en el punto más alto.'),
  ('Bird Dog',                               'Abdominales',          'reps_weight', false, 'Desde cuatro puntos, extendé brazo y pierna opuestos sin rotar la cadera.'),
  ('Russian Twist con pelota de estabilidad','Abdominales',          'reps_weight', false, 'Sentado sobre pelota, rotá el torso llevando las manos de lado a lado.'),
  ('Flexión en paralelas',                   'Pecho',                'reps_weight', false, 'Flexión de brazos con las manos apoyadas en paralelas o barras bajas.'),
  ('Plancha lateral',                        'Abdominales',          'time',        false, 'Apoyate en un antebrazo y el borde del pie; cuerpo en línea recta.'),
  ('Hollow Body Hold',                       'Abdominales',          'time',        false, 'Posición hueca: espalda baja pegada al piso, brazos y piernas extendidos levantados.'),
  ('Bear Crawl',                             'Abdominales',          'time',        false, 'En posición de cuatro puntos con las rodillas levantadas, avanzá manteniendo el core activo.'),
  ('Rodillo abdominal de rodillas',          'Abdominales',          'reps_weight', false, 'Con el rodillo en el piso, extendé el cuerpo hacia adelante controlando el regreso.'),
  ('Fire Hydrant con miniband',              'Glúteos',              'reps_weight', false, 'Desde cuatro puntos con banda en rodillas, abrí la pierna lateralmente como abriendo una puerta.'),
  ('Turkish Get Up con mancuerna',           'Abdominales',          'reps_weight', false, 'Desde el piso, levantate de pie con la mancuerna extendida sobre la cabeza en 6 pasos.'),
  ('Rodillada con suspensión (TRX)',         'Abdominales',          'reps_weight', false, 'Con pies en las correas, llevá las rodillas al pecho manteniendo la cadera alineada.'),
  ('Pull Up excéntrico en anillas',          'Espalda',              'reps_weight', false, 'Bajá desde la posición de dominada de forma lenta y controlada, entre 3 y 5 segundos.'),
  ('Rotación cubana con mancuernas',         'Hombros',              'reps_weight', false, 'Desde posición de remo 90°, rotá el antebrazo hacia arriba hasta la vertical y volvé.'),
  ('Plancha de Copenhague rodilla-codo',     'Aductores',            'time',        false, 'Desde posición de plancha lateral, apoyá la espinilla en un banco y bajá la rodilla libre al codo.')
) as v(name, muscle_group, measurement_type, is_custom, description)
where not exists (
  select 1 from public.exercises e where e.name = v.name
);
