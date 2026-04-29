-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — FIX CONSOLIDADO: funciones pendientes + tokens nulos
-- Ejecutar en Supabase SQL Editor (es idempotente, se puede re-correr).
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1) client_token: DEFAULT + llenar nulos ─────────────────────────────────
ALTER TABLE public.clients
  ALTER COLUMN client_token SET DEFAULT replace(gen_random_uuid()::text, '-', '');

UPDATE public.clients
  SET client_token = replace(gen_random_uuid()::text, '-', '')
  WHERE client_token IS NULL;

-- ─── 2) current_routine_name en clients (puede no existir) ────────────────────
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS current_routine_name text;

-- ─── 3) Función: get_client_by_token ─────────────────────────────────────────
-- Permite al alumno (anon) encontrar su perfil por token sin auth.
CREATE OR REPLACE FUNCTION public.get_client_by_token(p_token text)
RETURNS TABLE (
  id           uuid,
  name         text,
  email        text,
  client_token text
)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT id, name, email, client_token
  FROM public.clients
  WHERE client_token = p_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_client_by_token(text) TO anon, authenticated;

-- ─── 4) Función: claim_client_by_token ───────────────────────────────────────
-- Vincula el usuario autenticado al cliente. Protege contra que el coach
-- reclame su propio cliente (trainer_id != auth.uid()).
CREATE OR REPLACE FUNCTION public.claim_client_by_token(p_token text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.clients
  SET user_id = auth.uid()
  WHERE client_token = p_token
    AND user_id IS NULL
    AND auth.uid() IS NOT NULL
    AND trainer_id != auth.uid();
END;
$$;

GRANT EXECUTE ON FUNCTION public.claim_client_by_token(text) TO authenticated;

-- ─── 5) Función: assign_routine_to_client ────────────────────────────────────
-- Asigna rutina desde el panel del coach. SECURITY DEFINER bypasa RLS.
-- Verifica ownership: la rutina Y el cliente deben pertenecer al coach.
CREATE OR REPLACE FUNCTION public.assign_routine_to_client(
  p_routine_id   uuid,
  p_client_id    uuid,
  p_routine_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Verificar ownership de la rutina
  IF NOT EXISTS (
    SELECT 1 FROM public.routines
    WHERE id = p_routine_id AND trainer_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Rutina no encontrada o no pertenece al coach';
  END IF;

  -- Verificar ownership del cliente
  IF NOT EXISTS (
    SELECT 1 FROM public.clients
    WHERE id = p_client_id AND trainer_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Cliente no encontrado o no pertenece al coach';
  END IF;

  -- Insertar asignación solo si no existe una activa para ese par
  INSERT INTO public.routine_assignments (routine_id, client_id)
  SELECT p_routine_id, p_client_id
  WHERE NOT EXISTS (
    SELECT 1 FROM public.routine_assignments
    WHERE routine_id = p_routine_id
      AND client_id  = p_client_id
      AND unassigned_at IS NULL
  );

  -- Actualizar nombre de rutina en el cliente
  IF p_routine_name IS NOT NULL THEN
    UPDATE public.clients
    SET current_routine_name = p_routine_name
    WHERE id = p_client_id;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.assign_routine_to_client(uuid, uuid, text) TO authenticated;

-- ─── 6) Función: get_routine_by_share_token ──────────────────────────────────
-- Devuelve la rutina completa (con días/secciones/ejercicios) por share_token.
-- Usada en /blox/r/[token] para el link compartido.
CREATE OR REPLACE FUNCTION public.get_routine_by_share_token(p_token text)
RETURNS json
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_routine record;
  v_result  json;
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

-- ─── 7) Recargar schema cache ─────────────────────────────────────────────────
NOTIFY pgrst, 'reload schema';

-- ─── 8) VERIFICACIÓN: mostrar tokens actuales ────────────────────────────────
-- Corré esta query por separado para ver el token de cada cliente:
-- SELECT id, name, email, client_token FROM public.clients ORDER BY created_at;
