-- Permitir lectura pública de rutinas que tienen share_token seteado.
-- El share_token actúa como contraseña: si tenés el link, podés ver la rutina.
-- No expone rutinas sin share_token (donde share_token IS NULL).

CREATE POLICY "routines: public share link" ON public.routines
  FOR SELECT
  USING (share_token IS NOT NULL);

-- La misma lógica para la estructura anidada (días, secciones, ejercicios)
-- necesitan ser legibles para quien accede vía share link.
-- Usamos una función SECURITY DEFINER para la page del server (bypasa RLS).

-- Función para leer rutina completa por share_token (usada en /blox/r/[token])
CREATE OR REPLACE FUNCTION public.get_routine_by_share_token(p_token text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_routine record;
  v_result json;
BEGIN
  SELECT r.* INTO v_routine
  FROM public.routines r
  WHERE r.share_token = p_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT json_build_object(
    'routine', row_to_json(v_routine),
    'days', (
      SELECT json_agg(
        json_build_object(
          'id', d.id,
          'routine_id', d.routine_id,
          'name', d.name,
          'order_index', d.order_index,
          'created_at', d.created_at,
          'sections', (
            SELECT json_agg(
              json_build_object(
                'id', s.id,
                'day_id', s.day_id,
                'name', s.name,
                'order_index', s.order_index,
                'created_at', s.created_at,
                'exercises', (
                  SELECT json_agg(
                    json_build_object(
                      'id', e.id,
                      'section_id', e.section_id,
                      'exercise_id', e.exercise_id,
                      'name', e.name,
                      'order_index', e.order_index,
                      'sets', e.sets,
                      'reps', e.reps,
                      'weight_kg', e.weight_kg,
                      'time_seconds', e.time_seconds,
                      'distance_m', e.distance_m,
                      'rest_seconds', e.rest_seconds,
                      'sets_reps_text', e.sets_reps_text,
                      'rest_text', e.rest_text,
                      'notes', e.notes
                    ) ORDER BY e.order_index
                  )
                  FROM public.routine_exercises e
                  WHERE e.section_id = s.id
                )
              ) ORDER BY s.order_index
            )
            FROM public.routine_sections s
            WHERE s.day_id = d.id
          )
        ) ORDER BY d.order_index
      )
      FROM public.routine_days d
      WHERE d.routine_id = v_routine.id
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_routine_by_share_token(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
