-- Plantillas globales BLOX para microdias.
-- Estas sesiones salen del builder manual y pasan a vivir en Plantillas.
-- Idempotente: borra por id y reinserta.

do $$
declare
  blox_trainer uuid;

  hyrox_station uuid := 'b10c0000-0000-4000-8000-000000000109';
  hyrox_sim     uuid := 'b10c0000-0000-4000-8000-000000000110';
  strength_wod  uuid := 'b10c0000-0000-4000-8000-000000000111';
  engine_day    uuid := 'b10c0000-0000-4000-8000-000000000112';
  test_day      uuid := 'b10c0000-0000-4000-8000-000000000113';

  d uuid;
  s uuid;
begin
  select id into blox_trainer
  from public.trainers
  order by created_at asc
  limit 1;

  if blox_trainer is null then
    raise exception 'BLOX microday templates seed requires at least one row in public.trainers';
  end if;

  delete from public.routines where id in (hyrox_station, hyrox_sim, strength_wod, engine_day, test_day);

  -- ===================================================================
  -- HYROX estacion
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    hyrox_station, blox_trainer,
    'BLOX - Microdia HYROX estacion',
    'Sesion individual para practicar una estacion HYROX con carrera corta bajo fatiga. Pensada para insertar como dia tecnico dentro de un microciclo.',
    1, 'active', true, true, 'Microdias',
    jsonb_build_object(
      'version','1.0',
      'subtitle','1 dia - 45 a 60 min - tecnica + pacing',
      'objective','Practicar una estacion HYROX y sostener ritmo despues de correr.',
      'level','Intermedio',
      'frequency','Sesion individual',
      'duration','1 dia',
      'sessionDuration','45-60 min',
      'equipment','SkiErg o estacion equivalente, espacio para correr, cronometro.',
      'progression','Cambiar la estacion, distancia o descanso segun el momento de la preparacion. Mantener tecnica limpia antes de subir intensidad.',
      'bestFor', jsonb_build_array('Atletas HYROX que necesitan tecnica de estacion','Dias tecnicos dentro de un bloque hibrido','Coaches que quieren una sesion lista para adaptar'),
      'notFor', jsonb_build_array('Semana de descarga si el atleta llega muy fatigado','Dolor activo sin evaluar'),
      'inside', jsonb_build_array('Entrada en calor','Estacion HYROX tecnica','Compromised run','Vuelta a la calma'),
      'coachChecks', jsonb_build_array('Ajustar la estacion al objetivo del atleta','Medir ritmo por vuelta y sensacion RPE','No sacrificar tecnica por velocidad')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000009101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, hyrox_station, 'HYROX - SkiErg tecnico', 0);
  s := 'b10c0000-0000-4000-8000-000000009111';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Entrada en calor', 0, 'warmup', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Easy run / bike', 0, 1, null, 480, 30, '8 min', '30s', 'RPE 4. Respiracion nasal si se puede.'),
    (s, 'Movilidad cadera + tobillo', 1, 1, null, 300, 30, '5 min', '30s', 'Preparar zancada y posicion de empuje.'),
    (s, 'Progresivos de 100 m', 2, 3, '100 m', null, 45, '3x100 m', '45s', 'Subir ritmo sin sprintar.');
  s := 'b10c0000-0000-4000-8000-000000009112';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'HYROX - SkiErg', 1, 'hyrox_station', jsonb_build_object('station', 1, 'division', 'open_male'));
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, distance_m, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'SkiErg', 0, 1, '1000 m', 1000, 120, '1000 m', '120s', 'Foco en ritmo sostenible y tecnica de cadera/dorsal.');
  s := 'b10c0000-0000-4000-8000-000000009113';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Compromised run', 2, 'running', jsonb_build_object('rounds', 4, 'intervalRestSec', 90));
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, superset_group) values
    (s, 'Run', 0, 4, '400 m', 90, '4x400 m', '90s', 'Ritmo controlado, no a fondo.', 1),
    (s, 'SkiErg', 1, 4, '250 m', 90, '4x250 m', '90s', 'Entrar fatigado y sostener mecanica.', 1);
  s := 'b10c0000-0000-4000-8000-000000009114';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Vuelta a la calma', 3, 'cooldown', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Caminata suave', 0, 1, null, 300, 0, '5 min', '-', 'Bajar pulsaciones.'),
    (s, 'Respiracion + movilidad', 1, 1, null, 300, 0, '5 min', '-', 'Soltar cadera, gemelos y dorsal.');

  -- ===================================================================
  -- HYROX simulacion parcial
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    hyrox_sim, blox_trainer,
    'BLOX - Microdia HYROX sim parcial',
    'Sesion individual de compromised running: correr y resolver una estacion en rondas, con descanso controlado.',
    1, 'active', true, true, 'Microdias',
    jsonb_build_object(
      'version','1.0',
      'subtitle','1 dia - 45 a 60 min - run + estacion',
      'objective','Entrenar el cambio de correr a trabajar una estacion sin perder ritmo ni tecnica.',
      'level','Intermedio',
      'frequency','Sesion individual',
      'duration','1 dia',
      'sessionDuration','45-60 min',
      'equipment','Espacio para correr, wall ball o estacion HYROX alternativa.',
      'progression','Subir rondas, distancia o reps solo si la tecnica se sostiene. Mantener descanso fijo para comparar sensaciones.',
      'bestFor', jsonb_build_array('Bloques HYROX especificos','Atletas que se rompen al entrar a estaciones','Medir pacing bajo fatiga'),
      'notFor', jsonb_build_array('Principiantes sin base de carrera','Atletas con fatiga acumulada alta'),
      'inside', jsonb_build_array('Warm-up de carrera','Sim parcial por rondas','Core anti-fatiga'),
      'coachChecks', jsonb_build_array('Cronometrar cada ronda','Registrar RPE final','Ajustar reps para que no se degrade el movimiento')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000010101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, hyrox_sim, 'HYROX - Sim parcial', 0);
  s := 'b10c0000-0000-4000-8000-000000010111';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Entrada en calor', 0, 'warmup', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Run suave', 0, 1, null, 600, 30, '10 min', '30s', 'RPE 4-5.'),
    (s, 'Drills + movilidad dinamica', 1, 1, null, 420, 30, '7 min', '30s', 'Skips, tobillos, cadera y hombros.');
  s := 'b10c0000-0000-4000-8000-000000010112';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Sim parcial', 1, 'hyrox_sim', jsonb_build_object('rounds', 5, 'intervalRestSec', 120));
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, weight_kg, rest_seconds, sets_reps_text, rest_text, notes, superset_group) values
    (s, 'Run', 0, 5, '500 m', null, 120, '5x500 m', '120s', 'Ritmo controlado, anotar split.', 1),
    (s, 'Wall Balls', 1, 5, '20', 6, 120, '5x20', '120s', 'Elegir carga por division o nivel.', 1);
  s := 'b10c0000-0000-4000-8000-000000010113';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Core anti-fatiga', 2, 'accessory', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Dead bug', 0, 3, '10/10', null, 45, '3x10/10', '45s', 'Control lumbar.'),
    (s, 'Side plank', 1, 3, null, 30, 45, '3x30s/lado', '45s', 'Cortar si se pierde postura.');

  -- ===================================================================
  -- Fuerza + WOD
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    strength_wod, blox_trainer,
    'BLOX - Microdia Fuerza + WOD',
    'Sesion individual estilo fuerza + metcon: un levantamiento principal y un AMRAP corto con score.',
    1, 'active', true, true, 'Microdias',
    jsonb_build_object(
      'version','1.0',
      'subtitle','1 dia - 50 a 65 min - fuerza + AMRAP',
      'objective','Combinar fuerza principal con acondicionamiento medible sin armar una rutina desde cero.',
      'level','Intermedio',
      'frequency','Sesion individual',
      'duration','1 dia',
      'sessionDuration','50-65 min',
      'equipment','Rack o mancuerna/kettlebell, wall ball, espacio para burpees y carrera corta.',
      'progression','Ajustar el porcentaje de fuerza y mantener el AMRAP comparable. Registrar rounds + reps.',
      'bestFor', jsonb_build_array('Boxes o coaches funcionales','Dias mixtos dentro de una rutina semanal','Atletas que necesitan score simple'),
      'notFor', jsonb_build_array('Dia de tecnica pura','Principiantes sin control de sentadilla'),
      'inside', jsonb_build_array('Entrada en calor','Fuerza principal','AMRAP 12'),
      'coachChecks', jsonb_build_array('Elegir carga tecnica para el back squat','Definir score antes de empezar','Escalar burpees o carrera si hace falta')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000011101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, strength_wod, 'Fuerza + WOD', 0);
  s := 'b10c0000-0000-4000-8000-000000011111';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Entrada en calor', 0, 'warmup', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Movilidad + activacion', 0, 1, null, 600, 30, '10 min', '30s', 'Cadera, tobillo, core y sentadilla al aire.');
  s := 'b10c0000-0000-4000-8000-000000011112';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Fuerza', 1, 'strength', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Back Squat', 0, 5, '5', 150, '5x5', '150s', 'RPE 7-8 o 75% estimado. Tecnica antes que carga.');
  s := 'b10c0000-0000-4000-8000-000000011113';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'AMRAP 12', 2, 'metcon', jsonb_build_object('format', 'amrap', 'scoreType', 'rounds_reps', 'timeCapSec', 720));
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Wall Balls', 0, 1, '10', 0, '10 reps', '-', 'Carga tecnica.'),
    (s, 'Burpees', 1, 1, '8', 0, '8 reps', '-', 'Pecho al piso, ritmo constante.'),
    (s, 'Run', 2, 1, '200 m', 0, '200 m', '-', 'Salir controlado para poder repetir.');

  -- ===================================================================
  -- Engine
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    engine_day, blox_trainer,
    'BLOX - Microdia Engine',
    'Sesion individual de intervalos simples para construir capacidad aerobica y tolerancia a intensidad.',
    1, 'active', true, true, 'Microdias',
    jsonb_build_object(
      'version','1.0',
      'subtitle','1 dia - 35 a 50 min - intervalos',
      'objective','Trabajar engine con intervalos faciles de ajustar en carrera, bici, remo o ski.',
      'level','Todos los niveles con escala',
      'frequency','Sesion individual',
      'duration','1 dia',
      'sessionDuration','35-50 min',
      'equipment','Run, bike, row o ski.',
      'progression','Mantener 6 rondas y ajustar modalidad, ritmo o descanso. Si cae la tecnica, bajar intensidad.',
      'bestFor', jsonb_build_array('Dias de motor sin complejidad','PF que necesita una estructura rapida','Atletas que entrenan con poco equipamiento'),
      'notFor', jsonb_build_array('Dia de fuerza pesada','Atleta con molestia que empeora con impacto sin adaptar modalidad'),
      'inside', jsonb_build_array('Zona 2 suave','Intervalos RPE 8','Vuelta a la calma'),
      'coachChecks', jsonb_build_array('Elegir modalidad segun equipamiento y molestias','Buscar consistencia entre rondas','Registrar RPE final')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000012101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, engine_day, 'Engine', 0);
  s := 'b10c0000-0000-4000-8000-000000012111';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Entrada en calor', 0, 'warmup', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Zona 2 suave', 0, 1, null, 600, 30, '10 min', '30s', 'RPE 4-5.');
  s := 'b10c0000-0000-4000-8000-000000012112';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Intervalos', 1, 'running', jsonb_build_object('rounds', 6, 'intervalWorkSec', 120, 'intervalRestSec', 90));
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Run / Bike / Row', 0, 6, '2:00 fuerte', 90, '6x2:00', '90s', 'RPE 8. Todas las rondas parecidas.');
  s := 'b10c0000-0000-4000-8000-000000012113';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Vuelta a la calma', 2, 'cooldown', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Zona 1', 0, 1, null, 420, 0, '7 min', '-', 'Bajar pulsaciones y soltar.');

  -- ===================================================================
  -- Testeo
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    test_day, blox_trainer,
    'BLOX - Microdia Testeo',
    'Sesion individual para medir marcas base con calentamiento, tests principales y cierre. El coach puede editar los tests segun el atleta.',
    1, 'active', true, true, 'Microdias',
    jsonb_build_object(
      'version','1.0',
      'subtitle','1 dia - 45 a 60 min - marcas base',
      'objective','Medir fuerza, capacidad y tolerancia a esfuerzos cortos con una estructura simple.',
      'level','Todos los niveles con escala',
      'frequency','Sesion individual',
      'duration','1 dia',
      'sessionDuration','45-60 min',
      'equipment','Rack o mancuernas, wall ball, espacio para correr o erg.',
      'progression','Repetir cada 6 a 8 semanas y comparar marcas. No testear si el atleta llega fatigado.',
      'bestFor', jsonb_build_array('Onboarding de atleta','Cierre de bloque','Definir benchmarks para ajustar cargas'),
      'notFor', jsonb_build_array('Atleta lesionado o con dolor','Dia posterior a una sesion muy pesada','Semana de competencia'),
      'inside', jsonb_build_array('Entrada en calor','Test de fuerza','Test mixto','Cierre'),
      'coachChecks', jsonb_build_array('Definir escala antes de arrancar','Registrar marcas y RPE','Priorizar tecnica sobre record')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000013101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, test_day, 'Testeo - marcas base', 0);
  s := 'b10c0000-0000-4000-8000-000000013111';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Entrada en calor', 0, 'warmup', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Cardio suave + movilidad', 0, 1, null, 600, 30, '10 min', '30s', 'Subir temperatura sin fatigar.'),
    (s, 'Series de aproximacion', 1, 3, '5', null, 60, '3x5', '60s', 'Preparar el patron que se va a testear.');
  s := 'b10c0000-0000-4000-8000-000000013112';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Test de fuerza', 1, 'test', jsonb_build_object('tests', jsonb_build_array(jsonb_build_object('id', 'strength-5rm', 'name', '5RM tecnico', 'measurement', 'load'))));
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Back Squat o variante principal', 0, 1, '5RM tecnico', 180, '1 marca', '180s', 'Subir de a poco. Cortar si se pierde tecnica.');
  s := 'b10c0000-0000-4000-8000-000000013113';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Test mixto', 2, 'test', jsonb_build_object('tests', jsonb_build_array(jsonb_build_object('id', 'wall-ball-2min', 'name', 'Wall Balls 2 min', 'measurement', 'reps'), jsonb_build_object('id', 'run-1km', 'name', 'Run 1 km', 'measurement', 'time'))));
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Wall Balls', 0, 1, 'max reps', 120, 180, '2 min max reps', '180s', 'Contar reps validas.'),
    (s, 'Run 1 km / Row 1000 m', 1, 1, 'for time', null, 0, '1 km for time', '-', 'Elegir modalidad y registrar tiempo.');
  s := 'b10c0000-0000-4000-8000-000000013114';
  insert into public.routine_sections (id, day_id, name, order_index, type, config) values (s, d, 'Cierre', 3, 'cooldown', null);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Caminata + respiracion', 0, 1, null, 300, 0, '5 min', '-', 'Anotar sensaciones, RPE y cualquier molestia.');
end;
$$;

notify pgrst, 'reload schema';
