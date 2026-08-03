-- BLOX Clubs — disponibilidad también para eventos de gimnasio.
--
-- La app del atleta trata "entrenamiento" y "gimnasio" como actividades a
-- las que se confirma asistencia desde la semana de Home. Los partidos
-- conservan su ventana previa; ambos tipos de entrenamiento abren al crearse.

CREATE OR REPLACE FUNCTION public.calculate_availability_window()
RETURNS trigger AS $$
BEGIN
  IF NEW.type = 'partido' THEN
    NEW.availability_opens_at :=
      NEW.starts_at - (NEW.availability_window_days || ' days')::interval;
  ELSIF NEW.type IN ('entrenamiento', 'gimnasio') THEN
    NEW.availability_opens_at := COALESCE(NEW.availability_opens_at, now());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION public.sync_event_availability_callups(
  p_event_id uuid,
  p_mark_opened boolean DEFAULT false
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event public.club_events%ROWTYPE;
  v_created integer := 0;
BEGIN
  SELECT * INTO v_event
  FROM public.club_events
  WHERE id = p_event_id;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  IF v_event.type NOT IN ('partido', 'entrenamiento', 'gimnasio') THEN
    DELETE FROM public.event_call_ups ecu
    WHERE ecu.event_id = p_event_id
      AND ecu.call_up_status = 'pendiente'
      AND ecu.availability_declared IS NULL
      AND ecu.status IS NULL;

    UPDATE public.club_events
       SET availability_window_opened = false
     WHERE id = p_event_id;

    RETURN 0;
  END IF;

  WITH target_players AS (
    SELECT p.id
    FROM public.players p
    WHERE p.club_id = v_event.club_id
      AND p.player_status = 'disponible'
      AND (
        v_event.squad_id IS NULL
        OR p.current_squad_id = v_event.squad_id
        OR EXISTS (
          SELECT 1
          FROM public.squads s
          WHERE s.id = p.current_squad_id
            AND s.parent_squad_id = v_event.squad_id
        )
      )
  )
  DELETE FROM public.event_call_ups ecu
  WHERE ecu.event_id = p_event_id
    AND ecu.call_up_status = 'pendiente'
    AND ecu.availability_declared IS NULL
    AND ecu.status IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM target_players tp WHERE tp.id = ecu.player_id
    );

  WITH target_players AS (
    SELECT p.id
    FROM public.players p
    WHERE p.club_id = v_event.club_id
      AND p.player_status = 'disponible'
      AND (
        v_event.squad_id IS NULL
        OR p.current_squad_id = v_event.squad_id
        OR EXISTS (
          SELECT 1
          FROM public.squads s
          WHERE s.id = p.current_squad_id
            AND s.parent_squad_id = v_event.squad_id
        )
      )
  ),
  inserted AS (
    INSERT INTO public.event_call_ups (event_id, player_id, call_up_status)
    SELECT p_event_id, tp.id, 'pendiente'
    FROM target_players tp
    ON CONFLICT (event_id, player_id) DO NOTHING
    RETURNING id
  )
  SELECT count(*) INTO v_created
  FROM inserted;

  UPDATE public.club_events
     SET availability_window_opened =
       availability_window_opened
       OR p_mark_opened
       OR (availability_opens_at IS NOT NULL AND availability_opens_at <= now())
   WHERE id = p_event_id;

  RETURN v_created;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_event_availability_callups(uuid, boolean)
  TO authenticated, service_role;

-- Los eventos de gimnasio futuros creados antes de esta migración también
-- quedan listos para responder desde la Home.
UPDATE public.club_events
   SET availability_opens_at = COALESCE(availability_opens_at, created_at, now()),
       availability_window_opened = true
 WHERE type = 'gimnasio'
   AND COALESCE(ends_at, starts_at) >= now();

DO $$
DECLARE
  v_event_id uuid;
BEGIN
  FOR v_event_id IN
    SELECT id
    FROM public.club_events
    WHERE type = 'gimnasio'
      AND COALESCE(ends_at, starts_at) >= now()
  LOOP
    PERFORM public.sync_event_availability_callups(v_event_id, true);
  END LOOP;
END;
$$;

NOTIFY pgrst, 'reload schema';
