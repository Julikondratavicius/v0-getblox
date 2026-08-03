-- BLOX Teams — rutinas del evento resueltas por grupo de jugadores.
--
-- Un entrenamiento sigue siendo un único evento (agenda, asistencia y Pulse),
-- pero puede incluir una rutina distinta para Forwards, Tres cuartos o un grupo
-- funcional configurado en position_groups. "Todo el plantel" funciona como
-- respaldo y nunca crea otro entrenamiento en la semana del atleta.

CREATE TABLE IF NOT EXISTS public.club_event_routine_assignments (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          uuid NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
  routine_id        uuid NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  audience          text NOT NULL CHECK (audience IN ('all', 'forwards', 'tres_cuartos', 'position_group')),
  position_group_id uuid REFERENCES public.position_groups(id) ON DELETE CASCADE,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT club_event_routine_assignment_target_check CHECK (
    (audience = 'position_group' AND position_group_id IS NOT NULL)
    OR (audience <> 'position_group' AND position_group_id IS NULL)
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_event_routine_standard_audience
  ON public.club_event_routine_assignments(event_id, audience)
  WHERE position_group_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_event_routine_position_group
  ON public.club_event_routine_assignments(event_id, position_group_id)
  WHERE position_group_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_event_routine_assignments_event
  ON public.club_event_routine_assignments(event_id);

ALTER TABLE public.club_event_routine_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_event_routine_assignments"
  ON public.club_event_routine_assignments;
CREATE POLICY "club_members_view_event_routine_assignments"
  ON public.club_event_routine_assignments
  FOR SELECT USING (
    EXISTS (
      SELECT 1
      FROM public.club_events e
      JOIN public.workspace_memberships wm
        ON wm.workspace_type = 'club'
       AND wm.workspace_id = e.club_id
      WHERE e.id = club_event_routine_assignments.event_id
        AND wm.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.trainers t
      WHERE t.id = auth.uid() AND t.is_superadmin = true
    )
  );

COMMENT ON TABLE public.club_event_routine_assignments IS
  'Rutinas incluidas en un evento, segmentadas por grupo. La asignación específica gana sobre all.';

-- Conserva todos los eventos creados con el selector anterior.
INSERT INTO public.club_event_routine_assignments (event_id, routine_id, audience)
SELECT e.id, e.linked_routine_id, 'all'
FROM public.club_events e
WHERE e.linked_routine_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM public.club_event_routine_assignments a
    WHERE a.event_id = e.id
  );

-- Reemplazo atómico de las asignaciones de un evento. La API ya valida club,
-- rutinas y grupos; las constraints mantienen el contrato también en la DB.
CREATE OR REPLACE FUNCTION public.replace_club_event_routine_assignments(
  p_event_id uuid,
  p_assignments jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF jsonb_typeof(COALESCE(p_assignments, '[]'::jsonb)) <> 'array' THEN
    RAISE EXCEPTION 'p_assignments debe ser un array';
  END IF;

  DELETE FROM public.club_event_routine_assignments
  WHERE event_id = p_event_id;

  INSERT INTO public.club_event_routine_assignments (
    event_id,
    routine_id,
    audience,
    position_group_id
  )
  SELECT
    p_event_id,
    (item->>'routine_id')::uuid,
    item->>'audience',
    NULLIF(item->>'position_group_id', '')::uuid
  FROM jsonb_array_elements(COALESCE(p_assignments, '[]'::jsonb)) AS item;
END;
$$;

REVOKE ALL ON FUNCTION public.replace_club_event_routine_assignments(uuid, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.replace_club_event_routine_assignments(uuid, jsonb) TO service_role;

-- Cada atleta recibe, dentro del mismo contrato de calendario, la rutina que
-- corresponde a su grupo. Prioridad: grupo funcional > grupo por puesto > all.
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
  meeting_point                text,
  opponent                     text,
  is_home                      boolean,
  competition                  text,
  club_name                    text,
  squad_name                   text,
  plan_items                   jsonb,
  player_id                    uuid,
  match_group_id               uuid,
  availability_window_days     integer,
  availability_opens_at        timestamptz,
  availability_window_opened   boolean,
  call_up_id                   uuid,
  availability_declared        text,
  availability_declared_at     timestamptz,
  availability_note            text,
  availability_condition       text,
  availability_reason          text,
  call_up_status               text,
  call_up_decided_at           timestamptz,
  role                         text,
  status                       text,
  responded_at                 timestamptz,
  linked_routine_id            uuid,
  linked_routine_name          text
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_client_id uuid;
  v_user_id   uuid;
BEGIN
  SELECT c.id, c.user_id INTO v_client_id, v_user_id
  FROM public.clients c
  WHERE c.client_token = p_token
  LIMIT 1;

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
    e.meeting_point,
    e.opponent,
    e.is_home,
    e.competition,
    cl.name AS club_name,
    sq.name AS squad_name,
    COALESCE(e.plan_items, '[]'::jsonb) AS plan_items,
    p.id AS player_id,
    e.match_group_id,
    e.availability_window_days,
    e.availability_opens_at,
    (e.availability_window_opened OR (e.availability_opens_at IS NOT NULL AND e.availability_opens_at <= now())) AS availability_window_opened,
    ecu.id AS call_up_id,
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
    END AS linked_routine_id,
    CASE
      WHEN resolved.routine_id IS NOT NULL THEN resolved.routine_name
      WHEN NOT EXISTS (
        SELECT 1 FROM public.club_event_routine_assignments any_assignment
        WHERE any_assignment.event_id = e.id
      ) THEN legacy_routine.name
      ELSE NULL
    END AS linked_routine_name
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
  LEFT JOIN public.routines legacy_routine ON legacy_routine.id = e.linked_routine_id
  LEFT JOIN LATERAL (
    SELECT
      assignment.routine_id,
      routine.name AS routine_name
    FROM public.club_event_routine_assignments assignment
    JOIN public.routines routine ON routine.id = assignment.routine_id
    WHERE assignment.event_id = e.id
      AND (
        assignment.audience = 'all'
        OR (
          assignment.audience = 'forwards'
          AND (
            lower(trim(COALESCE(p.playing_position, ''))) IN ('forwards', 'fw', 'fws')
            OR COALESCE(NULLIF(substring(trim(COALESCE(p.playing_position, '')) FROM '^([0-9]+)'), ''), '0')::integer BETWEEN 1 AND 8
            OR EXISTS (
              SELECT 1
              FROM public.player_position_group ppg
              JOIN public.position_groups pg ON pg.id = ppg.position_group_id
              WHERE ppg.player_id = p.id
                AND ppg.unassigned_at IS NULL
                AND lower(trim(pg.name)) IN ('forwards', 'fw', 'fws')
            )
          )
        )
        OR (
          assignment.audience = 'tres_cuartos'
          AND (
            lower(trim(COALESCE(p.playing_position, ''))) IN ('tres cuartos', '3/4', 'backs')
            OR COALESCE(NULLIF(substring(trim(COALESCE(p.playing_position, '')) FROM '^([0-9]+)'), ''), '0')::integer BETWEEN 9 AND 15
            OR EXISTS (
              SELECT 1
              FROM public.player_position_group ppg
              JOIN public.position_groups pg ON pg.id = ppg.position_group_id
              WHERE ppg.player_id = p.id
                AND ppg.unassigned_at IS NULL
                AND lower(trim(pg.name)) IN ('tres cuartos', '3/4', 'backs')
            )
          )
        )
        OR (
          assignment.audience = 'position_group'
          AND EXISTS (
            SELECT 1
            FROM public.player_position_group ppg
            WHERE ppg.player_id = p.id
              AND ppg.position_group_id = assignment.position_group_id
              AND ppg.unassigned_at IS NULL
          )
        )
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
    ON ecu.event_id = e.id
   AND ecu.player_id = p.id
  WHERE (
      p.client_id = v_client_id
      OR (v_user_id IS NOT NULL AND p.user_id = v_user_id)
    )
    AND e.starts_at >= p_from
    AND e.starts_at < p_to
  ORDER BY e.starts_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_calendar(text, timestamptz, timestamptz) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
