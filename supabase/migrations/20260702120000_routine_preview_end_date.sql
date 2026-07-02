-- ═══════════════════════════════════════════════════════════════════════════
-- Preview de rutina del atleta — exponer end_date de la asignación
--
-- La Home del atleta necesita saber si la rutina asignada YA venció (pasó su
-- end_date sin que le asignen una nueva). En ese caso la rutina sale de la Home
-- y se muestra el empty state ("Sin rutina asignada"), aunque desde el admin la
-- asignación siga técnicamente activa.
--
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.get_client_routine_preview(p_token text)
RETURNS jsonb
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  WITH cli AS (
    SELECT id FROM public.clients WHERE client_token = p_token LIMIT 1
  ),
  rt AS (
    SELECT r.id, r.name, r.duration_weeks, r.start_date, ra.end_date
    FROM   public.routines r
    JOIN   public.routine_assignments ra ON ra.routine_id = r.id AND ra.unassigned_at IS NULL
    JOIN   cli ON cli.id = ra.client_id
    WHERE  r.status <> 'archived'
    ORDER  BY ra.assigned_at DESC
    LIMIT  1
  )
  SELECT jsonb_build_object(
    'id',             rt.id,
    'name',           rt.name,
    'duration_weeks', rt.duration_weeks,
    'start_date',     rt.start_date,
    'end_date',       rt.end_date,
    'days', COALESCE((
      SELECT jsonb_agg(jsonb_build_object(
        'id',          d.id,
        'name',        d.name,
        'order_index', d.order_index,
        'sections', COALESCE((
          SELECT jsonb_agg(jsonb_build_object(
            'id',     s.id,
            'day_id', s.day_id,
            'name',   s.name,
            'exercises', COALESCE((
              SELECT jsonb_agg(jsonb_build_object(
                'id', e.id, 'section_id', e.section_id, 'name', e.name,
                'sets', e.sets, 'reps', e.reps
              ) ORDER BY e.order_index)
              FROM public.routine_exercises e WHERE e.section_id = s.id
            ), '[]'::jsonb)
          ) ORDER BY s.order_index)
          FROM public.routine_sections s WHERE s.day_id = d.id
        ), '[]'::jsonb)
      ) ORDER BY d.order_index)
      FROM public.routine_days d WHERE d.routine_id = rt.id
    ), '[]'::jsonb)
  )
  FROM rt;
$$;

GRANT EXECUTE ON FUNCTION public.get_client_routine_preview(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
