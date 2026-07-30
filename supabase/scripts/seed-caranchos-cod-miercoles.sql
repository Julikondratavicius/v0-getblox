-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams · Club Los Caranchos
-- Carga la sesión "COD · Miércoles" (cambio de dirección) en el panel de club,
-- DOS veces:
--   1. como rutina  (is_template = false)  → club.getblox.io/clubloscaranchos/rutinas
--   2. como plantilla (is_template = true) → galería de plantillas del club
--
-- Fuente: PDF "Los Caranchos 29-7 MIERCOLES COD".
--
-- Convenciones (mismas que seed-caranchos-activacion-d1.sql):
--   · modo texto libre → sets_reps_text, sets/reps en null
--   · modo tiempo      → time_seconds + sets, sets_reps_text/reps en null
--   · %RM              → prefijo "X% RM" en notes (lo lee extractWeight)
--   · pausa de bloque  → rest_seconds repetido en cada ejercicio del bloque
--   · segundos con comilla doble (") — nunca ''
--
--   ⚠ El texto libre NUNCA puede contener la letra "x": deserializeExercise la
--     usa como separador de series×reps y parte la prescripción. Por eso
--     "3 x 30 pasos" del PDF se escribe "30-30-30 pasos" (misma notación de
--     guiones que usa el coach en el resto de la planilla) y "exhalar" se
--     escribe "soltar".
--
-- Correr en el SQL Editor de Supabase. Idempotente: si ya existe la rutina con
-- este nombre en el club, la borra y la vuelve a crear — PERO aborta si tiene
-- atletas asignados, para no borrarles la rutina de encima.
--
-- NO asigna a nadie: la asignación se hace desde el panel para que dispare la
-- notificación a los atletas por el camino normal.
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_club_id    uuid;
  v_trainer_id uuid;
  v_routine_id uuid;
  v_day_id     uuid;
  v_sec_id     uuid;
  v_is_tpl     boolean;
  v_name       text := 'COD · Miércoles';
  v_main_id    uuid;
BEGIN
  -- ── Club ──────────────────────────────────────────────────────────────────
  SELECT id INTO v_club_id
  FROM public.clubs
  WHERE slug IN ('clubloscaranchos', 'loscaranchos')
  ORDER BY CASE slug WHEN 'clubloscaranchos' THEN 0 ELSE 1 END
  LIMIT 1;

  IF v_club_id IS NULL THEN
    RAISE EXCEPTION 'No encontré el club. Slugs existentes: %',
      (SELECT string_agg(slug, ', ' ORDER BY slug) FROM public.clubs);
  END IF;

  -- ── Creador: staff del club (club_admin > head_coach > strength_coach) ─────
  SELECT wm.user_id INTO v_trainer_id
  FROM public.workspace_memberships wm
  JOIN public.trainers t ON t.id = wm.user_id
  WHERE wm.workspace_type = 'club'
    AND wm.workspace_id = v_club_id
  ORDER BY CASE wm.role
             WHEN 'club_admin'     THEN 0
             WHEN 'head_coach'     THEN 1
             WHEN 'strength_coach' THEN 2
             ELSE 3
           END,
           wm.joined_at ASC
  LIMIT 1;

  IF v_trainer_id IS NULL THEN
    SELECT id INTO v_trainer_id FROM public.trainers WHERE is_superadmin = true ORDER BY created_at ASC LIMIT 1;
  END IF;

  IF v_trainer_id IS NULL THEN
    RAISE EXCEPTION 'No hay ningún trainer vinculado al club ni superadmin — no se puede setear trainer_id.';
  END IF;

  -- ── Guarda: no pisar una rutina que ya está asignada ───────────────────────
  IF EXISTS (
    SELECT 1
    FROM public.routine_assignments ra
    JOIN public.routines r ON r.id = ra.routine_id
    WHERE r.club_id = v_club_id
      AND r.name = v_name
      AND ra.unassigned_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Ya existe "%" en el club con atletas asignados. Renombrala o archivala antes de re-correr este script.', v_name;
  END IF;

  DELETE FROM public.routines WHERE club_id = v_club_id AND name = v_name;

  -- ── Se crea dos veces: rutina y plantilla ─────────────────────────────────
  FOREACH v_is_tpl IN ARRAY ARRAY[false, true]
  LOOP
    INSERT INTO public.routines (
      trainer_id, club_id, name, description, duration_weeks,
      start_date, status, is_template, template_category
    ) VALUES (
      v_trainer_id, v_club_id, v_name,
      'Sesión de cambio de dirección (COD). Conectores, balístico, principal, equilibrador, cardio y zona media.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE CURRENT_DATE END,
      'active',
      v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Cambio de dirección' ELSE NULL END
    )
    RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN
      v_main_id := v_routine_id;
    END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Miércoles · COD', 0)
    RETURNING id INTO v_day_id;

    -- ═══ 1. CORRECTIVOS (warmup) ═══════════════════════════════════════════
    -- Los define el coach en el pizarrón; acá solo el bloque + movilidad ×2.
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Correctivos', 0, 'warmup', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Movilidad', 0, 2, NULL, NULL, NULL, NULL, '2', NULL, '', NULL);

    -- ═══ 2. CONECTORES (accessory) · x3 series ═════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Conectores', 1, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha frontal',  0, 3, NULL, NULL, 30, NULL, NULL, NULL, '', NULL),
      (v_sec_id, 'Plancha lateral',  1, 3, NULL, NULL, 30, NULL, NULL, NULL, 'c/lado', NULL),
      (v_sec_id, 'Lumbares',         2, 3, NULL, NULL, 30, NULL, NULL, NULL, '', NULL),
      -- La carga va en el texto libre, no en weight_kg: en modo tiempo el
      -- builder descarta el peso al releer, y cleanNote se come los "20 kg".
      (v_sec_id, 'Cuadrupedia isométrica', 3, NULL, NULL, NULL, NULL, NULL,
        '15 seg isométrico — disco 20 kg', NULL, 'Al final, solo 1 vez', NULL);

    -- ═══ 3. BALÍSTICO · x3 series · pausa 2 a 3 min ════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Balístico', 2, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'COD wall drills', 0, NULL, NULL, NULL, NULL, 150, '5-5-5 rep c/l', '2 a 3 min', '',
        'https://youtu.be/0Pu2hQm7Iiw'),
      (v_sec_id, 'Caídas en extensión: tijera + empuje lateral', 1, NULL, NULL, NULL, NULL, 150, '4-4-4 rep c/l', '2 a 3 min', '', NULL);

    -- ═══ 4. PRINCIPAL · x4 series · macropausa 5 min ═══════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal', 3, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Sentadilla búlgara', 0, NULL, NULL, NULL, NULL, 300, '3-3-3-3 rep c/pp', '300s', '40% RM sentadilla', NULL),
      (v_sec_id, 'Wall drills COD',    1, NULL, NULL, NULL, NULL, 300, '5-5-5-5 rep c/pp', '300s', '',
        'https://youtube.com/shorts/ZAn4YrFZDEQ'),
      (v_sec_id, 'Tirones con barra explosivos', 2, NULL, NULL, NULL, NULL, 300, '3-3-3-3 rep', '300s', '',
        'https://youtube.com/shorts/ATr0KzeRkDw'),
      (v_sec_id, 'Lanzamientos de cubierta hacia abajo', 3, NULL, NULL, NULL, NULL, 300, '3-3-3-3 rep', '300s', '', NULL);

    -- ═══ 5. EQUILIBRADOR · pausa 3 min ═════════════════════════════════════
    -- El PDF titula "x 3 series" pero prescribe 4 tramos (6-6-6-6). Mandamos
    -- la notación, que es lo que el atleta ejecuta.
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Equilibrador', 4, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press con mancuernas', 0, NULL, NULL, NULL, NULL, 180, '6-6-6-6 rep · RIR 3', '180s',
        'RIR 3: con ese peso te tienen que sobrar para hacer 5 rep más', NULL),
      (v_sec_id, 'Remo a 1 brazo en polea alta', 1, NULL, NULL, NULL, NULL, 180, '6-6-6-6 rep · RIR 3', '180s', '', NULL),
      -- El PDF repite "Press mancuernas" — se respeta tal cual.
      (v_sec_id, 'Press con mancuernas', 2, NULL, NULL, NULL, NULL, 180, '6-6-6-6 rep · RIR 3', '180s', '', NULL),
      (v_sec_id, 'Bíceps con barra', 3, NULL, NULL, NULL, NULL, 180, '15-15-15-15 rep · RIR 2', '180s', '', NULL);

    -- ═══ 6. CARDIO · x6 series ═════════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Cardio', 5, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Battle rope',        0, 6, NULL, NULL, 15, NULL, NULL, NULL, 'Hacer variantes',
        'https://youtube.com/shorts/ShV0PUKMtxY'),
      (v_sec_id, 'Trote en el lugar',  1, 6, NULL, NULL, 45, NULL, NULL, NULL, '', NULL);

    -- ═══ 7. ZONA MEDIA ═════════════════════════════════════════════════════
    -- PDF: "3 x 30 pasos" con 3 variantes de caminata con carga (sin nombre).
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Zona media', 6, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Caminatas con carga', 0, NULL, NULL, NULL, NULL, NULL, '30-30-30 pasos', NULL, '', NULL);

    -- ═══ 8. RECUPERACIÓN (cooldown) ════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Recuperación', 7, 'cooldown', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Rolo, stick o pelota', 0, NULL, NULL, NULL, NULL, NULL, 'Hasta 10 min',        NULL, 'Va primero', NULL),
      (v_sec_id, 'Ejercicios de movilidad', 1, 2, NULL, NULL, NULL, NULL, '2',                   NULL, '', NULL),
      (v_sec_id, 'Stretching',           2, NULL, NULL, NULL, NULL, NULL, '1 min cada ejercicio', NULL, '', NULL),
      (v_sec_id, 'Respiración',          3, NULL, NULL, NULL, NULL, NULL,
        'Inhalar 6 seg por nariz · sostener 4 seg · soltar 10 seg por boca', NULL, 'Al final', NULL);

  END LOOP;

  -- La rutina ya tiene su plantilla: que la UI lo sepa y no ofrezca duplicarla.
  UPDATE public.routines SET has_template = true WHERE id = v_main_id;

  RAISE NOTICE 'OK · "%" creada en el club (rutina + plantilla). trainer_id=%', v_name, v_trainer_id;
END $$;

NOTIFY pgrst, 'reload schema';
