-- BLOX Clubs — convocatoria manual por link + horario opcional.
--
-- Crear/editar un partido no pregunta ni notifica automáticamente al plantel.
-- El coach comparte un único link y cualquier atleta válido del club puede
-- responder. `starts_at` conserva una hora técnica para ordenar el calendario;
-- `time_tbd` evita mostrarla cuando todavía no fue definida.

ALTER TABLE public.club_events
  ADD COLUMN IF NOT EXISTS availability_via_link boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS time_tbd boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.club_events.availability_via_link IS
  'La disponibilidad del partido se habilita desde el link compartido, sin apertura ni push automáticos.';
COMMENT ON COLUMN public.club_events.time_tbd IS
  'La fecha está confirmada pero el horario todavía no fue definido.';

-- La decisión de producto aplica también a los partidos futuros existentes.
UPDATE public.club_events
   SET availability_via_link = true,
       availability_opens_at = NULL,
       availability_window_opened = false,
       match_group_id = COALESCE(match_group_id, gen_random_uuid())
 WHERE type = 'partido'
   AND COALESCE(ends_at, starts_at) >= now();

CREATE OR REPLACE FUNCTION public.calculate_availability_window()
RETURNS trigger AS $$
BEGIN
  IF NEW.type = 'partido' THEN
    IF COALESCE(NEW.availability_via_link, false) THEN
      NEW.availability_opens_at := NULL;
      NEW.availability_window_opened := false;
    ELSIF COALESCE(NEW.availability_window_days, 2) <= 0 THEN
      NEW.availability_opens_at := now();
    ELSE
      NEW.availability_opens_at :=
        NEW.starts_at - (NEW.availability_window_days || ' days')::interval;
    END IF;
  ELSIF NEW.type IN ('entrenamiento', 'gimnasio') THEN
    NEW.availability_opens_at := COALESCE(NEW.availability_opens_at, now());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Conserva el soporte de entrenamiento/gimnasio de la última migración y
-- recupera el criterio del partido nuevo: se incluye a todo el plantel, porque
-- el estado físico es contexto y no un filtro para poder responder.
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
  v_all boolean := false;
