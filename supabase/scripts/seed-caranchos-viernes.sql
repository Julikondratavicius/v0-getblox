-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams · Club Los Caranchos — las dos sesiones del viernes
--
--   1. "¿No jugás? · Hacé esta rutina"        (PDF "VIERNES NO JUEGAN 31-7")
--   2. "¿Jugás el sábado? · Hacé esta rutina" (PDF "VIERNES D-1 ... ACTIVAR (1)")
--
-- Los nombres se diferencian en la PRIMERA palabra a propósito: son los dos
-- links que se mandan al mismo grupo de WhatsApp y tienen que distinguirse de
-- un vistazo. El nombre es lo que ve el atleta en la preview del link.
--
-- Cada una se crea DOS veces: como rutina y como plantilla del club.
--
-- ⚠ La #2 REEMPLAZA a la rutina "Activación D-1" que se cargó antes: el PDF (1)
--   es una revisión con otros números (arranque 40%→50%, swing 4→5 rep,
--   compensador x2→x3 series con sus reps ajustadas). Por eso el borrado
--   contempla el nombre viejo además del nuevo.
--
-- Convenciones (mismas que los seeds anteriores de Caranchos):
--   · texto libre → sets_reps_text, sets/reps en null
--   · modo tiempo → time_seconds + sets
--   · %RM → prefijo "X% RM" en notes; si hay más texto, separarlo con "·"
--     (cleanNote se come todo lo que sigue al %RM hasta el primer "·")
--   · pausa de bloque → rest_seconds repetido en cada ejercicio
--   · segundos con comilla doble (") — nunca ''
--
--   ⚠ El texto libre NUNCA puede contener "x": deserializeExercise la usa como
--     separador de series×reps. Por eso las isometrías van "10-10-10 seg" (no
--     "10\"+10\""), el correr va "6-6-6 rep" (no "3 x 6") y se escribe "soltar"
--     en vez de "exhalar". La notación de guiones además deja que seriesCount
--     cuente bien las series.
--
-- Correr en el SQL Editor de Supabase. Idempotente. Aborta si alguna de las
-- rutinas ya tiene atletas asignados, para no borrarles nada de encima.
-- NO asigna a nadie: la asignación se hace desde el panel.
-- ═══════════════════════════════════════════════════════════════════════════


-- ╔═════════════════════════════════════════════════════════════════════════╗
-- ║ 1 · VIERNES PARA LOS QUE NO JUEGAN                                      ║
-- ╚═════════════════════════════════════════════════════════════════════════╝

DO $$
DECLARE
  v_club_id uuid; v_trainer_id uuid; v_routine_id uuid;
  v_day_id uuid; v_sec_id uuid; v_is_tpl boolean; v_main_id uuid;
  v_name text := '¿No jugás? · Hacé esta rutina';
  -- Nombres con los que pudo haberse cargado antes: se limpian para no dejar
  -- duplicados de la misma sesión conviviendo en la lista del club.
  v_old  text[] := ARRAY['Viernes para los que no juegan'];
BEGIN
  SELECT id INTO v_club_id FROM public.clubs
  WHERE slug IN ('clubloscaranchos', 'loscaranchos')
  ORDER BY CASE slug WHEN 'clubloscaranchos' THEN 0 ELSE 1 END LIMIT 1;

  IF v_club_id IS NULL THEN
    RAISE EXCEPTION 'No encontré el club. Slugs existentes: %',
      (SELECT string_agg(slug, ', ' ORDER BY slug) FROM public.clubs);
  END IF;

  SELECT wm.user_id INTO v_trainer_id
  FROM public.workspace_memberships wm
  JOIN public.trainers t ON t.id = wm.user_id
  WHERE wm.workspace_type = 'club' AND wm.workspace_id = v_club_id
  ORDER BY CASE wm.role WHEN 'club_admin' THEN 0 WHEN 'head_coach' THEN 1
                        WHEN 'strength_coach' THEN 2 ELSE 3 END, wm.joined_at ASC
  LIMIT 1;

  IF v_trainer_id IS NULL THEN
    SELECT id INTO v_trainer_id FROM public.trainers WHERE is_superadmin = true ORDER BY created_at ASC LIMIT 1;
  END IF;
  IF v_trainer_id IS NULL THEN
    RAISE EXCEPTION 'No hay trainer vinculado al club ni superadmin.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.routine_assignments ra
    JOIN public.routines r ON r.id = ra.routine_id
    WHERE r.club_id = v_club_id AND (r.name = v_name OR r.name = ANY(v_old)) AND ra.unassigned_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Ya existe "%" (o un nombre anterior) con atletas asignados. Archivala antes de re-correr.', v_name;
  END IF;

  DELETE FROM public.routines WHERE club_id = v_club_id AND (name = v_name OR name = ANY(v_old));

  FOREACH v_is_tpl IN ARRAY ARRAY[false, true]
  LOOP
    INSERT INTO public.routines (
      trainer_id, club_id, name, description, duration_weeks,
      start_date, status, is_template, template_category
    ) VALUES (
      v_trainer_id, v_club_id, v_name,
      'Sesión completa de viernes para los que no tienen partido. Conectores, balística, DLO, principal, compensador, trabajo en cancha y auxiliar.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE CURRENT_DATE END,
      'active', v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Viernes' ELSE NULL END
    ) RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN v_main_id := v_routine_id; END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Viernes · sin partido', 0)
    RETURNING id INTO v_day_id;

    -- ═══ 1. CORRECTIVOS ════════════════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Correctivos', 0, 'warmup', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Movilidad', 0, 2, NULL, NULL, NULL, NULL, '2', NULL, '', NULL);

    -- ═══ 2. CONECTORES · x4 series ═════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Conectores', 1, 'accessory', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha frontal', 0, 4, NULL, NULL, 20, NULL, NULL, NULL, '', NULL),
      (v_sec_id, 'Plancha lateral', 1, 4, NULL, NULL, 20, NULL, NULL, NULL, 'c/lado', NULL),
      (v_sec_id, 'Lumbar (banco)',  2, 4, NULL, NULL, 20, NULL, NULL, NULL, '', NULL),
      (v_sec_id, 'Estocada isométrica con disco sobre cabeza', 3, NULL, NULL, NULL, NULL, NULL,
        '30 seg isométrico — disco 5 kg sobre cabeza, despegando talones', NULL, 'Al final, solo 1 vez', NULL);

    -- ═══ 3. BALÍSTICA · x3 series · pausa 30 seg ═══════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Balística', 2, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Caída desde extensión a 1 pp', 0, NULL, NULL, NULL, NULL, 30, '3-3-3 rep c/pp', '30s', '', NULL),
      (v_sec_id, 'Caída desde extensión a 1 pp + rotación 90°', 1, NULL, NULL, NULL, NULL, 30, '3-3-3 rep c/pp', '30s', '', NULL),
      (v_sec_id, 'Rotación con cubierta', 2, NULL, NULL, NULL, NULL, 30, '5-5-5 rep c/l', '30s', '',
        'https://youtube.com/shorts/rhE_zg2kmLM');

    -- ═══ 4. DLO · x4 series · macropausa 2 min ═════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'DLO', 3, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Arranque de potencia', 0, NULL, NULL, NULL, NULL, 120, '4-4-4-4 rep', '120s', '70% RM', NULL);

    -- ═══ 5. PRINCIPAL · x4 series · macropausa 2 min ═══════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal', 4, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha frontal', 0, NULL, NULL, NULL, NULL, 120, '10-10-10-10 seg', '120s', 'Muy importante', NULL),
      (v_sec_id, 'Peso muerto',     1, NULL, NULL, NULL, NULL, 120, '5-5-5-5 rep',     '120s', '70% RM', NULL),
      (v_sec_id, 'Press de hombros militar adelante', 2, NULL, NULL, NULL, NULL, 120, '5-5-5-5 rep', '120s',
        '30% RM · del press de pecho', NULL);

    -- ═══ 6. COMPENSADOR · x4 series · pausa 1 min ══════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Compensador', 5, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral',                       0, NULL, NULL, NULL, NULL, 60, '10-10-10-10 seg', '60s', 'Muy importante', NULL),
      (v_sec_id, 'Remo al mentón con banda en la cabeza', 1, NULL, NULL, NULL, NULL, 60, '6-6-6-6 rep',     '60s', '', NULL),
      (v_sec_id, 'Subidas al banco con barra',            2, NULL, NULL, NULL, NULL, 60, '5-5-5-5 rep c/l', '60s', '', NULL),
      (v_sec_id, 'Vuelo lateral palmas arriba',           3, NULL, NULL, NULL, NULL, 60, '8-8-8-8 rep',     '60s', '', NULL);

    -- ═══ 7. EN CANCHA · macropausa 2 min ═══════════════════════════════════
    -- PDF: "CORRER 3 X 6 REP  10'' X 20''". Se escribe "6-6-6 rep" para que no
    -- entre una "x" en el texto libre y para que cuente las 3 vueltas.
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'En cancha', 6, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Correr', 0, NULL, NULL, NULL, NULL, 120,
        '6-6-6 rep — 10 seg trabajo / 20 seg pausa', '120s',
        'Distancias: backs 9/10/11/14/15 entre 55 y 60 m · 3° línea y centros entre 50 y 55 m · 1° y 2° línea entre 45 y 50 m', NULL);

    -- ═══ 8. AUXILIAR · x3 series · sin pausa ═══════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Auxiliar', 7, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Tríceps francés',                          0, NULL, NULL, NULL, NULL, NULL, '10-10-10 rep', NULL, 'Sin pausa', NULL),
      (v_sec_id, 'Plancha copenhague con elevación de rodilla', 1, NULL, NULL, NULL, NULL, NULL, '15-15-15 seg', NULL, 'Sin pausa', NULL),
      (v_sec_id, 'Bíceps',                                   2, NULL, NULL, NULL, NULL, NULL, '10-10-10 rep', NULL, 'Sin pausa', NULL),
      (v_sec_id, 'Plancha lateral con pierna elevada',       3, NULL, NULL, NULL, NULL, NULL, '15-15-15 seg', NULL, 'Sin pausa', NULL);

    -- ═══ 9. RECUPERACIÓN ═══════════════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Recuperación', 8, 'cooldown', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Respiración', 0, NULL, NULL, NULL, NULL, NULL,
        'Inspirar 8 seg / soltar 10 seg — 6 a 8 veces', NULL, '', NULL);

    -- ═══ 10. MOVILIDAD · x2 vueltas ════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Movilidad', 9, 'cooldown', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Ejercicios de movilidad', 0, 2, NULL, NULL, NULL, NULL, '2', NULL, '', NULL);
  END LOOP;

  UPDATE public.routines SET has_template = true WHERE id = v_main_id;
  RAISE NOTICE 'OK · "%" creada (rutina + plantilla).', v_name;
