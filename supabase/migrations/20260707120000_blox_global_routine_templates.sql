-- BLOX global routine templates v1.
--
-- Product rule:
-- - These are editable starting points, not medical advice and not a replacement
--   for coach assessment.
-- - No fixed kg loads: prescriptions use RPE, RIR, rep ranges and progression.
-- - IDs are fixed so this seed can be safely re-run by replacing only these
--   BLOX-owned templates.

alter table public.routines
  add column if not exists template_meta jsonb;

comment on column public.routines.template_meta is
  'Structured metadata for template preview: goal, level, equipment, progression, warnings and coach checks.';

insert into public.trainers (id, name, email, role, plan)
values ('b10cb10c-b10c-410c-810c-b10cb10cb10c', 'BLOX', 'templates@blox.local', 'coach_solo', 'pro')
on conflict (id) do update
set name = excluded.name,
    email = excluded.email;

do $$
declare
  blox_trainer uuid := 'b10cb10c-b10c-410c-810c-b10cb10cb10c';

  hipertrofia uuid := 'b10c0000-0000-4000-8000-000000000101';
  fuerza      uuid := 'b10c0000-0000-4000-8000-000000000102';
  fullbody    uuid := 'b10c0000-0000-4000-8000-000000000103';
  reacond     uuid := 'b10c0000-0000-4000-8000-000000000104';
  gluteos     uuid := 'b10c0000-0000-4000-8000-000000000105';

  d uuid;
  s uuid;
