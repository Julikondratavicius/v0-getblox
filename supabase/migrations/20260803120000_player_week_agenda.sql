-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Agenda de la semana del atleta (lunes a domingo)
--
-- La Home del atleta pasa a mostrar la semana real que diseñó el staff. Nada
-- se infiere ni se hardcodea: un día solo aparece si alguien lo cargó. Hay
-- exactamente tres fuentes con día de la semana verdadero:
--
--   1. club_events        → fecha real. Ya la devuelve get_player_calendar.
--                           Le sumamos la rutina asociada al evento, que el
--                           admin del club ya elige en el editor de eventos
--                           pero hasta hoy no viajaba a la app.
--   2. program_sessions   → semana × día de Planificaciones. La fecha sale de
--                           program_weeks.starts_on + (day_of_week - 1).
--   3. routine_assignments→ NUEVO: el coach elige en qué días de la semana
--                           corre la rutina que asigna. Los días de la rutina
--                           caen en esos días de la semana, en orden.
--
-- Una rutina sin días elegidos no aparece en ningún día: se sigue llegando a
-- ella por "Mi plan". Preferimos el hueco antes que inventar el miércoles.
--
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 0. Guardas: columnas de migraciones previas que quizá no se corrieron ────
-- Esta migración las usa. Si ya existen, no pasa nada; si no, quedan creadas
-- acá para que el archivo se pueda correr solo.

ALTER TABLE public.club_events
  ADD COLUMN IF NOT EXISTS linked_routine_id uuid
  REFERENCES public.routines(id) ON DELETE SET NULL;

ALTER TABLE public.program_sessions
  ADD COLUMN IF NOT EXISTS day_of_week smallint;


-- ── 1. Días de la semana de una asignación de rutina ─────────────────────────
-- smallint[] con 1 = lunes … 7 = domingo (ISO). NULL = el coach no eligió
-- días; la rutina existe pero no se ubica en la agenda.

ALTER TABLE public.routine_assignments
  ADD COLUMN IF NOT EXISTS days_of_week smallint[];

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'routine_assignments_days_of_week_check'
      AND conrelid = 'public.routine_assignments'::regclass
  ) THEN
    ALTER TABLE public.routine_assignments
      ADD CONSTRAINT routine_assignments_days_of_week_check
      CHECK (
        days_of_week IS NULL
        OR (
          array_length(days_of_week, 1) BETWEEN 1 AND 7
          AND days_of_week <@ ARRAY[1,2,3,4,5,6,7]::smallint[]
        )
      );
  END IF;
END $$;

COMMENT ON COLUMN public.routine_assignments.days_of_week IS
  'Días de la semana (1=lunes … 7=domingo) en que corre esta rutina. Los días de la rutina se reparten en orden sobre estos. NULL = sin agenda.';


-- ── 2. get_player_calendar: sumar la rutina asociada al evento ───────────────
-- Mismo contrato de antes + linked_routine_id / linked_routine_name al final.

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
    e.linked_routine_id,
    lr.name AS linked_routine_name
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
  LEFT JOIN public.routines lr ON lr.id = e.linked_routine_id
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


-- ── 3. get_player_week_plan: lo planificado que sí tiene día ─────────────────
-- Devuelve, para un rango de fechas, lo que el atleta tiene planificado fuera
-- del calendario del club: sesiones de Planificaciones y días de una rutina
-- asignada con días de la semana. Una fila por día concreto.

DROP FUNCTION IF EXISTS public.get_player_week_plan(text, date, date);

CREATE OR REPLACE FUNCTION public.get_player_week_plan(
  p_token text,
  p_from  date,
  p_to    date
)
RETURNS TABLE (
  source       text,     -- 'program' | 'routine'
  plan_date    date,
  title        text,
  session_type text,     -- solo en 'program'
  routine_id   uuid,
  routine_name text,
  day_index    integer,  -- índice 0-based del día dentro de la rutina
  day_name     text
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_client_id uuid;
BEGIN
  SELECT c.id INTO v_client_id
  FROM   public.clients c
  WHERE  c.client_token = p_token
  LIMIT  1;

  IF v_client_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  -- 3.a Sesiones de una planificación activa (semana × día)
  SELECT
    'program'::text                                  AS source,
    (pw.starts_on + (ps.day_of_week - 1))::date      AS plan_date,
    ps.title                                         AS title,
    ps.session_type::text                            AS session_type,
    ps.routine_id                                    AS routine_id,
    r.name                                           AS routine_name,
    NULL::integer                                    AS day_index,
    NULL::text                                       AS day_name
  FROM public.program_members pm
  JOIN public.programs        pr ON pr.id = pm.program_id AND pr.status = 'active'
  JOIN public.program_weeks   pw ON pw.program_id = pr.id AND pw.starts_on IS NOT NULL
  JOIN public.program_sessions ps ON ps.week_id = pw.id AND ps.day_of_week IS NOT NULL
  LEFT JOIN public.routines    r ON r.id = ps.routine_id
  WHERE pm.client_id = v_client_id
    AND pm.status = 'active'
    AND ps.session_type <> 'rest'
    AND (pw.starts_on + (ps.day_of_week - 1))::date BETWEEN p_from AND p_to

  UNION ALL

  -- 3.b Rutina asignada con días de la semana elegidos por el coach.
  -- Los días de la rutina se reparten en orden sobre los días elegidos:
  -- si eligió {lunes, miércoles}, Día 1 cae el lunes y Día 2 el miércoles.
  SELECT
    'routine'::text                                  AS source,
    gs.d::date                                       AS plan_date,
    rd.name                                          AS title,
    NULL::text                                       AS session_type,
    ra.routine_id                                    AS routine_id,
    r.name                                           AS routine_name,
    (array_position(sorted.dows, EXTRACT(isodow FROM gs.d)::smallint) - 1)::integer AS day_index,
    rd.name                                          AS day_name
  FROM public.routine_assignments ra
  JOIN public.routines r ON r.id = ra.routine_id
  CROSS JOIN LATERAL (
    SELECT array_agg(x ORDER BY x) AS dows
    FROM unnest(ra.days_of_week) AS x
  ) sorted
  CROSS JOIN LATERAL generate_series(
    GREATEST(p_from, COALESCE(ra.starts_on, p_from))::timestamp,
    LEAST(p_to,   COALESCE(ra.end_date,  p_to))::timestamp,
    interval '1 day'
  ) AS gs(d)
  JOIN public.routine_days rd
    ON rd.routine_id  = ra.routine_id
   AND rd.order_index = array_position(sorted.dows, EXTRACT(isodow FROM gs.d)::smallint) - 1
  WHERE ra.client_id = v_client_id
    AND ra.unassigned_at IS NULL
    AND ra.days_of_week IS NOT NULL
    AND array_length(ra.days_of_week, 1) > 0
    AND EXTRACT(isodow FROM gs.d)::smallint = ANY (ra.days_of_week)

  ORDER BY 2;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_week_plan(text, date, date) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
