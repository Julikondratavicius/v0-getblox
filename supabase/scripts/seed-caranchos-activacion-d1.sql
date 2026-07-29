-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams · Club Los Caranchos
-- Carga la sesión "Activación D-1" (viernes, para los que juegan mañana)
-- en el panel de club, DOS veces:
--   1. como rutina  (is_template = false)  → club.getblox.io/clubloscaranchos/rutinas
--   2. como plantilla (is_template = true) → galería de plantillas del club
--
-- Fuente: PDF "caranchos VIERNES D-1 PARA LOS QUE JUEGAN MAÑANA Y QUEREN ACTIVAR".
--
-- Convenciones respetadas (espejo de serializeExercise en lib/supabase/routinesRepo.ts):
--   · modo texto libre → sets_reps_text con la prescripción, sets/reps en null
--   · modo tiempo      → time_seconds, sets_reps_text/reps en null
--   · %RM              → prefijo "X% RM" en notes (lo lee extractWeight en la app)
--   · pausa de bloque  → rest_seconds repetido en cada ejercicio del bloque
--     (el builder todavía no tiene pausa a nivel de sección para bloques de fuerza)
--   · segundos escritos con comilla doble (") para no romper el escapeo SQL
--
-- Correr en el SQL Editor de Supabase. Idempotente: si ya existe la rutina con
-- este nombre en el club, la borra y la vuelve a crear — PERO aborta si tiene
-- atletas asignados, para no borrarles la rutina de encima.
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_club_id    uuid;
  v_trainer_id uuid;
  v_routine_id uuid;
  v_day_id     uuid;
  v_sec_id     uuid;
  v_is_tpl     boolean;
  v_name       text := 'Activación D-1';
  v_main_id    uuid;
BEGIN
  -- ── Club ──────────────────────────────────────────────────────────────────
  -- El slug real es "clubloscaranchos" (club.getblox.io/clubloscaranchos/rutinas).
  -- Aceptamos también "loscaranchos" porque los seeds viejos usaban ese.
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

  -- Fallback: superadmin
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
      'Activación día -1 para los que juegan mañana. Correctivos, conectores, balística, principal, compensador y auxiliar.',
      1,
      CASE WHEN v_is_tpl THEN NULL ELSE CURRENT_DATE END,
      'active',
      v_is_tpl,
      CASE WHEN v_is_tpl THEN 'Activación' ELSE NULL END
    )
    RETURNING id INTO v_routine_id;

    IF NOT v_is_tpl THEN
      v_main_id := v_routine_id;
    END IF;

    INSERT INTO public.routine_days (routine_id, name, order_index)
    VALUES (v_routine_id, 'Viernes · D-1', 0)
    RETURNING id INTO v_day_id;

    -- ═══ 1. CORRECTIVOS (warmup) ═══════════════════════════════════════════
    -- El coach los define en el pizarrón; acá solo queda el bloque + movilidad.
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Correctivos', 0, 'warmup', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Movilidad', 0, 2, NULL, NULL, NULL, NULL, '2', NULL, '', NULL);

    -- ═══ 2. CONECTORES (accessory) · x4 series ═════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Conectores', 1, 'accessory', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha frontal',  0, 4, NULL, NULL, 20, NULL, NULL, NULL, '', NULL),
      (v_sec_id, 'Plancha lateral',  1, 4, NULL, NULL, 20, NULL, NULL, NULL, 'c/lado', NULL),
      (v_sec_id, 'Lumbar (banco)',   2, 4, NULL, NULL, 20, NULL, NULL, NULL, '', NULL),
      -- OJO: el texto libre no puede contener "x" — deserializeExercise lo tomaría
      -- como separador de series×reps y partiría la prescripción al abrir el builder.
      (v_sec_id, 'Estocada isométrica con disco sobre cabeza', 3, NULL, NULL, NULL, NULL, NULL,
        '30" isométrico — disco 5 kg sobre cabeza, despegando talones', NULL,
        'Al final, solo 1 vez', NULL);

    -- ═══ 3. BALÍSTICA · x3 series · pausa 30" ══════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Balística', 2, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Caída desde extensión a 1 pp', 0, NULL, NULL, NULL, NULL, 30, '3-3-3 rep c/pp', '30s', '', NULL),
      (v_sec_id, 'Caída desde extensión a 1 pp + rotación 90°', 1, NULL, NULL, NULL, NULL, 30, '3-3-3 rep c/pp', '30s', '', NULL),
      (v_sec_id, 'Rotación con cubierta', 2, NULL, NULL, NULL, NULL, 30, '5-5-5 rep c/l', '30s', '',
        'https://youtube.com/shorts/rhE_zg2kmLM');

    -- ═══ 4. PRINCIPAL · x3 series · macropausa 2 min ═══════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Principal', 3, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Arranque de potencia', 0, NULL, NULL, NULL, NULL, 120, '3-3-3 rep', '120s', '40% RM', NULL),
      (v_sec_id, 'Swing con kettlebell 10 kg', 1, NULL, NULL, NULL, NULL, 120, '4-4-4 rep', '120s', '', NULL);

    -- ═══ 5. COMPENSADOR · x2 series · pausa 5 min ══════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Compensador', 4, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Plancha lateral',            0, NULL, NULL, NULL, NULL, 300, '10" + 10"',      '300s', 'Muy importante', NULL),
      (v_sec_id, 'Hip thrust',                 1, NULL, NULL, NULL, NULL, 300, '5-5 rep',        '300s', '50% RM', NULL),
      (v_sec_id, 'Salto horizontal',           2, NULL, NULL, NULL, NULL, 300, '2-2 rep',        '300s', '', NULL),
      (v_sec_id, 'Cargada de potencia a 1 pp', 3, NULL, NULL, NULL, NULL, 300, '3-3 rep c/pp',   '300s', '30% RM', NULL),
      (v_sec_id, 'Skipping en el lugar',       4, NULL, NULL, NULL, NULL, 300, '3" + 3"',        '300s', '', NULL);

    -- ═══ 6. AUXILIAR · x3 series · sin pausa ═══════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Auxiliar', 5, NULL, NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Press banco inclinado',              0, NULL, NULL, NULL, NULL, NULL, '5-5-5 rep',     NULL, 'Sin pausa', NULL),
      (v_sec_id, 'Lanzamiento hacia arriba y adelante', 1, NULL, NULL, NULL, NULL, NULL, '4-4-4 rep',     NULL, 'Sin pausa', NULL),
      (v_sec_id, 'Rotación con bandas',                2, NULL, NULL, NULL, NULL, NULL, '6-6-6 rep c/l', NULL, 'Sin pausa',
        'https://youtu.be/dO-MdX7YWJU');

    -- ═══ 7. RECUPERACIÓN (cooldown) ════════════════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Recuperación', 6, 'cooldown', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Respiración', 0, NULL, NULL, NULL, NULL, NULL,
        'Inspirar 8" / soltar 10" — 6 a 8 veces', NULL, '', NULL);

    -- ═══ 8. MOVILIDAD (cooldown) · x2 vueltas ══════════════════════════════
    INSERT INTO public.routine_sections (day_id, name, order_index, type, config)
    VALUES (v_day_id, 'Movilidad', 7, 'cooldown', NULL)
    RETURNING id INTO v_sec_id;

    INSERT INTO public.routine_exercises
      (section_id, name, order_index, sets, reps, weight_kg, time_seconds, rest_seconds, sets_reps_text, rest_text, notes, video_url)
    VALUES
      (v_sec_id, 'Ejercicios de movilidad', 0, 2, NULL, NULL, NULL, NULL, '2', NULL, '', NULL);

  END LOOP;

  -- La rutina ya tiene su plantilla: que la UI lo sepa y no ofrezca duplicarla.
  UPDATE public.routines SET has_template = true WHERE id = v_main_id;

  RAISE NOTICE 'OK · "%" creada en el club (rutina + plantilla). trainer_id=%', v_name, v_trainer_id;
END $$;

NOTIFY pgrst, 'reload schema';