END $$;


-- ╔═════════════════════════════════════════════════════════════════════════╗
-- ║ 2 · VIERNES PARA LOS QUE JUEGAN   (reemplaza a "Activación D-1")        ║
-- ╚═════════════════════════════════════════════════════════════════════════╝

DO $$
DECLARE
  v_club_id uuid; v_trainer_id uuid; v_routine_id uuid;
  v_day_id uuid; v_sec_id uuid; v_is_tpl boolean; v_main_id uuid;
  v_name text := '¿Jugás el sábado? · Hacé esta rutina';
  -- Nombres anteriores de esta misma sesión (se reemplazan, no se duplican).
  v_old  text[] := ARRAY['Viernes para los que juegan', 'Activación D-1'];
BEGIN
  SELECT id INTO v_club_id FROM public.clubs
  WHERE slug IN ('clubloscaranchos', 'loscaranchos')
  ORDER BY CASE slug WHEN 'clubloscaranchos' THEN 0 ELSE 1 END LIMIT 1;

  IF v_club_id IS NULL THEN
    RAISE EXCEPTION 'No encontré el club. Slugs existentes: %',
      (SELECT string_agg(slug, ', ' ORDER BY slug) FROM public.clubs);
  END IF;

  SELECT wm.user_id INTO v_trainer_id
  FROM public.workspace_memberships wm
  JOIN public.trainers t ON t.id = wm.user_id
  WHERE wm.workspace_type = 'club' AND wm.workspace_id = v_club_id
  ORDER BY CASE wm.role WHEN 'club_admin' THEN 0 WHEN 'head_coach' THEN 1
                        WHEN 'strength_coach' THEN 2 ELSE 3 END, wm.joined_at ASC
  LIMIT 1;

  IF v_trainer_id IS NULL THEN
    SELECT id INTO v_trainer_id FROM public.trainers WHERE is_superadmin = true ORDER BY created_at ASC LIMIT 1;
  END IF;
  IF v_trainer_id IS NULL THEN
    RAISE EXCEPTION 'No hay trainer vinculado al club ni superadmin.';
  END IF;

  -- Contempla el nombre nuevo Y el viejo: es la misma sesión revisada.
  IF EXISTS (
    SELECT 1 FROM public.routine_assignments ra
    JOIN public.routines r ON r.id = ra.routine_id
    WHERE r.club_id = v_club_id AND (r.name = v_name OR r.name = ANY(v_old)) AND ra.unassigned_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Ya existe "%" (o un nombre anterior) con atletas asignados. Archivala antes de re-correr.', v_name;
  END IF;

  DELETE FROM public.routines WHERE club_id = v_club_id AND (name = v_name OR name = ANY(v_old));

  FOREACH v_is_tpl IN ARRAY ARRAY[false, true]
  LOOP
    INSERT INTO public.routines (
      trainer_id, club_id, name, description, duration_weeks,
      start_date, status, is_template, template_category
    ) VALUES (
      v_trainer_id, v_club_id, v_name,
      'Activación del día anterior al partido, para los que juegan mañana y quieren activar.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE CURRENT_DATE END,
      'active', v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Viernes' ELSE NULL END
    ) RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN v_main_id := v_routine_id; END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Viernes · D-1', 0)
    RETURNING id INTO v_day_id;

    -- ═══ 1. CORRECTIVOS ════════════════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Correctivos', 0, 'warmup', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Movilidad', 0, 2, NULL, NULL, NULL, NULL, '2', NULL, '', NULL);

    -- ═══ 2. CONECTORES · x4 series ═════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Conectores', 1, 'accessory', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha frontal', 0, 4, NULL, NULL, 20, NULL, NULL, NULL, '', NULL),
      (v_sec_id, 'Plancha lateral', 1, 4, NULL, NULL, 20, NULL, NULL, NULL, 'c/lado', NULL),
      (v_sec_id, 'Lumbar (banco)',  2, 4, NULL, NULL, 20, NULL, NULL, NULL, '', NULL),
      (v_sec_id, 'Estocada isométrica con disco sobre cabeza', 3, NULL, NULL, NULL, NULL, NULL,
        '30 seg isométrico — disco 5 kg sobre cabeza, despegando talones', NULL, 'Al final, solo 1 vez', NULL);

    -- ═══ 3. BALÍSTICA · x3 series · pausa 30 seg ═══════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Balística', 2, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Caída desde extensión a 1 pp', 0, NULL, NULL, NULL, NULL, 30, '3-3-3 rep c/pp', '30s', '', NULL),
      (v_sec_id, 'Caída desde extensión a 1 pp + rotación 90°', 1, NULL, NULL, NULL, NULL, 30, '3-3-3 rep c/pp', '30s', '', NULL),
      (v_sec_id, 'Rotación con cubierta', 2, NULL, NULL, NULL, NULL, 30, '5-5-5 rep c/l', '30s', '',
        'https://youtube.com/shorts/rhE_zg2kmLM');

    -- ═══ 4. PRINCIPAL · x3 series · macropausa 2 min ═══════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal', 3, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Arranque de potencia',        0, NULL, NULL, NULL, NULL, 120, '3-3-3 rep', '120s', '50% RM', NULL),
      (v_sec_id, 'Swing con kettlebell 10 kg',  1, NULL, NULL, NULL, NULL, 120, '5-5-5 rep', '120s', '', NULL);

    -- ═══ 5. COMPENSADOR · x3 series · pausa 5 min ══════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Compensador', 4, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral',            0, NULL, NULL, NULL, NULL, 300, '10-10-10 seg',  '300s', 'Muy importante', NULL),
      (v_sec_id, 'Hip thrust',                 1, NULL, NULL, NULL, NULL, 300, '4-4-4 rep',     '300s', '50% RM', NULL),
      (v_sec_id, 'Salto horizontal',           2, NULL, NULL, NULL, NULL, 300, '2-2-2 rep',     '300s', '', NULL),
      (v_sec_id, 'Cargada de potencia a 1 pp', 3, NULL, NULL, NULL, NULL, 300, '3-3-3 rep c/pp','300s', '30% RM', NULL),
      (v_sec_id, 'Skipping en el lugar',       4, NULL, NULL, NULL, NULL, 300, '3-3-3 seg',     '300s', '', NULL);

    -- ═══ 6. AUXILIAR · x3 series · sin pausa ═══════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Auxiliar', 5, NULL, NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco inclinado',               0, NULL, NULL, NULL, NULL, NULL, '5-5-5 rep',     NULL, 'Sin pausa', NULL),
      (v_sec_id, 'Lanzamiento hacia arriba y adelante', 1, NULL, NULL, NULL, NULL, NULL, '4-4-4 rep',     NULL, 'Sin pausa', NULL),
      (v_sec_id, 'Rotación con bandas',                 2, NULL, NULL, NULL, NULL, NULL, '6-6-6 rep c/l', NULL, 'Sin pausa',
        'https://youtu.be/dO-MdX7YWJU');

    -- ═══ 7. RECUPERACIÓN ═══════════════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Recuperación', 6, 'cooldown', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Respiración', 0, NULL, NULL, NULL, NULL, NULL,
        'Inspirar 8 seg / soltar 10 seg — 6 a 8 veces', NULL, '', NULL);

    -- ═══ 8. MOVILIDAD · x2 vueltas ═════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Movilidad', 7, 'cooldown', NULL) RETURNING id INTO v_sec_id;
    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Ejercicios de movilidad', 0, 2, NULL, NULL, NULL, NULL, '2', NULL, '', NULL);
  END LOOP;

  UPDATE public.routines SET has_template = true WHERE id = v_main_id;
  RAISE NOTICE 'OK · "%" creada (rutina + plantilla). Reemplaza a: %', v_name, array_to_string(v_old, ', ');
END $$;

NOTIFY pgrst, 'reload schema';
