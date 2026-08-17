-- BLOX Teams - Club Los Caranchos
-- Sesiones del lunes 17/08/2026, cargadas como rutina y como plantilla:
--   1. Lunes - Tres cuartos
--   2. Lunes - Forwards
--
-- Fuentes:
--   - Caranchos Lunes BACKS 17-8.pdf (encabezado interno: 3/4)
--   - Caranchos Lunes F.W. 17-8.pdf
--
-- Las imágenes del PDF no se guardan. Se conservan los ejercicios que
-- representan, sus consignas, series, repeticiones, porcentajes y pausas.
-- No se cargan links de video.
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
  -- 1. LUNES - TRES CUARTOS
  -- ========================================================================
  v_name := 'Lunes - Tres cuartos - 17/08';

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
      'Sesión del lunes para tres cuartos: isométrico, DLO, bloque principal, tren superior, premio opcional y cancha.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE DATE '2026-08-17' END,
      'active',
      v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Potencia' ELSE NULL END
    ) RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN v_main_id := v_routine_id; END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Lunes - Tres cuartos', 0)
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
      (v_sec_id, 'Cargadas', 0, NULL, NULL, NULL, NULL, 60,
       '3-3-3-3 rep', '60s', '60% RM - 4 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal - BJ1', 2, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral bien activa', 0, NULL, NULL, NULL, NULL, 120,
       '10-10-10-10 seg', '120s', '3 series del bloque', NULL),
      (v_sec_id, 'Peso muerto', 1, NULL, NULL, NULL, NULL, 120,
       '4-4-4-4 rep', '120s', '70% RM - 3 series del bloque', NULL),
      (v_sec_id, 'Salto hacia adelante 1 a 1 pp', 2, NULL, NULL, NULL, NULL, 120,
       '3-3-3-3 rep c/pp', '120s', '30 seg antes del siguiente ejercicio - 3 series del bloque', NULL),
      (v_sec_id, 'Salto con peso', 3, NULL, NULL, NULL, NULL, 120,
       '4-4-4-4 rep', '120s', '20% del peso corporal - 30 seg antes del siguiente ejercicio - 3 series del bloque', NULL),
      (v_sec_id, 'Wall drill', 4, NULL, NULL, NULL, NULL, 120,
       '5-5-5-5 rep c/pp', '120s', '30 seg antes del ejercicio - 3 series del bloque', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Tren superior - BJ2', 3, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco plano', 0, NULL, NULL, NULL, NULL, 120,
       '4-4-4-4 rep', '120s', '80% RM - 4 series', NULL),
      (v_sec_id, 'Extensiones con barra rápidas', 1, NULL, NULL, NULL, NULL, 120,
       '5-5-5-5 rep', '120s', 'Ejecución rápida - 4 series', NULL),
      (v_sec_id, 'Sentadilla búlgara 1 pp + salto', 2, NULL, NULL, NULL, NULL, 120,
       '3-3-3-3 rep c/pp', '120s', 'Sin peso - bajar en 3 seg y saltar - 4 series', NULL),
      (v_sec_id, 'Remo renegado explosivo', 3, NULL, NULL, NULL, NULL, 120,
       '5-5-5-5 rep c/bb', '120s', 'Explosivo - 4 series', NULL);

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
       '3 vueltas', NULL, '', NULL);
  END LOOP;

  UPDATE public.routines SET has_template = true WHERE id = v_main_id;

  -- ========================================================================
  -- 2. LUNES - FORWARDS
  -- ========================================================================
  v_name := 'Lunes - Forwards - 17/08';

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
      'Sesión del lunes para forwards, con variantes para primera/segunda línea y tercera línea/centros.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE DATE '2026-08-17' END,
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
       'Según indicación del PF', NULL, 'Sostener el pie por detrás de la rodilla - tobillo en dorsiflexión', NULL),
      (v_sec_id, 'Extensión con rolo', 1, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Extenderse bien y alejar el rolo del cuerpo lo más lejos posible', NULL),
      (v_sec_id, 'Rodillas al pecho con respiración', 2, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Sostener y soltar suavemente la respiración', NULL),
      (v_sec_id, 'Movilidad de aductores', 3, NULL, NULL, NULL, NULL, NULL,
       'Según indicación del PF', NULL, 'Bajar con cuidado soltando el aire', NULL),
      (v_sec_id, 'Puente de glúteos', 4, NULL, NULL, NULL, NULL, NULL,
       '12-12-12 rep', NULL, '3 series', NULL),
      (v_sec_id, 'Plancha isométrica con apoyo', 5, NULL, NULL, NULL, NULL, NULL,
       '3 rep de 10 seg - 3 series', NULL, '', NULL),
      (v_sec_id, 'Arrastre de trineo unilateral', 6, NULL, NULL, NULL, NULL, NULL,
       '6-6-6 rep c/l', NULL, '3 series', NULL),
      (v_sec_id, 'Caminata con carga', 7, NULL, NULL, NULL, NULL, NULL,
       '20-20-20 pasos c/pp', NULL, '3 series', NULL);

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
       '2-2-2-2 rep', '60s', '70% RM - 4 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal - Primera y segunda líneas', 3, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral bien activa', 0, NULL, NULL, NULL, NULL, 300,
       '10-10-10-10 seg', '300s', '4 series del bloque', NULL),
      (v_sec_id, 'Peso muerto', 1, NULL, NULL, NULL, NULL, 300,
       '2-2-2-2 rep', '300s', '80% RM - 4 series', NULL),
      (v_sec_id, 'Remo renegado rápido', 2, NULL, NULL, NULL, NULL, 300,
       '6-6-6-6 rep', '300s', 'Rápido - 4 series', NULL),
      (v_sec_id, 'Sentadilla búlgara Zercher', 3, NULL, NULL, NULL, NULL, 300,
       '3-3-3-3 rep c/pp', '300s', '4 series', NULL),
      (v_sec_id, 'Movilidad de cadera en 4 patas', 4, NULL, NULL, NULL, NULL, 300,
       '4-4-4-4 rep c/pp', '300s', '4 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal - Tercera línea y centros', 4, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral bien activa', 0, NULL, NULL, NULL, NULL, 300,
       '10-10-10-10 seg', '300s', '4 series del bloque', NULL),
      (v_sec_id, 'Peso muerto', 1, NULL, NULL, NULL, NULL, 300,
       '2-2-2-2 rep', '300s', '80% RM - 4 series', NULL),
      (v_sec_id, 'Salto tijeras con peso', 2, NULL, NULL, NULL, NULL, 300,
       '3-3-3-3 rep c/pp', '300s', '4 series', NULL),
      (v_sec_id, 'Wall drill', 3, NULL, NULL, NULL, NULL, 300,
       '5-5-5-5 rep c/pp', '300s', '4 series', NULL),
      (v_sec_id, 'Movilidad de tobillo', 4, NULL, NULL, NULL, NULL, 300,
       '5-5-5-5 rep c/pp', '300s', '4 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Auxiliar - Primera y segunda líneas', 5, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco plano', 0, NULL, NULL, NULL, NULL, 180,
       '3-3 rep al 80% - 2-2 rep al 90%', '180s', '4 series', NULL),
      (v_sec_id, 'Extensiones con barra y chaleco', 1, NULL, NULL, NULL, NULL, 180,
       '4-4-4-4 rep', '180s', '4 series', NULL),
      (v_sec_id, 'Empuje isométrico con barra', 2, NULL, NULL, NULL, NULL, 180,
       '5-5-5-5 seg', '180s', '4 series', NULL),
      (v_sec_id, 'Empuje de trineo + levantarse y correr 3 pasos', 3, NULL, NULL, NULL, NULL, 180,
       '2-2-2-2 rep', '180s', 'Empuje horizontal - 4 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Auxiliar - Tercera línea y centros', 6, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco plano', 0, NULL, NULL, NULL, NULL, 180,
       '2-2-2-2 rep', '180s', '80% RM - 4 series', NULL),
      (v_sec_id, 'Sentadilla búlgara', 1, NULL, NULL, NULL, NULL, 180,
       '3-3-3-3 rep c/pp', '180s', '4 series', NULL),
      (v_sec_id, 'Remo renegado rápido + rotación', 2, NULL, NULL, NULL, NULL, 180,
       '6-6-6-6 rep', '180s', 'Rápido - 4 series', NULL),
      (v_sec_id, 'Rotación con disco', 3, NULL, NULL, NULL, NULL, 180,
       '8-8-8-8 rep c/l', '180s', '4 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Premio opcional para todos', 7, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Bíceps', 0, NULL, NULL, NULL, NULL, NULL, '8-8 rep', NULL, 'Solo si hay tiempo - 2 series', NULL),
      (v_sec_id, 'Rotación externa de hombros', 1, NULL, NULL, NULL, NULL, NULL, '8-8 rep', NULL, 'Solo si hay tiempo - 2 series', NULL),
      (v_sec_id, 'Tríceps', 2, NULL, NULL, NULL, NULL, NULL, '8-8 rep', NULL, 'Solo si hay tiempo - 2 series', NULL),
      (v_sec_id, 'Hombros + cuello con bandas', 3, NULL, NULL, NULL, NULL, NULL, '8-8 rep', NULL, 'Solo si hay tiempo - 2 series', NULL);

    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Cancha', 8, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Escalera de coordinación', 0, NULL, NULL, NULL, NULL, NULL,
       '5 vueltas', NULL, '', NULL);
  END LOOP;

  UPDATE public.routines SET has_template = true WHERE id = v_main_id;

  RAISE NOTICE 'OK - Rutinas y plantillas del lunes 17/08 creadas para tres cuartos y forwards.';
END $$;

NOTIFY pgrst, 'reload schema';
