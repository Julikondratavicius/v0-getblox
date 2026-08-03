-- BLOX Teams - Club Los Caranchos
-- Sesiones del lunes 03/08/2026, cargadas como rutina y como plantilla:
--   1. Lunes - Backs
--   2. Lunes - Forwards
--   3. Lunes - Backs - Tren superior y estabilidad
--
-- Fuentes:
--   - Caranchos Lunes BACKS 3-8.pdf
--   - Caranchos Lunes F.W. -3-8.pdf
--   - Caranchos Lunes BACKS tren sup+estabilidad pp 3-8.pdf
--
-- Convenciones del builder (lib/supabase/routinesRepo.ts):
--   - prescripciones variables: sets_reps_text; sets/reps quedan en null
--   - porcentajes: prefijo "% RM" en notes
--   - pausa de bloque: rest_seconds/rest_text repetidos en cada ejercicio
--   - no usar la letra "x" en sets_reps_text: el deserializador la interpreta
--     como separador de series por repeticiones
--
-- Idempotencia: reemplaza rutina y plantilla con el mismo nombre solamente si
-- la rutina no tiene atletas asignados. No asigna las rutinas a ningún atleta.
-- Ejecutar en el SQL Editor del proyecto de producción de Supabase.

DO $$
DECLARE
  v_club_id    uuid;
  v_trainer_id uuid;
  v_routine_id uuid;
  v_main_id    uuid;
  v_day_id     uuid;
  v_sec_id     uuid;
  v_is_tpl     boolean;
  v_name       text;
