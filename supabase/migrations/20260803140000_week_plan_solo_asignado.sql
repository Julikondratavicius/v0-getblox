-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — La agenda del atleta muestra SOLO lo que su coach le asignó a él
--
-- Corrección de 20260803120000. Esa versión leía también de program_sessions
-- (Planificaciones) asumiendo que "el atleta es miembro de un programa activo"
-- equivalía a "su coach le cargó esto". Es falso: un programa creado desde una
-- plantilla trae un esqueleto de sesiones genéricas ("Running Z2", "Fuerza
-- full-body", "Recovery + movilidad"…) que nadie eligió para ese atleta. En la
-- app aparecían como si el coach se las hubiera puesto.
--
-- A partir de acá la única fuente per-atleta de este RPC es la asignación
-- explícita: routine_assignments con los días que el coach marcó al asignarle
-- la rutina a ESE atleta. Si el coach no lo cargó, no se muestra.
--
-- (El calendario del club sigue viniendo por get_player_calendar, que es otra
-- cosa: son los eventos que el staff carga para la división.)
--
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

DROP FUNCTION IF EXISTS public.get_player_week_plan(text, date, date);

CREATE OR REPLACE FUNCTION public.get_player_week_plan(
  p_token text,
  p_from  date,
  p_to    date
)
RETURNS TABLE (
  source       text,     -- siempre 'routine'
  plan_date    date,
  title        text,
  session_type text,     -- se mantiene por compatibilidad; siempre NULL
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

  -- Rutina asignada a ESTE atleta, en los días de la semana que eligió su
  -- coach al asignarla. Los días de la rutina caen en orden sobre los días
  -- marcados: si marcó {lunes, miércoles}, Día 1 es el lunes y Día 2 el
  -- miércoles. Sin días marcados, la rutina no se ubica en ningún día.
  RETURN QUERY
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
