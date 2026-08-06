-- ═══════════════════════════════════════════════════════════════════════════
-- CLUB LABORATORIO — actividad falsa para probar el Brief y el Timeline
--
-- Requiere haber corrido antes seed-club-laboratorio.sql.
--
-- No son datos al azar: son ESCENARIOS diseñados para que cada regla del
-- motor dispare y el Brief se lea como una mañana real — unos pocos casos de
-- alta prioridad, algunos para revisar, y varios atletas sin novedades.
--
-- También carga 5 semanas de historial para poder ver la compresión del
-- Timeline (hoy y ayer abiertos, esta semana agrupada, lo anterior resumido).
--
-- Idempotente: se puede correr N veces. Para borrar todo y empezar de nuevo,
-- ver el bloque LIMPIEZA al final (comentado).
-- ═══════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_slug     text := 'laboratorio';
  v_club     uuid;
  v_primera  uuid;
  v_uid      uuid;
  v_hoy      date := (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date;
  v_partido  uuid;
  v_evt      uuid;
  v_ayer     uuid;
  v_def      text;
  d          int;
BEGIN
  SELECT id INTO v_club FROM public.clubs WHERE slug = v_slug;
  IF v_club IS NULL THEN
    RAISE EXCEPTION 'No existe el club %. Corré primero seed-club-laboratorio.sql', v_slug;
  END IF;

  SELECT id INTO v_primera FROM public.squads
   WHERE club_id = v_club AND name = 'Primera';
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = 'getbloxapp@gmail.com';

  -- La disponibilidad expandida (lesionado, recuperacion…) llegó en la
  -- migración 20260627120000. Si todavía no se corrió, el INSERT rompería con
  -- un error de CHECK ilegible — mejor decirlo acá.
  SELECT pg_get_constraintdef(oid) INTO v_def
    FROM pg_constraint
   WHERE conname = 'event_call_ups_availability_declared_check';

  IF v_def IS NULL OR v_def NOT LIKE '%lesionado%' THEN
    RAISE EXCEPTION 'Falta correr la migración 20260627120000_player_status_expanded.sql';
  END IF;

  -- ── 1. Estados del plantel (escenario) ──────────────────────────────────
  -- Se fijan acá y no en el seed base para que se puedan reajustar sin
  -- recrear el club.
  UPDATE public.players SET player_status = 'disponible'   WHERE club_id = v_club;
  UPDATE public.players SET player_status = 'lesionado'    WHERE club_id = v_club AND full_name = 'Dani Borrador';
  UPDATE public.players SET player_status = 'recuperacion' WHERE club_id = v_club AND full_name = 'Fran Simulacro';
  UPDATE public.players SET player_status = 'ausente'      WHERE club_id = v_club AND full_name = 'Lu Referencia';

  -- ── 2. Historial de entrenamientos (5 semanas) ──────────────────────────
  -- Uno cada 3 días hacia atrás. Le da profundidad al Timeline para poder ver
  -- la compresión por semana.
  FOR d IN 1..36 LOOP
    CONTINUE WHEN d % 3 <> 1;   -- días 1, 4, 7, 10 … 34

    SELECT id INTO v_evt FROM public.club_events
     WHERE club_id = v_club
       AND starts_at = ((v_hoy - d + TIME '19:00') AT TIME ZONE 'America/Argentina/Buenos_Aires');

    IF v_evt IS NULL THEN
      INSERT INTO public.club_events (club_id, squad_id, type, title, starts_at, ends_at, location, created_by)
      VALUES (
        v_club, v_primera, 'entrenamiento', 'Entrenamiento Primera',
        (v_hoy - d + TIME '19:00') AT TIME ZONE 'America/Argentina/Buenos_Aires',
        (v_hoy - d + TIME '21:00') AT TIME ZONE 'America/Argentina/Buenos_Aires',
        'Cancha 1', v_uid
      )
      RETURNING id INTO v_evt;
    END IF;

    IF d = 1 THEN v_ayer := v_evt; END IF;

    -- Pulse "de fondo": no todos responden siempre (cobertura ~70%), y los
    -- valores son deterministas para que correr esto dos veces no cambie nada.
    --
    -- El rango es 5..7 a propósito: un 9 dispararía señal por sí solo y el
    -- Brief se llenaría de casos accidentales. Acá el ruido de fondo tiene que
    -- ser silencioso para que TODO lo que aparezca sea un escenario diseñado.
    INSERT INTO public.event_checkins (player_id, club_id, last_event_id, event_type, rpe, feeling, status, responded_at)
    SELECT
      p.id, v_club, v_evt, 'entrenamiento',
      5 + ((COALESCE(p.jersey_number, 1) * 3 + d) % 3),   -- 5..7
      3 + ((COALESCE(p.jersey_number, 1) + d) % 3),       -- 3..5, nunca <= 2
      'responded',
      (v_hoy - d + TIME '21:15') AT TIME ZONE 'America/Argentina/Buenos_Aires'
    FROM public.players p
    WHERE p.club_id = v_club
      AND ((COALESCE(p.jersey_number, 1) + d) % 10) < 7
    ON CONFLICT (player_id, last_event_id) DO NOTHING;
  END LOOP;

  -- ── 3. Los escenarios de ayer — lo que arma el Brief de hoy ─────────────

  -- ALTA · esfuerzo máximo + sensación mínima + comentario de dolor.
  -- Dispara high_rpe, low_feeling y athlete_note en un solo caso.
  INSERT INTO public.event_checkins (player_id, club_id, last_event_id, event_type, rpe, feeling, note, status, responded_at)
  SELECT p.id, v_club, v_ayer, 'entrenamiento', 10, 1,
         'Terminé con una molestia fuerte en el isquio derecho, se me cargó en los sprints.',
         'responded', (v_hoy - 1 + TIME '21:20') AT TIME ZONE 'America/Argentina/Buenos_Aires'
  FROM public.players p WHERE p.club_id = v_club AND p.full_name = 'Bruno Ensayo'
  ON CONFLICT (player_id, last_event_id) DO UPDATE
    SET rpe = 10, feeling = 1, note = EXCLUDED.note;

  -- MEDIA · comentario sin alarma. Entra igual al feed: la regla es que TODOS
  -- los comentarios se ven, no solo los críticos.
  INSERT INTO public.event_checkins (player_id, club_id, last_event_id, event_type, rpe, feeling, note, status, responded_at)
  SELECT p.id, v_club, v_ayer, 'entrenamiento', 6, 4,
         'Me sentí muy bien, el cambio de calzado ayudó un montón.',
         'responded', (v_hoy - 1 + TIME '21:18') AT TIME ZONE 'America/Argentina/Buenos_Aires'
  FROM public.players p WHERE p.club_id = v_club AND p.full_name = 'Cami Muestra'
  ON CONFLICT (player_id, last_event_id) DO UPDATE
    SET rpe = 6, feeling = 4, note = EXCLUDED.note;

  -- MEDIA · carga sostenida: dos de los últimos tres Pulse con RPE alto.
  --
  -- Van como INSERT y no como UPDATE porque el filtro de cobertura del Pulse
  -- de fondo puede no haberle creado la fila a este atleta ese día, y entonces
  -- el UPDATE no tocaría nada y el escenario quedaría mudo.
  --
  -- El más reciente NO puede ser >= 9: caería en la regla de RPE alto puntual
  -- en vez de la de exigencia repetida, que es la que queremos ver.
  FOREACH d IN ARRAY ARRAY[1, 4] LOOP
    SELECT id INTO v_evt FROM public.club_events
     WHERE club_id = v_club
       AND starts_at = ((v_hoy - d + TIME '19:00') AT TIME ZONE 'America/Argentina/Buenos_Aires');

    CONTINUE WHEN v_evt IS NULL;

    INSERT INTO public.event_checkins (player_id, club_id, last_event_id, event_type, rpe, feeling, status, responded_at)
    SELECT p.id, v_club, v_evt, 'entrenamiento', 8, 3, 'responded',
           (v_hoy - d + TIME '21:16') AT TIME ZONE 'America/Argentina/Buenos_Aires'
    FROM public.players p WHERE p.club_id = v_club AND p.full_name = 'Eli Testeo'
    ON CONFLICT (player_id, last_event_id) DO UPDATE SET rpe = 8, feeling = 3;
  END LOOP;

  -- Atletas sin novedades: sesión tranquila, sin comentario. Son los que hacen
  -- creíble el "18 no presentan cambios relevantes".
  UPDATE public.event_checkins c SET rpe = 6, feeling = 4, note = NULL
    FROM public.players p
   WHERE p.id = c.player_id AND c.last_event_id = v_ayer
     AND p.full_name IN ('Ana Prueba', 'Gabi Probeta', 'Juli Croquis', 'Kim Prototipo');

  -- ── 4. Disponibilidad para el próximo partido ───────────────────────────
  SELECT id INTO v_partido FROM public.club_events
   WHERE club_id = v_club AND type = 'partido' AND starts_at >= now()
   ORDER BY starts_at LIMIT 1;

  IF v_partido IS NOT NULL THEN
    -- Todo el plantel disponible por defecto…
    INSERT INTO public.event_call_ups (event_id, player_id, availability_declared, availability_declared_at)
    SELECT v_partido, p.id, 'disponible', now() - interval '1 day'
    FROM public.players p WHERE p.club_id = v_club
    ON CONFLICT (event_id, player_id) DO NOTHING;

    -- ALTA · avisa que se lesionó. Este es el caso que antes quedaba mudo,
    -- porque las reglas solo miraban los valores legacy.
    UPDATE public.event_call_ups c
       SET availability_declared    = 'lesionado',
           availability_declared_at = now() - interval '4 hours',
           availability_note        = 'Me resentí el tobillo en el entrenamiento, no llego para el sábado.'
      FROM public.players p
     WHERE p.id = c.player_id AND c.event_id = v_partido AND p.full_name = 'Hugo Maqueta';

    -- MEDIA · duda con motivo.
    UPDATE public.event_call_ups c
       SET availability_declared    = 'duda',
           availability_declared_at = now() - interval '6 hours',
           availability_note        = 'Tengo un examen ese día, confirmo el jueves.'
      FROM public.players p
     WHERE p.id = c.player_id AND c.event_id = v_partido AND p.full_name = 'Iña Bosquejo';

    -- MEDIA · vuelve, pero con restricción.
    UPDATE public.event_call_ups c
       SET availability_declared    = 'disponible_restriccion',
           availability_declared_at = now() - interval '8 hours',
           availability_note        = 'Puedo jugar pero sin scrum, todavía me molesta el hombro.'
      FROM public.players p
     WHERE p.id = c.player_id AND c.event_id = v_partido AND p.full_name = 'Fran Simulacro';
  END IF;

  RAISE NOTICE 'Actividad cargada. Pulse: % · Disponibilidad: %',
    (SELECT count(*) FROM public.event_checkins WHERE club_id = v_club),
    (SELECT count(*) FROM public.event_call_ups c
       JOIN public.players p ON p.id = c.player_id WHERE p.club_id = v_club);
END $$;


-- ── Qué debería mostrar el Brief ────────────────────────────────────────────
SELECT p.full_name, p.player_status,
       c.rpe, c.feeling, left(coalesce(c.note, ''), 40) AS comentario
  FROM public.players p
  LEFT JOIN public.event_checkins c
    ON c.player_id = p.id
   AND c.responded_at = (SELECT max(responded_at) FROM public.event_checkins WHERE player_id = p.id)
 WHERE p.club_id = (SELECT id FROM public.clubs WHERE slug = 'laboratorio')
 ORDER BY p.jersey_number;


-- ── LIMPIEZA (descomentar para borrar toda la actividad falsa) ──────────────
-- DELETE FROM public.event_checkins
--  WHERE club_id = (SELECT id FROM public.clubs WHERE slug = 'laboratorio');
-- DELETE FROM public.event_call_ups
--  WHERE player_id IN (SELECT id FROM public.players
--                       WHERE club_id = (SELECT id FROM public.clubs WHERE slug = 'laboratorio'));
-- DELETE FROM public.club_events
--  WHERE club_id = (SELECT id FROM public.clubs WHERE slug = 'laboratorio')
--    AND starts_at < now();