BEGIN
  SELECT id INTO v_club_id
  FROM public.clubs
  WHERE slug IN ('clubloscaranchos', 'loscaranchos')
  ORDER BY CASE slug WHEN 'clubloscaranchos' THEN 0 ELSE 1 END
  LIMIT 1;

  IF v_club_id IS NULL THEN
    RAISE EXCEPTION 'No se encontró el club Los Caranchos. Slugs existentes: %',
      (SELECT string_agg(slug, ', ' ORDER BY slug) FROM public.clubs);
  END IF;

  SELECT wm.user_id INTO v_trainer_id
  FROM public.workspace_memberships wm
  JOIN public.trainers t ON t.id = wm.user_id
  WHERE wm.workspace_type = 'club'
    AND wm.workspace_id = v_club_id
  ORDER BY CASE wm.role
             WHEN 'club_admin' THEN 0
             WHEN 'head_coach' THEN 1
             WHEN 'strength_coach' THEN 2
             ELSE 3
           END,
           wm.joined_at ASC
  LIMIT 1;

  IF v_trainer_id IS NULL THEN
    SELECT id INTO v_trainer_id
    FROM public.trainers
    WHERE is_superadmin = true
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_trainer_id IS NULL THEN
    RAISE EXCEPTION 'No hay trainer vinculado al club ni superadmin.';
  END IF;

  -- ========================================================================
  -- 1. LUNES - BACKS
  -- ========================================================================
  v_name := 'Lunes - Backs - 03/08';

  IF EXISTS (
    SELECT 1
    FROM public.routine_assignments ra
    JOIN public.routines r ON r.id = ra.routine_id
    WHERE r.club_id = v_club_id
      AND r.name = v_name
      AND ra.unassigned_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Ya existe "%" con atletas asignados. Archivala o renombrala antes de reejecutar.', v_name;
  END IF;

  DELETE FROM public.routines
  WHERE club_id = v_club_id AND name = v_name;

  v_main_id := NULL;
  FOREACH v_is_tpl IN ARRAY ARRAY[false, true]
  LOOP
    INSERT INTO public.routines (
      trainer_id, club_id, name, description, duration_weeks,
      start_date, status, is_template, template_category
    ) VALUES (
      v_trainer_id,
      v_club_id,
      v_name,
      'Sesión de lunes para backs: isométrico, DLO, bloque principal, tren superior, premio opcional y cancha.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE DATE '2026-08-03' END,
      'active',
      v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Potencia' ELSE NULL END
    ) RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN v_main_id := v_routine_id; END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Lunes - Backs', 0)
    RETURNING id INTO v_day_id;

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Isométrico', 0, 'warmup', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Estocada con tracción de disco', 0, NULL, NULL, NULL, NULL, NULL,
       '3 rep de 4 seg c/l', NULL, '1 serie - muy fuerte', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'DLO', 1, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Arranque', 0, NULL, NULL, NULL, NULL, 60,
       '4-4-4 rep', '60s', '60% RM', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal - BJ1', 2, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral bien activa', 0, NULL, NULL, NULL, NULL, 120,
       '10-10-10-10 seg', '120s', '', NULL),
      (v_sec_id, 'Peso muerto', 1, NULL, NULL, NULL, NULL, 120,
       '3-3-3 rep', '120s', '80% RM', NULL),
      (v_sec_id, 'Salto hacia adelante 1 a 1 pp', 2, NULL, NULL, NULL, NULL, 120,
       '3-3-3 rep c/pp', '120s', '30 seg antes del siguiente ejercicio', NULL),
      (v_sec_id, 'Salto con peso', 3, NULL, NULL, NULL, NULL, 120,
       '4-4-4 rep', '120s', '25% del peso corporal - 30 seg antes del siguiente ejercicio', NULL),
      (v_sec_id, 'Wall drill', 4, NULL, NULL, NULL, NULL, 120,
       '5-5-5 rep c/pp', '120s', '', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Tren superior - BJ2', 3, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco plano', 0, NULL, NULL, NULL, NULL, 120,
       '3-3-3 rep', '120s', '80% RM', NULL),
      (v_sec_id, 'Extensiones con barra rápidas', 1, NULL, NULL, NULL, NULL, 120,
       '6-6-6 rep', '120s', 'Ejecución rápida', NULL),
      (v_sec_id, 'Sentadilla búlgara 1 pp + salto', 2, NULL, NULL, NULL, NULL, 120,
       '3-3-3 rep c/pp', '120s', 'Sin peso - bajar en 3 seg y saltar', NULL),
      (v_sec_id, 'Remo renegado explosivo', 3, NULL, NULL, NULL, NULL, 120,
       '5-5-5 rep c/bb', '120s', 'Explosivo', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Premio opcional', 4, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Bíceps', 0, NULL, NULL, NULL, NULL, NULL, '10-10 rep', NULL, 'Opcional - 2 series', NULL),
      (v_sec_id, 'Estocada con rotación de disco', 1, NULL, NULL, NULL, NULL, NULL, '6-6 rep c/l', NULL, 'Opcional - 2 series', NULL),
      (v_sec_id, 'Tríceps', 2, NULL, NULL, NULL, NULL, NULL, '10-10 rep', NULL, 'Opcional - 2 series', NULL),
      (v_sec_id, 'Hombros + cuello con banda', 3, NULL, NULL, NULL, NULL, NULL, '10-10 rep', NULL, 'Opcional - 2 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Cancha', 5, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Escalera de coordinación + pelota', 0, NULL, NULL, NULL, NULL, NULL,
       '3 vueltas', NULL, 'Los 3 del fondo: recepción de patada', NULL),
      (v_sec_id, 'Cuadrado de coordinación + pelota', 1, NULL, NULL, NULL, NULL, NULL,
       '3 vueltas', NULL, 'Centro, apertura y medio', NULL),
      (v_sec_id, 'Test de press de banco', 2, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Solo quienes todavía no lo testearon', NULL);
  END LOOP;

  UPDATE public.routines SET has_template = true WHERE id = v_main_id;

  -- ========================================================================
  -- 2. LUNES - FORWARDS
  -- ========================================================================
  v_name := 'Lunes - Forwards - 03/08';

  IF EXISTS (
    SELECT 1
    FROM public.routine_assignments ra
    JOIN public.routines r ON r.id = ra.routine_id
    WHERE r.club_id = v_club_id
      AND r.name = v_name
      AND ra.unassigned_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Ya existe "%" con atletas asignados. Archivala o renombrala antes de reejecutar.', v_name;
  END IF;

  DELETE FROM public.routines
  WHERE club_id = v_club_id AND name = v_name;

  v_main_id := NULL;
  FOREACH v_is_tpl IN ARRAY ARRAY[false, true]
  LOOP
    INSERT INTO public.routines (
      trainer_id, club_id, name, description, duration_weeks,
      start_date, status, is_template, template_category
    ) VALUES (
      v_trainer_id,
      v_club_id,
      v_name,
      'Sesión de lunes para forwards, con variantes para 1ª/2ª línea y 3ª línea/centros.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE DATE '2026-08-03' END,
      'active',
      v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Fuerza' ELSE NULL END
    ) RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN v_main_id := v_routine_id; END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Lunes - Forwards', 0)
    RETURNING id INTO v_day_id;

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Movilidad y activación', 0, 'warmup', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Movilidad de isquiotibiales en decúbito', 0, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Sostener el pie detrás de la rodilla - tobillo en dorsiflexión', NULL),
      (v_sec_id, 'Extensión con rolo', 1, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Alejar el rolo del cuerpo lo más lejos posible', NULL),
      (v_sec_id, 'Rodillas al pecho con respiración', 2, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Sostener y soltar suavemente la respiración', NULL),
      (v_sec_id, 'Movilidad de aductores', 3, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Bajar con cuidado soltando el aire',
       'https://youtube.com/shorts/MrFTPqDEcKY?si=CE3s-kwEuVEnAnP1'),
      (v_sec_id, 'Puente de glúteos', 4, NULL, NULL, NULL, NULL, NULL,
       '12-12-12 rep', NULL, '', NULL),
      (v_sec_id, 'Plancha isométrica con apoyo', 5, NULL, NULL, NULL, NULL, NULL,
       '5 rep de 6 seg - 3 series', NULL, '', NULL),
      (v_sec_id, 'Arrastre de trineo unilateral', 6, NULL, NULL, NULL, NULL, NULL,
       '6-6-6 rep c/l', NULL, '', NULL),
      (v_sec_id, 'Caminata con carga', 7, NULL, NULL, NULL, NULL, NULL,
       '20-20-20 pasos c/pp', NULL, '', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Isométrico', 1, 'warmup', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Tracción de barra trabada en ruck', 0, NULL, NULL, NULL, NULL, NULL,
       '3 rep de 4 seg', NULL, '1 serie - posición de peso muerto - bien intenso', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'DLO', 2, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Arranque', 0, NULL, NULL, NULL, NULL, 60,
       '3-3-3 rep', '60s', '70% RM - el bloque del PDF indica 4 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal - 1ª y 2ª líneas', 3, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral bien activa', 0, NULL, NULL, NULL, NULL, 300, '10-10-10 seg', '300s', '', NULL),
      (v_sec_id, 'Peso muerto', 1, NULL, NULL, NULL, NULL, 300, '3-3-3 rep', '300s', '80% RM', NULL),
      (v_sec_id, 'Remo renegado rápido', 2, NULL, NULL, NULL, NULL, 300, '6-6-6 rep', '300s', 'Rápido', NULL),
      (v_sec_id, 'Sentadilla búlgara Zercher', 3, NULL, NULL, NULL, NULL, 300, '3-3-3 rep c/pp', '300s', '', NULL),
      (v_sec_id, 'Movilidad de cadera en 4 patas', 4, NULL, NULL, NULL, NULL, 300, '4-4-4 rep c/pp', '300s', '', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal - 3ª línea y centros', 4, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral bien activa', 0, NULL, NULL, NULL, NULL, 300, '10-10-10 seg', '300s', '', NULL),
      (v_sec_id, 'Peso muerto', 1, NULL, NULL, NULL, NULL, 300, '4-4-4 rep', '300s', '80% RM', NULL),
      (v_sec_id, 'Salto tijeras con peso', 2, NULL, NULL, NULL, NULL, 300, '3-3-3 rep c/pp', '300s', '', NULL),
      (v_sec_id, 'Wall drill', 3, NULL, NULL, NULL, NULL, 300, '5-5-5 rep c/pp', '300s', '', NULL),
      (v_sec_id, 'Movilidad de tobillo', 4, NULL, NULL, NULL, NULL, 300, '5-5-5 rep c/pp', '300s', '', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Auxiliar - 1ª y 2ª líneas', 5, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco plano', 0, NULL, NULL, NULL, NULL, 180, '3-3-3 rep', '180s', '80% RM', NULL),
      (v_sec_id, 'Extensiones con barra y chaleco', 1, NULL, NULL, NULL, NULL, 180, '4-4-4-4 rep', '180s', '', NULL),
      (v_sec_id, 'Empuje isométrico con barra', 2, NULL, NULL, NULL, NULL, 180, '5-5-5 seg', '180s', '', NULL),
      (v_sec_id, 'Empuje de trineo + levantarse y correr 3 pasos', 3, NULL, NULL, NULL, NULL, 180, '2-2-2 rep', '180s', 'Empuje horizontal', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Auxiliar - 3ª línea y centros', 6, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco plano', 0, NULL, NULL, NULL, NULL, 180, '2-2-2 rep', '180s', '90% RM', NULL),
      (v_sec_id, 'Sentadilla búlgara', 1, NULL, NULL, NULL, NULL, 180, '5-5-5 rep c/pp', '180s', '', NULL),
      (v_sec_id, 'Remo renegado rápido + rotación', 2, NULL, NULL, NULL, NULL, 180, '8-8-8 rep', '180s', 'Rápido', NULL),
      (v_sec_id, 'Rotación con disco', 3, NULL, NULL, NULL, NULL, 180, '8-8-8 rep c/l', '180s', '', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Premio opcional', 7, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Bíceps', 0, NULL, NULL, NULL, NULL, NULL, '8-8-8 rep', NULL, 'Solo si hay tiempo', NULL),
      (v_sec_id, 'Rotación externa de hombros', 1, NULL, NULL, NULL, NULL, NULL, '8-8-8 rep', NULL, 'Solo si hay tiempo', NULL),
      (v_sec_id, 'Tríceps', 2, NULL, NULL, NULL, NULL, NULL, '8-8-8 rep', NULL, 'Solo si hay tiempo', NULL),
      (v_sec_id, 'Hombros + cuello con bandas', 3, NULL, NULL, NULL, NULL, NULL, '8-8-8 rep', NULL, 'Solo si hay tiempo', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Cancha', 8, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Escalera de coordinación', 0, NULL, NULL, NULL, NULL, NULL,
       '3 vueltas', NULL, '', NULL);
  END LOOP;

  UPDATE public.routines SET has_template = true WHERE id = v_main_id;

  -- ========================================================================
  -- 3. LUNES - BACKS - TREN SUPERIOR Y ESTABILIDAD
  -- ========================================================================
  v_name := 'Lunes - Backs - Tren superior y estabilidad - 03/08';

  IF EXISTS (
    SELECT 1
    FROM public.routine_assignments ra
    JOIN public.routines r ON r.id = ra.routine_id
    WHERE r.club_id = v_club_id
      AND r.name = v_name
      AND ra.unassigned_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Ya existe "%" con atletas asignados. Archivala o renombrala antes de reejecutar.', v_name;
  END IF;

  DELETE FROM public.routines
  WHERE club_id = v_club_id AND name = v_name;

  v_main_id := NULL;
  FOREACH v_is_tpl IN ARRAY ARRAY[false, true]
  LOOP
    INSERT INTO public.routines (
      trainer_id, club_id, name, description, duration_weeks,
      start_date, status, is_template, template_category
    ) VALUES (
      v_trainer_id,
      v_club_id,
      v_name,
      'Sesión de lunes para backs enfocada en tren superior, estabilidad, compensadores y cancha.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE DATE '2026-08-03' END,
      'active',
      v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Fuerza' ELSE NULL END
    ) RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN v_main_id := v_routine_id; END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Lunes - Backs - Tren superior y estabilidad', 0)
    RETURNING id INTO v_day_id;

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Movilidad y estabilidad', 0, 'warmup', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Movilidad de cadera en cuadrupedia', 0, NULL, NULL, NULL, NULL, NULL, '8 rep', NULL, '1 serie - secuencia visual del PDF', NULL),
      (v_sec_id, 'Movilidad de aductores en cuadrupedia', 1, NULL, NULL, NULL, NULL, NULL, '5-5 rep', NULL, '2 series - secuencia visual del PDF', NULL),
      (v_sec_id, 'Rotación torácica en cuadrupedia', 2, NULL, NULL, NULL, NULL, NULL, '6-6 rep c/l', NULL, '2 series - secuencia visual del PDF', NULL),
      (v_sec_id, 'Movilidad activa de isquiotibiales', 3, NULL, NULL, NULL, NULL, NULL, '5-5 rep c/l', NULL, '2 series - secuencia visual del PDF', NULL),
      (v_sec_id, 'Movilidad de tobillo', 4, NULL, NULL, NULL, NULL, NULL, '6-6 rep c/l', NULL, '2 series - secuencia visual del PDF', NULL),
      (v_sec_id, 'Rotación lumbar en decúbito', 5, NULL, NULL, NULL, NULL, NULL, '5-5 rep c/l', NULL, '2 series - secuencia visual del PDF', NULL),
      (v_sec_id, 'Puente de glúteos', 6, NULL, NULL, NULL, NULL, NULL, '12 rep', NULL, '', NULL),
      (v_sec_id, 'Estabilidad de hombro en plancha', 7, NULL, NULL, NULL, NULL, NULL, '5 rep de 5 seg - 2 series', NULL, 'Secuencia visual del PDF', NULL),
      (v_sec_id, 'Arrastre de trineo unilateral', 8, NULL, NULL, NULL, NULL, NULL, '5-5 rep c/l', NULL, '2 series - secuencia visual del PDF', NULL),
      (v_sec_id, 'Caminata con carga', 9, NULL, NULL, NULL, NULL, NULL, '15-15 pasos c/pp', NULL, '2 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Isométrico', 1, 'warmup', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Estocada con empuje de barra en ruck', 0, NULL, NULL, NULL, NULL, NULL,
       '15 seg c/l', NULL, '1 serie', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'DLO', 2, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Arranque', 0, NULL, NULL, NULL, NULL, 60,
       '5-5-5 rep', '60s', '50% RM', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal - BJ1 - Dinamómetro manual', 3, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco', 0, NULL, NULL, NULL, NULL, 120, '3-3-3 rep', '120s', '80% RM', NULL),
      (v_sec_id, 'Empujes de barra sobre banco', 1, NULL, NULL, NULL, NULL, 120, '5-5-5 rep', '120s', '', NULL),
      (v_sec_id, 'Estocada isométrica con tracción de disco', 2, NULL, NULL, NULL, NULL, 120,
       '15-15-15-15 seg c/l', '120s', 'El PDF indica 3 series en el bloque y 4 tramos en la prescripción', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Compensador', 4, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Dominadas', 0, NULL, NULL, NULL, NULL, 120, '5-5-5 rep', '120s', '', NULL),
      (v_sec_id, 'Sentadilla búlgara 1 pp', 1, NULL, NULL, NULL, NULL, 120, '5-5-5 rep c/pp', '120s', '', NULL),
      (v_sec_id, 'Press de hombros con mancuernas', 2, NULL, NULL, NULL, NULL, 120, '6-6-6 rep', '120s', '', NULL),
      (v_sec_id, 'RDL con mancuernas o disco + remo', 3, NULL, NULL, NULL, NULL, 120, '5-5-5 rep c/pp', '120s', '', NULL),
      (v_sec_id, 'Rotación con disco', 4, NULL, NULL, NULL, NULL, 120, '8-8-8 rep c/l', '120s', '', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Hombros', 5, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Rotación externa', 0, NULL, NULL, NULL, NULL, NULL, '10-10-10 rep', NULL, '3 series', NULL),
      (v_sec_id, 'Vuelos laterales', 1, NULL, NULL, NULL, NULL, NULL, '8-8-8 rep', NULL, '3 series', NULL),
      (v_sec_id, 'Bíceps', 2, NULL, NULL, NULL, NULL, NULL, '10-10-10 rep', NULL, '3 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Cancha', 6, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Intermitente - quienes recuperan', 0, NULL, NULL, NULL, NULL, 90,
       '3 series de 4 min - 15 seg trabajo / 15 seg pausa', '90s', '', NULL),
      (v_sec_id, 'Tocata - quienes no juegan', 1, NULL, NULL, NULL, NULL, 120,
       '3 series de 3 min - 10 seg trabajo / 20 seg pausa', '120s', '130% - tocata al final', NULL);
  END LOOP;

  UPDATE public.routines SET has_template = true WHERE id = v_main_id;

  RAISE NOTICE 'OK - 3 sesiones del lunes creadas como rutina y plantilla para Los Caranchos. trainer_id=%', v_trainer_id;
END $$;

NOTIFY pgrst, 'reload schema';
