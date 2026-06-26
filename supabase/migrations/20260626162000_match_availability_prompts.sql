-- Conecta la disponibilidad de partidos con el plantel asignado al evento.
-- El partido define squad_id + starts_at; la pregunta aparece desde
-- availability_opens_at, calculado como N dias antes del horario del partido.

ALTER TABLE public.club_events
  ALTER COLUMN availability_window_days SET DEFAULT 2;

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

  IF v_event.type <> 'partido' THEN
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

GRANT EXECUTE ON FUNCTION public.sync_event_availability_callups(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_event_availability_callups(uuid, boolean) TO service_role;

DROP FUNCTION IF EXISTS public.get_player_calendar(text, timestamptz, timestamptz);

CREATE OR REPLACE FUNCTION public.get_player_calendar(
  p_token text,
  p_from  timestamptz,
  p_to    timestamptz
)
RETURNS TABLE (
  id                           uuid,
  club_id                      uuid,
  squad_id                     uuid,
  type                         text,
  title                        text,
  description                  text,
  starts_at                    timestamptz,
  ends_at                      timestamptz,
  location                     text,
  opponent                     text,
  is_home                      boolean,
  competition                  text,
  club_name                    text,
  squad_name                   text,
  plan_items                   jsonb,
  player_id                    uuid,
  availability_window_days     integer,
  availability_opens_at        timestamptz,
  availability_window_opened   boolean,
  call_up_id                   uuid,
  availability_declared        text,
  availability_declared_at     timestamptz,
  availability_note            text,
  call_up_status               text,
  call_up_decided_at           timestamptz,
  status                       text,
  responded_at                 timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_client_id uuid;
  v_user_id   uuid;
BEGIN
  SELECT c.id, c.user_id INTO v_client_id, v_user_id
  FROM   public.clients c
  WHERE  c.client_token = p_token
  LIMIT  1;

  IF v_client_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    e.id,
    e.club_id,
    e.squad_id,
    e.type::text,
    e.title,
    e.description,
    e.starts_at,
    e.ends_at,
    e.location,
    e.opponent,
    e.is_home,
    e.competition,
    cl.name AS club_name,
    sq.name AS squad_name,
    COALESCE(e.plan_items, '[]'::jsonb) AS plan_items,
    p.id AS player_id,
    e.availability_window_days,
    e.availability_opens_at,
    (e.availability_window_opened OR (e.availability_opens_at IS NOT NULL AND e.availability_opens_at <= now())) AS availability_window_opened,
    ecu.id AS call_up_id,
    ecu.availability_declared,
    ecu.availability_declared_at,
    ecu.availability_note,
    ecu.call_up_status,
    ecu.call_up_decided_at,
    ecu.status,
    ecu.responded_at
  FROM public.players p
  JOIN public.club_events e
    ON e.club_id = p.club_id
    AND (
      e.squad_id IS NULL
      OR e.squad_id = p.current_squad_id
      OR e.squad_id = (
        SELECT s.parent_squad_id FROM public.squads s WHERE s.id = p.current_squad_id
      )
      OR EXISTS (
        SELECT 1
        FROM public.event_call_ups ecu_visible
        WHERE ecu_visible.event_id = e.id
          AND ecu_visible.player_id = p.id
      )
    )
  JOIN public.clubs cl ON cl.id = e.club_id
  LEFT JOIN public.squads sq ON sq.id = e.squad_id
  LEFT JOIN public.event_call_ups ecu
    ON ecu.event_id = e.id
   AND ecu.player_id = p.id
  WHERE (
      p.client_id = v_client_id
      OR (v_user_id IS NOT NULL AND p.user_id = v_user_id)
    )
    AND e.starts_at >= p_from
    AND e.starts_at <  p_to
  ORDER BY e.starts_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_calendar(text, timestamptz, timestamptz) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