begin
  delete from public.routines
  where id in (hipertrofia, fuerza, fullbody, reacond, gluteos);

  -- 1) Hipertrofia Base 4 semanas
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    hipertrofia,
    blox_trainer,
    'BLOX - Hipertrofia Base 4 semanas',
    'Plantilla full body de 3 dias para construir volumen con tecnica limpia, RPE controlado y doble progresion por rango de reps. Pensada como punto de partida editable para PF.',
    4,
    'active',
    true,
    true,
    'Hipertrofia',
    jsonb_build_object(
      'version', '1.0',
      'reviewStatus', 'Base BLOX pendiente de revision profesional externa',
      'subtitle', '3 dias por semana - 45 a 60 min - gimnasio basico',
      'objective', 'Ganar masa muscular general con volumen moderado y buena adherencia.',
      'level', 'Principiante con tecnica basica a intermedio temprano',
      'frequency', '3 dias/semana',
      'duration', '4 semanas',
      'sessionDuration', '45-60 min',
      'equipment', 'Gimnasio basico: mancuernas, poleas, banco, prensa o rack.',
      'progression', 'Doble progresion: mantener RPE 7-8, completar el rango alto de reps y recien ahi subir carga 2,5-5%. Semana 4 consolida o baja una serie si el RPE viene alto.',
      'bestFor', jsonb_build_array('PF que necesita una base rapida de hipertrofia general', 'Clientes con 3 dias disponibles', 'Personas sin lesiones activas que toleran trabajo full body'),
      'notFor', jsonb_build_array('Dolor o lesion sin evaluar', 'Atletas avanzados que requieren volumen especifico alto', 'Personas sin tecnica minima en patrones basicos'),
      'inside', jsonb_build_array('3 dias full body', 'Bloques de entrada en calor, principal, accesorios y core', 'Rangos de reps sin kilos fijos', 'Alternativas simples dentro de las notas'),
      'coachChecks', jsonb_build_array('Confirmar lesiones y restricciones', 'Elegir variantes segun equipamiento real', 'Ajustar volumen si el alumno ya entrena mucho', 'Revisar tecnica en sentadilla, empuje y bisagra')
    )
  );

  -- Dia A
  d := 'b10c0000-0000-4000-8000-000000001101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, hipertrofia, 'Dia A - Pierna y empuje', 0);
  s := 'b10c0000-0000-4000-8000-000000001111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Bici suave o caminata inclinada', 0, 1, null, 300, 30, '5 min', '30s', 'Subir temperatura sin fatigar.'),
    (s, 'Movilidad de cadera y toracica', 1, 2, '6-8', null, 30, '2x6-8', '30s', 'Controlado, rango comodo.');
  s := 'b10c0000-0000-4000-8000-000000001112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bloque principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Sentadilla goblet o prensa', 0, 3, '8-12', 120, '3x8-12', '120s', 'RPE 7. Elegir variante segura. Si completa 12/12/12 con tecnica limpia, subir carga.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8-10"},{"reps":"9-11"},{"reps":"10-12"},{"reps":"8-10","isDeload":true}]}'::jsonb),
    (s, 'Press banca o press con mancuernas', 1, 3, '8-12', 120, '3x8-12', '120s', 'RPE 7-8. Dejar 2 reps en reserva.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8-10"},{"reps":"9-11"},{"reps":"10-12"},{"reps":"8-10","isDeload":true}]}'::jsonb),
    (s, 'Remo sentado en polea', 2, 3, '10-12', 90, '3x10-12', '90s', 'Pausa corta al final del tiron. Evitar balanceo.', '{"mode":"manual","target":"reps","weeks":[{"reps":"10"},{"reps":"10-11"},{"reps":"11-12"},{"reps":"10","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000001113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Accesorios y core', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Peso muerto rumano con mancuernas', 0, 2, '10-12', null, 90, '2x10-12', '90s', 'RPE 7. Sentir isquios, espalda neutra.'),
    (s, 'Elevaciones laterales', 1, 2, '12-15', null, 60, '2x12-15', '60s', 'Controlar bajada, sin impulso.'),
    (s, 'Plancha frontal', 2, 3, null, 40, 45, '3x30-45s', '45s', 'Cortar antes de perder posicion.');

  -- Dia B
  d := 'b10c0000-0000-4000-8000-000000001102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, hipertrofia, 'Dia B - Posterior y tiron', 1);
  s := 'b10c0000-0000-4000-8000-000000001121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Caminata o remo suave', 0, 1, null, 300, 30, '5 min', '30s', 'Ritmo conversacional.'),
    (s, 'Activacion gluteo medio con banda', 1, 2, '12-15', null, 30, '2x12-15', '30s', 'Sin llegar al fallo.');
  s := 'b10c0000-0000-4000-8000-000000001122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bloque principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Peso muerto rumano o hip hinge en maquina', 0, 3, '8-10', 120, '3x8-10', '120s', 'RPE 7. Priorizar control y rango tolerable.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"8-9"},{"reps":"9-10"},{"reps":"8","isDeload":true}]}'::jsonb),
    (s, 'Jalon al pecho o dominada asistida', 1, 3, '8-12', 90, '3x8-12', '90s', 'RPE 7-8. Tirar con espalda, no con cuello.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8-10"},{"reps":"9-11"},{"reps":"10-12"},{"reps":"8-10","isDeload":true}]}'::jsonb),
    (s, 'Zancada atras o split squat', 2, 2, '8-10 c/lado', 90, '2x8-10 c/lado', '90s', 'Usar apoyo si hace falta estabilidad.', null);
  s := 'b10c0000-0000-4000-8000-000000001123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Accesorios', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Curl femoral', 0, 2, '10-15', 75, '2x10-15', '75s', 'Pausa 1s en flexion.'),
    (s, 'Face pull', 1, 2, '12-15', 60, '2x12-15', '60s', 'Codos altos, hombros lejos de orejas.'),
    (s, 'Dead bug', 2, 2, '8-10 c/lado', 45, '2x8-10 c/lado', '45s', 'Lento, lumbar estable.');

  -- Dia C
  d := 'b10c0000-0000-4000-8000-000000001103';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, hipertrofia, 'Dia C - Mixto y bombeo', 2);
  s := 'b10c0000-0000-4000-8000-000000001131';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Bici suave', 0, 1, null, 300, 30, '5 min', '30s', 'Preparar sin fatigar.');
  s := 'b10c0000-0000-4000-8000-000000001132';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bloque principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Prensa o sentadilla hack', 0, 3, '10-12', 120, '3x10-12', '120s', 'RPE 8 maximo. No bloquear rodillas.', '{"mode":"manual","target":"reps","weeks":[{"reps":"10"},{"reps":"10-11"},{"reps":"11-12"},{"reps":"10","isDeload":true}]}'::jsonb),
    (s, 'Press inclinado con mancuernas', 1, 3, '8-12', 90, '3x8-12', '90s', 'RPE 7-8. Controlar recorrido.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8-10"},{"reps":"9-11"},{"reps":"10-12"},{"reps":"8-10","isDeload":true}]}'::jsonb),
    (s, 'Remo unilateral con mancuerna', 2, 3, '10-12 c/lado', 90, '3x10-12 c/lado', '90s', 'Evitar rotar tronco.', null);
  s := 'b10c0000-0000-4000-8000-000000001133';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Accesorios y finisher', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Extension de cuadriceps', 0, 2, '12-15', null, 60, '2x12-15', '60s', 'Controlar bajada.'),
    (s, 'Triceps en polea', 1, 2, '12-15', null, 60, '2x12-15', '60s', 'Sin mover hombros.'),
    (s, 'Caminata inclinada', 2, 1, null, 480, 30, '8 min', '30s', 'Zona comoda, cerrar la sesion.');

  -- 2) Fuerza Base 6 semanas
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    fuerza, blox_trainer, 'BLOX - Fuerza Base 6 semanas',
    'Base de fuerza de 3 dias con foco en sentadilla, empuje, bisagra y tiron. Usa RPE y progresion conservadora sin kilos fijos.',
    6, 'active', true, true, 'Fuerza',
    jsonb_build_object(
      'version','1.0',
      'reviewStatus','Base BLOX pendiente de revision profesional externa',
      'subtitle','3 dias por semana - 50 a 65 min - fuerza general',
      'objective','Mejorar fuerza general manteniendo margen tecnico y recuperacion.',
      'level','Intermedio temprano con tecnica basica',
      'frequency','3 dias/semana',
      'duration','6 semanas',
      'sessionDuration','50-65 min',
      'equipment','Rack o prensa, banco, mancuernas, poleas o bandas.',
      'progression','Semanas 1-2 acumulan tecnica, 3-4 suben intensidad, 5 consolida, 6 baja volumen. Mantener RPE 7-8 salvo indicacion del coach.',
      'bestFor', jsonb_build_array('Clientes que ya conocen patrones basicos', 'PF que quiere ordenar fuerza sin testear 1RM', 'Programas con 3 dias reales por semana'),
      'notFor', jsonb_build_array('Principiantes absolutos', 'Dolor lumbar/hombro/rodilla sin evaluar', 'Personas que no toleran descansos largos'),
      'inside', jsonb_build_array('Levantamiento principal por dia', 'Accesorios para estabilidad y volumen minimo', 'Core anti-extension/anti-rotacion', 'Semana 6 de descarga'),
      'coachChecks', jsonb_build_array('Definir variantes seguras de los patrones', 'No perseguir fallo', 'Ajustar descansos a tecnica y objetivo', 'Registrar RPE real del alumno')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000002101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, fuerza, 'Dia 1 - Sentadilla y empuje', 0);
  s := 'b10c0000-0000-4000-8000-000000002111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Preparacion', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Entrada en calor general', 0, 1, null, 360, 30, '6 min', '30s', 'Ritmo suave.'),
    (s, 'Series de aproximacion sentadilla', 1, 3, '5', null, 60, '3x5', '60s', 'Subir carga gradualmente sin fatiga.');
  s := 'b10c0000-0000-4000-8000-000000002112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Sentadilla o prensa pesada', 0, 4, '5', 180, '4x5', '180s', 'RPE 7. Variante que el alumno controle.', '{"mode":"manual","target":"reps","weeks":[{"reps":"5"},{"reps":"5"},{"reps":"4-5"},{"reps":"4"},{"reps":"3-4"},{"reps":"5","isDeload":true}]}'::jsonb),
    (s, 'Press banca o press mancuernas', 1, 4, '5-6', 150, '4x5-6', '150s', 'RPE 7-8. Pausa breve abajo si tecnica lo permite.', '{"mode":"manual","target":"reps","weeks":[{"reps":"6"},{"reps":"5-6"},{"reps":"5"},{"reps":"4-5"},{"reps":"4"},{"reps":"5","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000002113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Soporte', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Remo pecho apoyado', 0, 3, '8-10', 90, '3x8-10', '90s', 'Fuerte pero limpio.'),
    (s, 'Split squat', 1, 2, '8 c/lado', 90, '2x8 c/lado', '90s', 'Estabilidad antes que carga.'),
    (s, 'Pallof press', 2, 2, '10 c/lado', 45, '2x10 c/lado', '45s', 'Anti-rotacion, lento.');

  d := 'b10c0000-0000-4000-8000-000000002102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, fuerza, 'Dia 2 - Bisagra y tiron', 1);
  s := 'b10c0000-0000-4000-8000-000000002121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Preparacion', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Remo suave o bici', 0, 1, null, 360, 30, '6 min', '30s', 'Preparar posterior.'),
    (s, 'Bisagra con palo o peso liviano', 1, 2, '8', null, 45, '2x8', '45s', 'Patron tecnico.');
  s := 'b10c0000-0000-4000-8000-000000002122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Peso muerto rumano o trap bar', 0, 4, '5-6', 180, '4x5-6', '180s', 'RPE 7. Cero dolor lumbar.', '{"mode":"manual","target":"reps","weeks":[{"reps":"6"},{"reps":"5-6"},{"reps":"5"},{"reps":"4-5"},{"reps":"4"},{"reps":"5","isDeload":true}]}'::jsonb),
    (s, 'Jalon o dominada asistida', 1, 4, '6-8', 150, '4x6-8', '150s', 'RPE 7-8. Rango completo posible.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"7-8"},{"reps":"6-8"},{"reps":"6-7"},{"reps":"6"},{"reps":"7","isDeload":true}]}'::jsonb);
  s := 'b10c0000-0000-4000-8000-000000002123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Soporte', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Hip thrust', 0, 3, '8', 120, '3x8', '120s', 'Pausa arriba.'),
    (s, 'Face pull', 1, 3, '12', 60, '3x12', '60s', 'Control escapular.'),
    (s, 'Farmer carry', 2, 3, '30-40m', 75, '3x30-40m', '75s', 'Postura alta, agarre firme.');

  d := 'b10c0000-0000-4000-8000-000000002103';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, fuerza, 'Dia 3 - Mixto tecnico', 2);
  s := 'b10c0000-0000-4000-8000-000000002131';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza tecnica', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Sentadilla frontal goblet o hack', 0, 3, '6-8', 150, '3x6-8', '150s', 'RPE 7. Variante mas tecnica, menos carga.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"7-8"},{"reps":"6-8"},{"reps":"6-7"},{"reps":"6"},{"reps":"7","isDeload":true}]}'::jsonb),
    (s, 'Press militar mancuernas', 1, 3, '6-8', 120, '3x6-8', '120s', 'Sin dolor de hombro. Costillas abajo.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"7-8"},{"reps":"6-8"},{"reps":"6-7"},{"reps":"6"},{"reps":"7","isDeload":true}]}'::jsonb),
    (s, 'Remo con polea o mancuerna', 2, 3, '8-10', 90, '3x8-10', '90s', 'Controlado.', null);
  s := 'b10c0000-0000-4000-8000-000000002132';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Complementos', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Curl femoral o puente isquios', 0, 2, '10', null, 75, '2x10', '75s', 'Sin llegar al fallo.'),
    (s, 'Push-up inclinado', 1, 2, 'AMRAP -2', null, 75, '2xAMRAP -2', '75s', 'Cortar 2 reps antes del fallo.'),
    (s, 'Side plank', 2, 2, null, 30, 45, '2x30s c/lado', '45s', 'Control pelvis.');

  -- 3) Full Body Principiante 4 semanas
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    fullbody, blox_trainer, 'BLOX - Full Body Principiante 4 semanas',
    'Rutina simple de 2 dias para aprender patrones basicos sin saturar al alumno. Ideal como primer plan editable.',
    4, 'active', true, true, 'General',
    jsonb_build_object(
      'version','1.0',
      'reviewStatus','Base BLOX pendiente de revision profesional externa',
      'subtitle','2 dias por semana - 35 a 45 min - inicio guiado',
      'objective','Construir habito, tecnica y confianza con patrones basicos.',
      'level','Principiante',
      'frequency','2 dias/semana',
      'duration','4 semanas',
      'sessionDuration','35-45 min',
      'equipment','Mancuernas, banco, polea/banda y peso corporal.',
      'progression','Primero tecnica y rango. Subir reps dentro del rango; recien despues subir carga pequena. Mantener RPE 6-7.',
      'bestFor', jsonb_build_array('Alumnos nuevos', 'PF que necesita onboarding rapido', 'Personas con poco tiempo'),
      'notFor', jsonb_build_array('Objetivos avanzados de hipertrofia/fuerza', 'Dolor sin evaluar', 'Personas que ya entrenan 4+ dias'),
      'inside', jsonb_build_array('2 dias full body', 'Patrones: sentadilla, bisagra, empuje, tiron, core', 'Volumen bajo/moderado'),
      'coachChecks', jsonb_build_array('Enseniar tecnica antes de cargar', 'Usar variantes faciles de progresar', 'No entrenar al fallo', 'Chequear molestias post sesion')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000003101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, fullbody, 'Dia A - Patrones base', 0);
  s := 'b10c0000-0000-4000-8000-000000003111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Caminata o bici suave', 0, 1, null, 300, 30, '5 min', '30s', 'Sin fatiga.'),
    (s, 'Sentarse y pararse del banco', 1, 2, '8', null, 45, '2x8', '45s', 'Practicar patron de sentadilla.');
  s := 'b10c0000-0000-4000-8000-000000003112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Circuito tecnico', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Goblet squat a banco', 0, 2, '8-10', 75, '2x8-10', '75s', 'RPE 6-7. Banco como referencia.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"8-9"},{"reps":"9-10"},{"reps":"8-10"}]}'::jsonb),
    (s, 'Press inclinado o push-up elevado', 1, 2, '8-10', 75, '2x8-10', '75s', 'Elegir altura que permita tecnica limpia.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"8-9"},{"reps":"9-10"},{"reps":"8-10"}]}'::jsonb),
    (s, 'Remo con banda o polea', 2, 2, '10-12', 75, '2x10-12', '75s', 'Pausa atras, pecho alto.', null),
    (s, 'Puente de gluteos', 3, 2, '10-12', 60, '2x10-12', '60s', 'Pausa arriba.', null);
  s := 'b10c0000-0000-4000-8000-000000003113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Core y movilidad', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Dead bug', 0, 2, '6-8 c/lado', null, 45, '2x6-8 c/lado', '45s', 'Lento.'),
    (s, 'Movilidad de cadera', 1, 1, null, 180, 30, '3 min', '30s', 'Cerrar suave.');

  d := 'b10c0000-0000-4000-8000-000000003102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, fullbody, 'Dia B - Control y estabilidad', 1);
  s := 'b10c0000-0000-4000-8000-000000003121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Bici suave', 0, 1, null, 300, 30, '5 min', '30s', 'Preparar.'),
    (s, 'Bisagra con palo', 1, 2, '8', null, 45, '2x8', '45s', 'Aprender movimiento.');
  s := 'b10c0000-0000-4000-8000-000000003122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bloque principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Peso muerto rumano con mancuernas livianas', 0, 2, '8-10', 75, '2x8-10', '75s', 'RPE 6-7. Espalda neutra.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"8-9"},{"reps":"9-10"},{"reps":"8-10"}]}'::jsonb),
    (s, 'Step-up bajo', 1, 2, '8 c/lado', 75, '2x8 c/lado', '75s', 'Control de rodilla y equilibrio.', null),
    (s, 'Jalon al pecho o banda', 2, 2, '10-12', 75, '2x10-12', '75s', 'Sin encoger hombros.', null),
    (s, 'Press hombro sentado liviano', 3, 2, '8-10', 75, '2x8-10', '75s', 'Sin dolor, rango comodo.', null);
  s := 'b10c0000-0000-4000-8000-000000003123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Finisher suave', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Farmer carry liviano', 0, 3, '20-30m', null, 60, '3x20-30m', '60s', 'Postura alta.'),
    (s, 'Respiracion y vuelta a la calma', 1, 1, null, 180, 30, '3 min', '30s', 'Bajar pulsaciones.');

  -- 4) Reacondicionamiento 2 dias
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    reacond, blox_trainer, 'BLOX - Reacondicionamiento 2 dias',
    'Plan conservador de 2 dias para volver a moverse, reconstruir tolerancia y medir respuesta sin sobrecargar.',
    4, 'active', true, true, 'Reacondicionamiento',
    jsonb_build_object(
      'version','1.0',
      'reviewStatus','Base BLOX pendiente de revision profesional externa',
      'subtitle','2 dias por semana - 30 a 45 min - baja carga',
      'objective','Reinstalar habito y tolerancia al movimiento con bajo riesgo y feedback claro.',
      'level','Retorno / baja experiencia',
      'frequency','2 dias/semana',
      'duration','4 semanas',
      'sessionDuration','30-45 min',
      'equipment','Peso corporal, bandas, mancuernas livianas, bici/caminata.',
      'progression','Subir primero duracion o reps, no carga. Mantener RPE 5-7. Si aparece dolor, detener y ajustar.',
      'bestFor', jsonb_build_array('Alumnos que vuelven despues de pausa', 'Personas con baja tolerancia inicial', 'PF que quiere observar respuesta antes de cargar'),
      'notFor', jsonb_build_array('Rehabilitacion medica especifica sin profesional de salud', 'Dolor agudo', 'Objetivos de alto rendimiento'),
      'inside', jsonb_build_array('Movilidad', 'Fuerza basica', 'Cardio suave', 'Core de control'),
      'coachChecks', jsonb_build_array('Preguntar dolor antes y despues', 'Registrar RPE', 'Mantener margen tecnico', 'Progresar solo si recupera bien')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000004101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, reacond, 'Dia A - Base de movimiento', 0);
  s := 'b10c0000-0000-4000-8000-000000004111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Movilidad y activacion', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Caminata o bici muy suave', 0, 1, null, 360, 30, '6 min', '30s', 'RPE 3-4.'),
    (s, 'Movilidad columna toracica', 1, 2, '6 c/lado', null, 30, '2x6 c/lado', '30s', 'Rango comodo.'),
    (s, 'Puente de gluteos', 2, 2, '10', null, 45, '2x10', '45s', 'Pausa arriba.');
  s := 'b10c0000-0000-4000-8000-000000004112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza suave', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Sentadilla a banco', 0, 2, '8-10', 75, '2x8-10', '75s', 'RPE 5-6. Sin dolor.'),
    (s, 'Remo con banda', 1, 2, '10-12', 60, '2x10-12', '60s', 'Controlar postura.'),
    (s, 'Press de pecho con mancuernas livianas', 2, 2, '8-10', 75, '2x8-10', '75s', 'Rango comodo.');
  s := 'b10c0000-0000-4000-8000-000000004113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Cardio suave', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Caminata continua', 0, 1, null, 600, 30, '10 min', '30s', 'Respiracion controlada, RPE 4-5.');

  d := 'b10c0000-0000-4000-8000-000000004102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, reacond, 'Dia B - Tolerancia y control', 1);
  s := 'b10c0000-0000-4000-8000-000000004121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Preparacion', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Bici o eliptico suave', 0, 1, null, 360, 30, '6 min', '30s', 'RPE 3-4.'),
    (s, 'Dead bug', 1, 2, '6 c/lado', null, 45, '2x6 c/lado', '45s', 'Control lumbar.');
  s := 'b10c0000-0000-4000-8000-000000004122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Fuerza suave', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Step-up bajo', 0, 2, '8 c/lado', 75, '2x8 c/lado', '75s', 'Altura baja, control.'),
    (s, 'Peso muerto rumano liviano', 1, 2, '8-10', 75, '2x8-10', '75s', 'RPE 5-6.'),
    (s, 'Jalon con banda o polea liviana', 2, 2, '10-12', 60, '2x10-12', '60s', 'Sin dolor de hombro.'),
    (s, 'Pallof press', 3, 2, '8 c/lado', 45, '2x8 c/lado', '45s', 'Control.');
  s := 'b10c0000-0000-4000-8000-000000004123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Vuelta a la calma', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Respiracion y movilidad suave', 0, 1, null, 300, 30, '5 min', '30s', 'Cerrar con sensacion de energia, no agotamiento.');

  -- 5) Gluteos/Pierna 4 semanas
  insert into public.routines (
    id, trainer_id, name, description, duration_weeks, status,
    is_template, is_global, template_category, template_meta
  ) values (
    gluteos, blox_trainer, 'BLOX - Gluteos y Pierna 4 semanas',
    'Programa de 3 dias con foco en gluteos y tren inferior, manteniendo empuje/tiron minimo para equilibrio general.',
    4, 'active', true, true, 'Gluteos/Pierna',
    jsonb_build_object(
      'version','1.0',
      'reviewStatus','Base BLOX pendiente de revision profesional externa',
      'subtitle','3 dias por semana - 45 a 60 min - foco tren inferior',
      'objective','Desarrollar gluteos y piernas con volumen progresivo y balance minimo de torso.',
      'level','Principiante/intermedio con tecnica base',
      'frequency','3 dias/semana',
      'duration','4 semanas',
      'sessionDuration','45-60 min',
      'equipment','Gimnasio basico: hip thrust, polea/bandas, prensa, mancuernas.',
      'progression','Rangos de reps + RPE 7-8. Subir reps antes que carga. Semana 4 consolidar o descargar si hay fatiga alta.',
      'bestFor', jsonb_build_array('Clientes con objetivo estetico de tren inferior', 'PF que quiere una base editable sin sobredimensionar volumen', 'Disponibilidad de 3 dias'),
      'notFor', jsonb_build_array('Dolor de cadera/rodilla/lumbar sin evaluar', 'Atletas que necesitan rendimiento especifico', 'Personas que no recuperan entre sesiones de pierna'),
      'inside', jsonb_build_array('2 dias fuertes de tren inferior', '1 dia mixto con bombeo y torso minimo', 'Core y movilidad', 'Notas de tecnica y alternativas'),
      'coachChecks', jsonb_build_array('Revisar tolerancia de rodilla/cadera', 'Ajustar volumen de cuadriceps/isquios', 'No llevar todos los accesorios al fallo', 'Balancear con trabajo de torso segun necesidad')
    )
  );

  d := 'b10c0000-0000-4000-8000-000000005101';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, gluteos, 'Dia A - Gluteo dominante', 0);
  s := 'b10c0000-0000-4000-8000-000000005111';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Activacion', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Abduccion con banda', 0, 2, '15-20', 45, '2x15-20', '45s', 'Activar, no fatigar.'),
    (s, 'Puente de gluteos', 1, 2, '12', 45, '2x12', '45s', 'Pausa arriba.');
  s := 'b10c0000-0000-4000-8000-000000005112';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Hip thrust', 0, 4, '8-12', 150, '4x8-12', '150s', 'RPE 7-8. Pausa 1s arriba.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8-10"},{"reps":"9-11"},{"reps":"10-12"},{"reps":"8-10","isDeload":true}]}'::jsonb),
    (s, 'Peso muerto rumano', 1, 3, '8-10', 120, '3x8-10', '120s', 'Controlar bisagra, sentir isquios.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"8-9"},{"reps":"9-10"},{"reps":"8","isDeload":true}]}'::jsonb),
    (s, 'Remo sentado', 2, 2, '10-12', 75, '2x10-12', '75s', 'Torso minimo para balance.', null);
  s := 'b10c0000-0000-4000-8000-000000005113';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Accesorios', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Patada de gluteo en polea o banda', 0, 2, '12-15 c/lado', 60, '2x12-15 c/lado', '60s', 'Sin arquear lumbar.'),
    (s, 'Plancha lateral', 1, 2, null, 45, '2x30-45s c/lado', '45s', 'Control pelvis.');

  d := 'b10c0000-0000-4000-8000-000000005102';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, gluteos, 'Dia B - Cuadriceps y estabilidad', 1);
  s := 'b10c0000-0000-4000-8000-000000005121';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Entrada en calor', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Bici suave', 0, 1, null, 300, 30, '5 min', '30s', 'Preparar rodilla/cadera.'),
    (s, 'Sentadilla a banco liviana', 1, 2, '8', null, 45, '2x8', '45s', 'Patron tecnico.');
  s := 'b10c0000-0000-4000-8000-000000005122';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Principal', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Prensa o sentadilla goblet', 0, 4, '8-12', 150, '4x8-12', '150s', 'RPE 7-8. Rango tolerable.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8-10"},{"reps":"9-11"},{"reps":"10-12"},{"reps":"8-10","isDeload":true}]}'::jsonb),
    (s, 'Split squat o zancada atras', 1, 3, '8-10 c/lado', 120, '3x8-10 c/lado', '120s', 'Control de rodilla y pelvis.', '{"mode":"manual","target":"reps","weeks":[{"reps":"8"},{"reps":"8-9"},{"reps":"9-10"},{"reps":"8","isDeload":true}]}'::jsonb),
    (s, 'Press pecho mancuernas', 2, 2, '10-12', 75, '2x10-12', '75s', 'Torso minimo para balance.', null);
  s := 'b10c0000-0000-4000-8000-000000005123';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Accesorios', 2);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Extension de cuadriceps', 0, 2, '12-15', 60, '2x12-15', '60s', 'Controlar bajada.'),
    (s, 'Abduccion en maquina o banda', 1, 2, '15-20', 45, '2x15-20', '45s', 'Bombeo, sin dolor.');

  d := 'b10c0000-0000-4000-8000-000000005103';
  insert into public.routine_days (id, routine_id, name, order_index) values (d, gluteos, 'Dia C - Mixto y bombeo', 2);
  s := 'b10c0000-0000-4000-8000-000000005131';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Principal', 0);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, rest_seconds, sets_reps_text, rest_text, notes, progression)
  values
    (s, 'Hip thrust liviano o puente con pausa', 0, 3, '10-15', 90, '3x10-15', '90s', 'RPE 7. Pausa larga arriba.', '{"mode":"manual","target":"reps","weeks":[{"reps":"10-12"},{"reps":"12-13"},{"reps":"13-15"},{"reps":"10-12","isDeload":true}]}'::jsonb),
    (s, 'Curl femoral', 1, 3, '10-15', 75, '3x10-15', '75s', 'Pausa en flexion.', null),
    (s, 'Jalon al pecho', 2, 2, '10-12', 75, '2x10-12', '75s', 'Torso minimo para balance.', null);
  s := 'b10c0000-0000-4000-8000-000000005132';
  insert into public.routine_sections (id, day_id, name, order_index) values (s, d, 'Bombeo y core', 1);
  insert into public.routine_exercises (section_id, name, order_index, sets, reps, time_seconds, rest_seconds, sets_reps_text, rest_text, notes)
  values
    (s, 'Caminata lateral con banda', 0, 2, '12 pasos c/lado', null, 45, '2x12 pasos c/lado', '45s', 'Tension constante.'),
    (s, 'Kickback o pull-through', 1, 2, '12-15', null, 60, '2x12-15', '60s', 'Sin arquear lumbar.'),
    (s, 'Dead bug', 2, 2, '8 c/lado', null, 45, '2x8 c/lado', '45s', 'Control.'),
    (s, 'Caminata inclinada', 3, 1, null, 480, 30, '8 min', '30s', 'Cerrar suave.');
