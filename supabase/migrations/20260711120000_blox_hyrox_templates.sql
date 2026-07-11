-- Plantillas globales BLOX exclusivas para Hyrox.
-- Se agregan a la biblioteca de plantillas globales (is_template + is_global)
-- ya definida en 20260707120000_blox_global_routine_templates.sql y gateada
-- por plan/club en 20260707124500. No hace falta tocar policies: heredan las
-- mismas reglas por ser is_global = true.
--
-- Cubren el recorrido real de un atleta Hyrox, que es como un coach periodiza:
--   6) Base Hibrida     -> motor aerobico + fuerza + tecnica de estaciones
--   7) Peak Competicion -> especifico: ritmo bajo fatiga, simulacion, roxzone
--   8) Primer Hyrox     -> primerizo: llegar a terminar la carrera
--
-- Idempotente: borra por id y reinserta. Correr a mano en Supabase.

do $$
declare
  blox_trainer uuid;

  base  uuid := 'b10c0000-0000-4000-8000-000000000106';
  peak  uuid := 'b10c0000-0000-4000-8000-000000000107';
  first uuid := 'b10c0000-0000-4000-8000-000000000108';

  d uuid;
  s uuid;
begin
  select id into blox_trainer
  from public.trainers
  order by created_at asc
  limit 1;

  if blox_trainer is null then
    raise exception 'BLOX hyrox templates seed requires at least one row in public.trainers';
  end if;

  delete from public.routines where id in (base, peak, first);

  -- ===================================================================
  -- 6) HYROX - BASE HIBRIDA 6 SEMANAS (4 dias)
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    base, blox_trainer,
    'BLOX - Hyrox Base Hibrida 6 semanas',
    'Bloque de base para Hyrox: construye motor aerobico, fuerza general y tecnica de estaciones antes de la fase especifica. 4 dias combinando fuerza hibrida, carrera Zona 2, fuerza-resistencia de trineo e intervalos con carrera fatigada.',
    6, 'active', true, true, 'Hyrox',
    jsonb_build_object(
      'version','1.0',
      'subtitle','4 dias por semana - 60 a 75 min - gimnasio + espacio para correr',
      'objective','Desarrollar la base aerobica y de fuerza que sostiene toda la preparacion Hyrox, con introduccion tecnica a las 8 estaciones.',
      'level','Intermedio - con base de entrenamiento y sin lesiones activas',
      'frequency','4 dias/semana',
      'duration','6 semanas',
      'sessionDuration','60-75 min',
      'equipment','Trineo (o alternativa con prensa/empuje pesado), remo y/o skierg, wall ball, mancuernas o kettlebells, sandbag, espacio para correr.',
      'progression','Semanas 1-3 acumulan volumen aerobico y de fuerza; 4-5 suben intensidad de intervalos y carga de trineo; semana 6 descarga. Correr en Zona 2 por sensacion (RPE 5-6) y la fuerza a RPE 7-8, sin fallo.',
      'bestFor', jsonb_build_array('Atletas que arrancan su preparacion Hyrox u off-season','Corredores que necesitan sumar fuerza y estaciones','Gente de gym que quiere cruzar al hibrido con base solida'),
      'notFor', jsonb_build_array('Semana previa a competir (usar el bloque de Peak)','Dolor o lesion sin evaluar','Quien no puede sostener 4 dias reales por semana'),
      'inside', jsonb_build_array('1 dia de fuerza hibrida','1 dia de motor aerobico Zona 2 + tecnica de estaciones','1 dia de fuerza-resistencia de trineo y estaciones','1 dia de intervalos + carrera fatigada (compromised running)'),
      'coachChecks', jsonb_build_array('Confirmar tecnica de sentadilla, bisagra y wall ball antes de cargar','Elegir alternativas segun el equipamiento real del box','Ajustar el ritmo objetivo de carrera a cada atleta','Vigilar que la carrera Zona 2 quede realmente suave')
    )
  );

  -- Dia 1 - Fuerza hibrida
  d := 'b10c0000-0000-4000-8000-000000006101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, base, 'Dia 1 - Fuerza hibrida', 0);
  s := 'b10c0000-0000-4000-8000-000000006111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Remo o bici suave', 0, 1, null, 360, 30, '6 min', '30s', 'Subir temperatura sin fatigar, RPE 4.'),
    (s, 'Movilidad de cadera y tobillo', 1, 2, '6-8', null, 30, '2x6-8', '30s', 'Clave para sentadilla y zancada.'),
    (s, 'Activacion de gluteo con banda', 2, 2, '15', null, 30, '2x15', '30s', 'Activar, no fatigar.');
  s := 'b10c0000-0000-4000-8000-000000006112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Sentadilla trasera o goblet', 0, 4, '6-8', 150, '4x6-8', '150s', 'RPE 7-8. Base de fuerza para el sled y la sentadilla del wall ball.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"7-8"},{"reps":"6-8"},{"reps":"6-7"},{"reps":"6"},{"reps":"8","isDeload":true}]}'::jsonb),
    (s, 'Peso muerto rumano', 1, 3, '8-10', 120, '3x8-10', '120s', 'RPE 7. Isquios y espalda neutra para proteger la bisagra en carrera.', '{"mode":"manual","target":"reps","weeks":[{"reps":"10"},{"reps":"9-10"},{"reps":"8-10"},{"reps":"8-9"},{"reps":"8"},{"reps":"10","isDeload":true}]}'::jsonb),
    (s, 'Dominadas o jalon al pecho', 2, 4, '6-10', 120, '4x6-10', '120s', 'RPE 7-8. Tiron para el sled pull y el remo.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8-10"},{"reps":"8"},{"reps":"7-8"},{"reps":"6-8"},{"reps":"6"},{"reps":"8-10","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000006113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza-resistencia y core', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Zancada caminando con mancuernas', 0, 3, '20 pasos', null, 90, '3x20 pasos', '90s', 'Prepara las sandbag lunges. Torso alto, paso controlado.'),
    (s, 'Farmers carry pesado', 1, 3, '40m', null, 90, '3x40m', '90s', 'Agarre firme, postura alta. Transfiere directo a la estacion.'),
    (s, 'Plancha frontal', 2, 3, null, 45, 45, '3x30-45s', '45s', 'Cortar antes de perder la posicion.');

  -- Dia 2 - Motor aerobico + tecnica de estaciones
  d := 'b10c0000-0000-4000-8000-000000006102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, base, 'Dia 2 - Motor aerobico Z2 + tecnica', 1);
  s := 'b10c0000-0000-4000-8000-000000006121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Trote suave progresivo', 0, 1, null, 480, 30, '8 min', '30s', 'Arrancar caminando y subir a trote comodo.'),
    (s, 'Drills de tecnica de carrera', 1, 3, '20m', null, 30, '3x20m (skips, talones)', '30s', 'Skip A, talones a gluteo, zancada corta.');
  s := 'b10c0000-0000-4000-8000-000000006122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Motor aerobico', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Carrera continua Zona 2', 0, 1, null, 2100, 0, '30-40 min', '-', 'RPE 5-6, ritmo conversacional. Semana 1-2: 30 min. 3-4: 35 min. 5: 40 min. 6: 25 min suave. Es el motor de todo Hyrox.');
  s := 'b10c0000-0000-4000-8000-000000006123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Tecnica de estaciones', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'SkiErg tecnico', 0, 4, '250m', null, 60, '4x250m', '60s', 'Foco en el patron: cadera y dorsal, no solo brazos. Ritmo suave.'),
    (s, 'Wall ball tecnico', 1, 4, '12-15', null, 60, '4x12-15', '60s', 'Sentadilla completa, lanzar al blanco (3m H / 2,7m M). Recibir y bajar en un solo tiempo.'),
    (s, 'Remo suave', 2, 3, '300m', null, 60, '3x300m', '60s', 'Empuje de piernas primero. Si no hay remo, repetir skierg.');

  -- Dia 3 - Fuerza-resistencia de estaciones (trineo)
  d := 'b10c0000-0000-4000-8000-000000006103';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, base, 'Dia 3 - Fuerza-resistencia de trineo', 2);
  s := 'b10c0000-0000-4000-8000-000000006131';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Remo o bici', 0, 1, null, 300, 30, '5 min', '30s', 'RPE 4-5.'),
    (s, 'Sentadilla al aire + empuje de cadera', 1, 2, '10', null, 30, '2x10', '30s', 'Preparar tren inferior.');
  s := 'b10c0000-0000-4000-8000-000000006132';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bloque de trineo', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Empuje de trineo (sled push)', 0, 6, '25m', null, 90, '6x25m', '90s', 'Carga moderada-alta, pasos cortos y potentes. Sin trineo: empuje de prensa horizontal o carro cargado.', '{"mode":"manual","target":"reps","weeks":[{"reps":"25m"},{"reps":"25m"},{"reps":"25m +carga"},{"reps":"25m +carga"},{"reps":"25m +carga"},{"reps":"25m suave","isDeload":true}]}'::jsonb),
    (s, 'Arrastre de trineo (sled pull)', 1, 6, '25m', null, 90, '6x25m', '90s', 'Tiron de brazos + retroceso con piernas. Sin trineo: remo con banda anclada o jalon pesado.', null);
  s := 'b10c0000-0000-4000-8000-000000006133';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Estaciones complementarias', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Zancadas con sandbag', 0, 4, '20m', null, 75, '4x20m', '75s', 'Sandbag al hombro o pecho. Rodilla toca suave, torso firme.'),
    (s, 'Burpee con salto largo', 1, 4, '8', null, 75, '4x8', '75s', 'Patron de la estacion: pecho al piso, salto hacia adelante.'),
    (s, 'Farmers carry', 2, 4, '50m', null, 75, '4x50m', '75s', 'Ritmo continuo, no soltar.');

  -- Dia 4 - Intervalos + carrera fatigada
  d := 'b10c0000-0000-4000-8000-000000006104';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, base, 'Dia 4 - Intervalos + carrera fatigada', 3);
  s := 'b10c0000-0000-4000-8000-000000006141';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Trote progresivo', 0, 1, null, 480, 30, '8 min', '30s', 'Terminar cerca del ritmo objetivo.'),
    (s, 'Aceleraciones', 1, 3, '60m', null, 45, '3x60m', '45s', 'Progresivas, no al maximo.');
  s := 'b10c0000-0000-4000-8000-000000006142';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Intervalos de carrera', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Intervalos 800m a ritmo objetivo', 0, 6, '800m', null, 120, '6x800m', '120s trote', 'A ritmo de carrera Hyrox (o apenas mas rapido). Descanso en trote suave, no parado.', '{"mode":"manual","target":"reps","weeks":[{"reps":"5x800m"},{"reps":"6x800m"},{"reps":"6x800m"},{"reps":"7x800m"},{"reps":"8x800m"},{"reps":"4x800m","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000006143';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Combos Hyrox (compromised running)', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, '3 rondas: 400m + 15 wall ball + 20m zancada', 0, 3, '1 ronda', null, 120, '3 rondas', '120s', 'Correr fatigado despues de la estacion: asi se siente el roxzone. Ritmo controlado, tecnica primero.');

  -- ===================================================================
  -- 7) HYROX - PEAK COMPETICION 6 SEMANAS (5 dias)
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    peak, blox_trainer,
    'BLOX - Hyrox Peak Competicion 6 semanas',
    'Fase especifica pre-competencia. 5 dias enfocados en ritmo de carrera bajo fatiga, eficiencia en estaciones, transiciones (roxzone) y simulaciones de carrera. Ultima semana de taper para llegar fresco.',
    6, 'active', true, true, 'Hyrox',
    jsonb_build_object(
      'version','1.0',
      'subtitle','5 dias por semana - 60 a 90 min - fase especifica pre-competencia',
      'objective','Afinar el ritmo de carrera bajo fatiga, la eficiencia en las estaciones y las transiciones para rendir el dia de la carrera.',
      'level','Avanzado - con base hibrida hecha y experiencia en las estaciones',
      'frequency','5 dias/semana',
      'duration','6 semanas (la ultima es taper)',
      'sessionDuration','60-90 min',
      'equipment','Set Hyrox completo o equivalente: trineo, skierg, remo, wall ball, sandbag, kettlebells; espacio para correr.',
      'progression','Semanas 1-2 umbral + simulaciones parciales; 3-4 pico de intensidad y simulacion larga; 5 consolida; 6 taper (bajar volumen 40-50%, mantener algo de intensidad). Todos los ritmos se calculan desde el objetivo de carrera del atleta.',
      'bestFor', jsonb_build_array('Atletas a 6-8 semanas de una carrera Hyrox','Quien ya completo un bloque de base hibrida','Perfil que busca mejorar su tiempo, no solo terminar'),
      'notFor', jsonb_build_array('Primer Hyrox sin base previa (usar Primer Hyrox u Base Hibrida)','Atletas con fatiga acumulada o molestias sin resolver','Quien no puede sostener 5 dias por semana'),
      'inside', jsonb_build_array('Fuerza especifica de mantenimiento','Trabajo de umbral y tempo','Simulacion parcial (medio Hyrox)','Intervalos VO2 + drills de roxzone','Simulacion larga con carrera fatigada + taper final'),
      'coachChecks', jsonb_build_array('Definir el ritmo objetivo de carrera y bajar todos los trabajos de ahi','No sumar fuerza nueva: mantener, no fatigar','Cronometrar transiciones estacion-carrera (roxzone)','Respetar el taper de la semana 6 aunque el atleta se sienta bien')
    )
  );

  -- Dia 1 - Fuerza especifica (mantenimiento)
  d := 'b10c0000-0000-4000-8000-000000007101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, peak, 'Dia 1 - Fuerza especifica', 0);
  s := 'b10c0000-0000-4000-8000-000000007111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Remo o bici + movilidad', 0, 1, null, 480, 30, '8 min', '30s', 'Preparar cadera, tobillo y hombro.');
  s := 'b10c0000-0000-4000-8000-000000007112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Trineo y estaciones pesadas', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Empuje de trineo pesado', 0, 5, '15m', null, 120, '5x15m', '120s', 'A carga de competencia o algo superior. Potencia, no volumen.'),
    (s, 'Arrastre de trineo pesado', 1, 5, '15m', null, 120, '5x15m', '120s', 'Tramos cortos y fuertes. Recuperar bien entre series.'),
    (s, 'Wall ball en serie', 2, 5, '20', null, 90, '5x20', '90s', 'Ritmo sostenido, respiracion pautada. Simular el bloque de 100 reps por partes.');
  s := 'b10c0000-0000-4000-8000-000000007113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Complementos y core', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Zancada con sandbag cargada', 0, 4, '24m', null, 90, '4x24m', '90s', 'Carga de competencia. Cadencia estable.'),
    (s, 'Pallof press', 1, 3, '10 c/lado', null, 45, '3x10 c/lado', '45s', 'Anti-rotacion para sostener el torso fatigado.');

  -- Dia 2 - Umbral / tempo
  d := 'b10c0000-0000-4000-8000-000000007102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, peak, 'Dia 2 - Umbral / tempo', 1);
  s := 'b10c0000-0000-4000-8000-000000007121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Trote + drills + aceleraciones', 0, 1, null, 600, 30, '10 min', '30s', 'Llegar listo para correr a ritmo exigente.');
  s := 'b10c0000-0000-4000-8000-000000007122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bloque de umbral', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Repeticiones de 1 km a umbral', 0, 4, '1 km', null, 90, '4x1 km', '90s trote', 'Ritmo umbral: 10-15s/km mas lento que el objetivo Hyrox. Descanso en trote.', '{"mode":"manual","target":"reps","weeks":[{"reps":"4x1km"},{"reps":"4x1km"},{"reps":"5x1km"},{"reps":"5x1km"},{"reps":"4x1km"},{"reps":"3x1km","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000007123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Vuelta a la calma', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Trote regenerativo', 0, 1, null, 480, 0, '8 min', '-', 'Muy suave, bajar pulsaciones.');

  -- Dia 3 - Simulacion parcial (medio Hyrox)
  d := 'b10c0000-0000-4000-8000-000000007103';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, peak, 'Dia 3 - Simulacion parcial', 2);
  s := 'b10c0000-0000-4000-8000-000000007131';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Preparacion Hyrox', 0, 1, null, 480, 30, '8 min', '30s', 'Trote + activacion + 1 pasada suave por cada estacion del dia.');
  s := 'b10c0000-0000-4000-8000-000000007132';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Medio Hyrox (4 rondas)', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, '1 km + SkiErg 1000m', 0, 1, '1 ronda', null, 0, 'Ronda 1', '-', 'A ritmo de carrera. Sin parar entre run y estacion (roxzone).'),
    (s, '1 km + Sled push 50m', 1, 1, '1 ronda', null, 0, 'Ronda 2', '-', 'Cargar el trineo a peso de competencia si es posible.'),
    (s, '1 km + Burpee broad jump 80m', 2, 1, '1 ronda', null, 0, 'Ronda 3', '-', 'Controlar respiracion en los burpees.'),
    (s, '1 km + Farmers carry 200m', 3, 1, '1 ronda', null, 0, 'Ronda 4', '-', 'Cerrar fuerte sin soltar el peso.');

  -- Dia 4 - VO2 + roxzone
  d := 'b10c0000-0000-4000-8000-000000007104';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, peak, 'Dia 4 - VO2 + roxzone', 3);
  s := 'b10c0000-0000-4000-8000-000000007141';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Trote + educativos + aceleraciones', 0, 1, null, 600, 30, '10 min', '30s', 'Listo para correr rapido con buena tecnica.');
  s := 'b10c0000-0000-4000-8000-000000007142';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Intervalos VO2', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Intervalos de 400m rapidos', 0, 8, '400m', null, 60, '8x400m', '60s', 'Mas rapido que el ritmo Hyrox. Descanso corto. Alternativa: 5x1000m con 90s.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8x400m"},{"reps":"8x400m"},{"reps":"10x400m"},{"reps":"10x400m"},{"reps":"8x400m"},{"reps":"6x400m","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000007143';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Drills de roxzone', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Transicion carrera -> estacion', 0, 4, '200m + 15 reps', null, 90, '4x (200m + estacion)', '90s', 'Entrar a la estacion corriendo y arrancar sin pausa. Rotar wall ball / farmers / sandbag. Entrena la cabeza, no solo las piernas.');

  -- Dia 5 - Simulacion larga / carrera fatigada
  d := 'b10c0000-0000-4000-8000-000000007105';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, peak, 'Dia 5 - Simulacion larga', 4);
  s := 'b10c0000-0000-4000-8000-000000007151';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Preparacion completa', 0, 1, null, 600, 30, '10 min', '30s', 'Trote progresivo + movilidad + repaso de estaciones.');
  s := 'b10c0000-0000-4000-8000-000000007152';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Simulacion (progresiva por semana)', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Bloques Hyrox completos con 1 km', 0, 1, 'ver progresion', null, 0, 'Segun semana', '-', 'Estaciones en orden oficial con 1 km entre cada una, a ritmo de carrera controlado. Registrar tiempos por bloque.', '{"mode":"manual","target":"reps","weeks":[{"reps":"4 estaciones"},{"reps":"5 estaciones"},{"reps":"6 estaciones"},{"reps":"8 estaciones (Hyrox completo)"},{"reps":"5 estaciones"},{"reps":"3 estaciones suave (taper)","isDeload":true}]}'::jsonb);

  -- ===================================================================
  -- 8) PRIMER HYROX 8 SEMANAS (3 dias)
  -- ===================================================================
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    first, blox_trainer,
    'BLOX - Primer Hyrox 8 semanas',
    'Para tu primer Hyrox. 3 dias por semana para construir la capacidad de correr 8 km fraccionados y ejecutar las 8 estaciones con seguridad. Objetivo: cruzar la meta, no competir por tiempo.',
    8, 'active', true, true, 'Hyrox',
    jsonb_build_object(
      'version','1.0',
      'subtitle','3 dias por semana - 45 a 60 min - primer Hyrox',
      'objective','Llegar preparado para completar tu primer Hyrox: construir capacidad para correr 8 km fraccionados y ejecutar las estaciones con tecnica y seguridad.',
      'level','Principiante en Hyrox - con condicion fisica general basica',
      'frequency','3 dias/semana',
      'duration','8 semanas',
      'sessionDuration','45-60 min',
      'equipment','Mancuernas o kettlebell, wall ball o balon, espacio para correr; trineo opcional (hay alternativas en las notas).',
      'progression','Semanas 1-3 base de carrera (run/walk hacia continuo) y tecnica; 4-6 subir volumen y meter carrera fatigada; 7 simulacion reducida; 8 bajar carga y llegar fresco. Trabajar a RPE 6-7, sin fallo.',
      'bestFor', jsonb_build_array('Personas anotadas a su primer Hyrox','Corredores o gente de gym que quiere cruzar al hibrido','Objetivo terminar la carrera con buenas sensaciones'),
      'notFor', jsonb_build_array('Lesion o dolor sin evaluar','Quien busca podio o tiempos de elite','Menos de 3 dias disponibles por semana'),
      'inside', jsonb_build_array('Progresion de carrera de run/walk a continuo','Tecnica de las 8 estaciones a baja carga','Circuito Hyrox simulado con carrera fatigada suave','Core y movilidad'),
      'coachChecks', jsonb_build_array('Confirmar que puede acumular 8 km corriendo/caminando sin dolor','Ensenar tecnica de wall ball y trineo antes de cargar','Progresar volumen antes que intensidad','Chequear recuperacion y sensaciones entre sesiones')
    )
  );

  -- Dia 1 - Full body funcional + estaciones basicas
  d := 'b10c0000-0000-4000-8000-000000008101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, first, 'Dia 1 - Fuerza funcional + estaciones', 0);
  s := 'b10c0000-0000-4000-8000-000000008111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Caminata o bici suave', 0, 1, null, 300, 30, '5 min', '30s', 'Sin fatiga, RPE 4.'),
    (s, 'Movilidad de cadera + sentadilla al aire', 1, 2, '10', null, 30, '2x10', '30s', 'Preparar patrones.');
  s := 'b10c0000-0000-4000-8000-000000008112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza funcional', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Sentadilla goblet', 0, 3, '10-12', 90, '3x10-12', '90s', 'RPE 6-7. Base para wall ball y estaciones.', '{"mode":"manual","target":"reps","weeks":[{"reps":"10"},{"reps":"10-11"},{"reps":"11-12"},{"reps":"12"},{"reps":"10-12"},{"reps":"10-12"},{"reps":"12"},{"reps":"10","isDeload":true}]}'::jsonb),
    (s, 'Peso muerto rumano con mancuernas', 1, 3, '10-12', 90, '3x10-12', '90s', 'Espalda neutra, sentir isquios.', null),
    (s, 'Press de pecho o flexiones', 2, 3, '8-12', 75, '3x8-12', '75s', 'Elegir variante con tecnica limpia.', null),
    (s, 'Remo con mancuerna o jalon', 3, 3, '10-12', 75, '3x10-12', '75s', 'Tirar con la espalda, prepara el sled pull.', null);
  s := 'b10c0000-0000-4000-8000-000000008113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Estaciones y core', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Wall ball tecnico', 0, 4, '12', null, 60, '4x12', '60s', 'Aprender el timing: sentadilla y lanzar en un movimiento.'),
    (s, 'Farmers carry', 1, 3, '30m', null, 60, '3x30m', '60s', 'Postura alta, agarre firme.'),
    (s, 'Plancha', 2, 3, null, 30, 45, '3x20-30s', '45s', 'Control, sin hundir la cadera.');

  -- Dia 2 - Running progresivo
  d := 'b10c0000-0000-4000-8000-000000008102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, first, 'Dia 2 - Carrera progresiva', 1);
  s := 'b10c0000-0000-4000-8000-000000008121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Caminata rapida + movilidad', 0, 1, null, 360, 30, '6 min', '30s', 'Subir pulsaciones de a poco.');
  s := 'b10c0000-0000-4000-8000-000000008122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bloque de carrera', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Carrera run/walk hacia continua', 0, 1, 'ver progresion', 1800, 0, 'Segun semana', '-', 'RPE 5-6. Sem 1-2: 6x (3 min trote / 1 min caminar). 3-4: 4x (6 min / 1 min). 5-6: 20-25 min continuos. 7-8: 25-30 min continuos. El objetivo es sostener, no correr rapido.', '{"mode":"manual","target":"reps","weeks":[{"reps":"6x 3/1"},{"reps":"6x 3/1"},{"reps":"4x 6/1"},{"reps":"4x 6/1"},{"reps":"20 min continuo"},{"reps":"25 min continuo"},{"reps":"30 min continuo"},{"reps":"20 min suave","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000008123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Vuelta a la calma', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Caminata + movilidad de tren inferior', 0, 1, null, 300, 0, '5 min', '-', 'Estirar suave, respiracion tranquila.');

  -- Dia 3 - Circuito Hyrox simulado
  d := 'b10c0000-0000-4000-8000-000000008103';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, first, 'Dia 3 - Circuito Hyrox simulado', 2);
  s := 'b10c0000-0000-4000-8000-000000008131';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Trote suave + repaso de estaciones', 0, 1, null, 480, 30, '8 min', '30s', 'Una pasada tranquila por cada movimiento del circuito.');
  s := 'b10c0000-0000-4000-8000-000000008132';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Circuito simulado (compromised running)', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, progression) values
    (s, 'Rondas: 400m + estacion reducida', 0, 4, '1 ronda', null, 0, 'Ver progresion', '90s entre rondas', 'Cada ronda: 400m trote + una estacion (10 wall ball / 20m zancada / 15m trineo o empuje alternativo / 8 burpees). Correr apenas fatigado: asi se siente Hyrox. Tecnica antes que velocidad.', '{"mode":"manual","target":"reps","weeks":[{"reps":"3 rondas"},{"reps":"3 rondas"},{"reps":"4 rondas"},{"reps":"4 rondas"},{"reps":"5 rondas"},{"reps":"5 rondas"},{"reps":"6 rondas (simulacion)"},{"reps":"3 rondas suave","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000008133';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Core y cierre', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes) values
    (s, 'Dead bug', 0, 2, '8-10 c/lado', null, 45, '2x8-10 c/lado', '45s', 'Control lumbar, lento.'),
    (s, 'Movilidad y respiracion', 1, 1, null, 240, 0, '4 min', '-', 'Cerrar con energia, no agotamiento.');

end;
$$;

notify pgrst, 'reload schema';
