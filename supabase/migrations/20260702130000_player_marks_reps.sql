-- ═══════════════════════════════════════════════════════════════════════════
-- Marcas del plantel — soporte de repeticiones (ej. dominadas con peso)
--
-- Algunas marcas se cargan como "X kg × Y repeticiones" (dominadas +peso).
-- Agregamos la columna reps (opcional) y actualizamos los RPCs para leerla y
-- escribirla. value_kg sigue siendo el peso (agregado); reps es el complemento.
--
-- Idempotente. Correr DESPUÉS de 20260701140000_club_marks_leaderboard.sql.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.player_marks
  ADD COLUMN IF NOT EXISTS reps int;


-- ── log_player_mark: acepta p_reps ───────────────────────────────────────────
DROP FUNCTION IF EXISTS public.log_player_mark(text, text, numeric, date, text);

CREATE OR REPLACE FUNCTION public.log_player_mark(
  p_token        text,
  p_exercise_key text,
  p_value_kg     numeric,
  p_achieved_at  date DEFAULT NULL,
  p_note         text DEFAULT NULL,
  p_reps         int  DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_player_id uuid;
  v_club_id   uuid;
  v_mark_id   uuid;
BEGIN
  SELECT player_id, club_id INTO v_player_id, v_club_id
  FROM public._resolve_player_by_token(p_token);

  IF v_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_a_club_player');
  END IF;

  IF p_value_kg IS NULL OR p_value_kg <= 0 OR p_value_kg >= 1000 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_value');
  END IF;

  INSERT INTO public.player_marks (player_id, club_id, exercise_key, value_kg, reps, achieved_at, note)
  VALUES (
    v_player_id, v_club_id, p_exercise_key, p_value_kg,
    CASE WHEN p_reps IS NOT NULL AND p_reps > 0 AND p_reps < 1000 THEN p_reps ELSE NULL END,
    COALESCE(p_achieved_at, current_date),
    NULLIF(btrim(p_note), '')
  )
  RETURNING id INTO v_mark_id;

  RETURN jsonb_build_object('ok', true, 'mark_id', v_mark_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_player_mark(text, text, numeric, date, text, int) TO anon, authenticated;


-- ── get_my_club_marks: devuelve reps ─────────────────────────────────────────
DROP FUNCTION IF EXISTS public.get_my_club_marks(text);

CREATE OR REPLACE FUNCTION public.get_my_club_marks(p_token text)
RETURNS TABLE (
  id                 uuid,
  exercise_key       text,
  value_kg           numeric,
  reps               int,
  achieved_at        date,
  status             text,
  player_validations int,
  coach_validated    boolean,
  threshold          int,
  created_at         timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_player_id uuid;
  v_club_id   uuid;
  v_threshold int;
BEGIN
  SELECT rp.player_id, rp.club_id INTO v_player_id, v_club_id
  FROM public._resolve_player_by_token(p_token) rp;

  IF v_player_id IS NULL THEN
    RETURN;
  END IF;

  SELECT COALESCE(c.mark_validation_threshold, 5) INTO v_threshold
  FROM public.clubs c WHERE c.id = v_club_id;

  RETURN QUERY
  SELECT
    m.id,
    m.exercise_key,
    m.value_kg,
    m.reps,
    m.achieved_at,
    m.status,
    COALESCE((SELECT COUNT(*)::int FROM public.mark_validations v
              WHERE v.mark_id = m.id AND v.validator_role = 'player'), 0),
    EXISTS (SELECT 1 FROM public.mark_validations v
            WHERE v.mark_id = m.id AND v.validator_role = 'coach'),
    v_threshold,
    m.created_at
  FROM public.player_marks m
  WHERE m.player_id = v_player_id
  ORDER BY m.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_club_marks(text) TO anon, authenticated;


-- ── get_club_leaderboard: devuelve reps de la mejor marca ────────────────────
DROP FUNCTION IF EXISTS public.get_club_leaderboard(text, text);

CREATE OR REPLACE FUNCTION public.get_club_leaderboard(p_token text, p_exercise_key text)
RETURNS TABLE (
  player_id    uuid,
  full_name    text,
  avatar_url   text,
  value_kg     numeric,
  reps         int,
  achieved_at  date,
  is_me        boolean
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_player_id uuid;
  v_club_id   uuid;
BEGIN
  SELECT rp.player_id, rp.club_id INTO v_player_id, v_club_id
  FROM public._resolve_player_by_token(p_token) rp;

  IF v_club_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  WITH best AS (
    SELECT DISTINCT ON (m.player_id)
      m.player_id, m.value_kg, m.reps, m.achieved_at
    FROM public.player_marks m
    WHERE m.club_id = v_club_id
      AND m.exercise_key = p_exercise_key
      AND m.status = 'validated'
    ORDER BY m.player_id, m.value_kg DESC, m.achieved_at ASC
  )
  SELECT
    p.id,
    p.full_name,
    cl.avatar_url,
    b.value_kg,
    b.reps,
    b.achieved_at,
    (p.id = v_player_id) AS is_me
  FROM best b
  JOIN public.players p ON p.id = b.player_id
  LEFT JOIN public.clients cl ON cl.id = p.client_id
  ORDER BY b.value_kg DESC, b.achieved_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_leaderboard(text, text) TO anon, authenticated;


-- ── get_marks_to_validate: devuelve reps ─────────────────────────────────────
DROP FUNCTION IF EXISTS public.get_marks_to_validate(text);

CREATE OR REPLACE FUNCTION public.get_marks_to_validate(p_token text)
RETURNS TABLE (
  id                 uuid,
  player_id          uuid,
  full_name          text,
  avatar_url         text,
  exercise_key       text,
  value_kg           numeric,
  reps               int,
  achieved_at        date,
  player_validations int,
  threshold          int
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_player_id uuid;
  v_club_id   uuid;
  v_threshold int;
BEGIN
  SELECT rp.player_id, rp.club_id INTO v_player_id, v_club_id
  FROM public._resolve_player_by_token(p_token) rp;

  IF v_player_id IS NULL THEN
    RETURN;
  END IF;

  SELECT COALESCE(c.mark_validation_threshold, 5) INTO v_threshold
  FROM public.clubs c WHERE c.id = v_club_id;

  RETURN QUERY
  SELECT
    m.id,
    p.id,
    p.full_name,
    cl.avatar_url,
    m.exercise_key,
    m.value_kg,
    m.reps,
    m.achieved_at,
    COALESCE((SELECT COUNT(*)::int FROM public.mark_validations v
              WHERE v.mark_id = m.id AND v.validator_role = 'player'), 0),
    v_threshold
  FROM public.player_marks m
  JOIN public.players p ON p.id = m.player_id
  LEFT JOIN public.clients cl ON cl.id = p.client_id
  WHERE m.club_id = v_club_id
    AND m.status = 'pending'
    AND m.player_id <> v_player_id
    AND NOT EXISTS (
      SELECT 1 FROM public.mark_validations v
      WHERE v.mark_id = m.id AND v.validator_player_id = v_player_id
    )
  ORDER BY m.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_marks_to_validate(text) TO anon, authenticated;


NOTIFY pgrst, 'reload schema';