end $$;

drop policy if exists "routines_global_templates_select" on public.routines;
create policy "routines_global_templates_select" on public.routines
  for select
  using (is_template = true and is_global = true and status <> 'archived');

drop policy if exists "routine_days_global_templates_select" on public.routine_days;
create policy "routine_days_global_templates_select" on public.routine_days
  for select
  using (exists (
    select 1 from public.routines r
    where r.id = routine_days.routine_id
      and r.is_template = true
      and r.is_global = true
      and r.status <> 'archived'
  ));

drop policy if exists "routine_sections_global_templates_select" on public.routine_sections;
create policy "routine_sections_global_templates_select" on public.routine_sections
  for select
  using (exists (
    select 1
    from public.routine_days d
    join public.routines r on r.id = d.routine_id
    where d.id = routine_sections.day_id
      and r.is_template = true
      and r.is_global = true
      and r.status <> 'archived'
  ));

drop policy if exists "routine_exercises_global_templates_select" on public.routine_exercises;
create policy "routine_exercises_global_templates_select" on public.routine_exercises
  for select
  using (exists (
    select 1
    from public.routine_sections s
    join public.routine_days d on d.id = s.day_id
    join public.routines r on r.id = d.routine_id
    where s.id = routine_exercises.section_id
      and r.is_template = true
      and r.is_global = true
      and r.status <> 'archived'
  ));

notify pgrst, 'reload schema';