BEGIN
  SELECT * INTO v_event
  FROM public.club_events
  WHERE id = p_event_id;

  IF NOT FOUND THEN RETURN 0; END IF;

  IF v_event.type NOT IN ('partido', 'entrenamiento', 'gimnasio') THEN
    DELETE FROM public.event_call_ups ecu
    WHERE ecu.event_id = p_event_id
      AND ecu.call_up_status = 'pendiente'
      AND ecu.availability_declared IS NULL
      AND ecu.status IS NULL;
    UPDATE public.club_events SET availability_window_opened = false WHERE id = p_event_id;
    RETURN 0;
  END IF;

  v_all := v_event.type = 'partido'
    AND (v_event.match_group_id IS NOT NULL OR v_event.availability_via_link);

  WITH target_players AS (
    SELECT p.id
    FROM public.players p
    WHERE p.club_id = v_event.club_id
      AND (v_all OR p.player_status = 'disponible')
      AND (
        v_event.squad_id IS NULL
        OR p.current_squad_id = v_event.squad_id
        OR EXISTS (
          SELECT 1 FROM public.squads s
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
    AND NOT EXISTS (SELECT 1 FROM target_players tp WHERE tp.id = ecu.player_id);

  WITH target_players AS (
    SELECT p.id
    FROM public.players p
    WHERE p.club_id = v_event.club_id
      AND (v_all OR p.player_status = 'disponible')
      AND (
        v_event.squad_id IS NULL
        OR p.current_squad_id = v_event.squad_id
        OR EXISTS (
          SELECT 1 FROM public.squads s
          WHERE s.id = p.current_squad_id
            AND s.parent_squad_id = v_event.squad_id
        )
      )
  ), inserted AS (
    INSERT INTO public.event_call_ups (event_id, player_id, call_up_status)
    SELECT p_event_id, tp.id, 'pendiente'
    FROM target_players tp
    ON CONFLICT (event_id, player_id) DO NOTHING
    RETURNING id
  )
  SELECT count(*) INTO v_created FROM inserted;

  UPDATE public.club_events
     SET availability_window_opened = CASE
       WHEN availability_via_link THEN false
       ELSE availability_window_opened
         OR p_mark_opened
         OR (availability_opens_at IS NOT NULL AND availability_opens_at <= now())
     END
   WHERE id = p_event_id;

  RETURN v_created;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_event_availability_callups(uuid, boolean)
  TO authenticated, service_role;

-- Mantiene el contrato más reciente (rutinas por grupo) y agrega los dos campos.
DROP FUNCTION IF EXISTS public.get_player_calendar(text, timestamptz, timestamptz);

CREATE OR REPLACE FUNCTION public.get_player_calendar(
  p_token text,
  p_from timestamptz,
  p_to timestamptz
)
RETURNS TABLE (
  id uuid,
  club_id uuid,
  squad_id uuid,
  type text,
  title text,
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  time_tbd boolean,
  location text,
  meeting_point text,
  opponent text,
  is_home boolean,
  competition text,
  club_name text,
  squad_name text,
  plan_items jsonb,
  player_id uuid,
  match_group_id uuid,
  availability_window_days integer,
  availability_opens_at timestamptz,
  availability_window_opened boolean,
  availability_via_link boolean,
  call_up_id uuid,
  availability_declared text,
  availability_declared_at timestamptz,
  availability_note text,
  availability_condition text,
  availability_reason text,
  call_up_status text,
  call_up_decided_at timestamptz,
  role text,
  status text,
  responded_at timestamptz,
  linked_routine_id uuid,
  linked_routine_name text
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_client_id uuid;
  v_user_id uuid;
BEGIN
  SELECT c.id, c.user_id INTO v_client_id, v_user_id
  FROM public.clients c
  WHERE c.client_token = p_token
  LIMIT 1;

  IF v_client_id IS NULL THEN RETURN; END IF;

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
    e.time_tbd,
    e.location,
    e.meeting_point,
    e.opponent,
    e.is_home,
    e.competition,
    cl.name,
    sq.name,
    COALESCE(e.plan_items, '[]'::jsonb),
    p.id,
    e.match_group_id,
    e.availability_window_days,
    e.availability_opens_at,
    (e.availability_window_opened OR (
      NOT e.availability_via_link
      AND e.availability_opens_at IS NOT NULL
      AND e.availability_opens_at <= now()
    )),
    e.availability_via_link,
    ecu.id,
    ecu.availability_declared,
    ecu.availability_declared_at,
    ecu.availability_note,
    ecu.availability_condition,
    ecu.availability_reason,
    ecu.call_up_status,
    ecu.call_up_decided_at,
    ecu.role,
    ecu.status,
    ecu.responded_at,
    CASE
      WHEN resolved.routine_id IS NOT NULL THEN resolved.routine_id
      WHEN NOT EXISTS (
        SELECT 1 FROM public.club_event_routine_assignments any_assignment
        WHERE any_assignment.event_id = e.id
      ) THEN e.linked_routine_id
      ELSE NULL
    END,
    CASE
      WHEN resolved.routine_id IS NOT NULL THEN resolved.routine_name
      WHEN NOT EXISTS (
        SELECT 1 FROM public.club_event_routine_assignments any_assignment
        WHERE any_assignment.event_id = e.id
      ) THEN legacy_routine.name
      ELSE NULL
    END
  FROM public.players p
  JOIN public.club_events e
    ON e.club_id = p.club_id
   AND (
     e.squad_id IS NULL
     OR e.squad_id = p.current_squad_id
     OR e.squad_id = (SELECT s.parent_squad_id FROM public.squads s WHERE s.id = p.current_squad_id)
     OR EXISTS (
       SELECT 1 FROM public.event_call_ups ecu_visible
       WHERE ecu_visible.event_id = e.id AND ecu_visible.player_id = p.id
     )
   )
  JOIN public.clubs cl ON cl.id = e.club_id
  LEFT JOIN public.squads sq ON sq.id = e.squad_id
  LEFT JOIN public.routines legacy_routine ON legacy_routine.id = e.linked_routine_id
  LEFT JOIN LATERAL (
    SELECT assignment.routine_id, routine.name AS routine_name
    FROM public.club_event_routine_assignments assignment
    JOIN public.routines routine ON routine.id = assignment.routine_id
    WHERE assignment.event_id = e.id
      AND (
        assignment.audience = 'all'
        OR (assignment.audience = 'forwards' AND (
          lower(trim(COALESCE(p.playing_position, ''))) IN ('forwards', 'fw', 'fws')
          OR COALESCE(NULLIF(substring(trim(COALESCE(p.playing_position, '')) FROM '^([0-9]+)'), ''), '0')::integer BETWEEN 1 AND 8
          OR EXISTS (
            SELECT 1 FROM public.player_position_group ppg
            JOIN public.position_groups pg ON pg.id = ppg.position_group_id
            WHERE ppg.player_id = p.id AND ppg.unassigned_at IS NULL
              AND lower(trim(pg.name)) IN ('forwards', 'fw', 'fws')
          )
        ))
        OR (assignment.audience = 'tres_cuartos' AND (
          lower(trim(COALESCE(p.playing_position, ''))) IN ('tres cuartos', '3/4', 'backs')
          OR COALESCE(NULLIF(substring(trim(COALESCE(p.playing_position, '')) FROM '^([0-9]+)'), ''), '0')::integer BETWEEN 9 AND 15
          OR EXISTS (
            SELECT 1 FROM public.player_position_group ppg
            JOIN public.position_groups pg ON pg.id = ppg.position_group_id
            WHERE ppg.player_id = p.id AND ppg.unassigned_at IS NULL
              AND lower(trim(pg.name)) IN ('tres cuartos', '3/4', 'backs')
          )
        ))
        OR (assignment.audience = 'position_group' AND EXISTS (
          SELECT 1 FROM public.player_position_group ppg
          WHERE ppg.player_id = p.id
            AND ppg.position_group_id = assignment.position_group_id
            AND ppg.unassigned_at IS NULL
        ))
      )
    ORDER BY CASE assignment.audience
      WHEN 'position_group' THEN 0
      WHEN 'forwards' THEN 1
      WHEN 'tres_cuartos' THEN 1
      ELSE 2
    END, assignment.created_at, assignment.id
    LIMIT 1
  ) resolved ON true
  LEFT JOIN public.event_call_ups ecu
    ON ecu.event_id = e.id AND ecu.player_id = p.id
  WHERE (
      p.client_id = v_client_id
      OR (v_user_id IS NOT NULL AND p.user_id = v_user_id)
    )
    AND e.starts_at >= p_from
    AND e.starts_at < p_to
  ORDER BY e.starts_at;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_calendar(text, timestamptz, timestamptz)
  TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
