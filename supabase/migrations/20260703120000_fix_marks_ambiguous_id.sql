-- ═══════════════════════════════════════════════════════════════════════════
-- Fix: "column reference id is ambiguous" en las marcas del plantel
--
-- get_my_club_marks y get_marks_to_validate declaran un OUT param `id` en su
-- RETURNS TABLE. La consulta del umbral hacía `FROM public.clubs WHERE id = ...`
-- con `id` SIN calificar → Postgres no sabía si era el OUT param `id` o
-- clubs.id → error. Se califica con alias (clubs c ... WHERE c.id).
--
-- Migración correctiva y self-contained: asegura la columna reps y redefine
-- las 4 funciones ya corregidas (con reps). Correr DESPUÉS de la migración base
-- (20260701140000). Reemplaza a 20260702130000. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.player_marks
  ADD COLUMN IF NOT EXISTS reps int;


-- ── log_player_mark (acepta p_reps) ──────────────────────────────────────────
DROP FUNCTION IF EXISTS public.log_player_mark(text, text, numeric, date, text);
DROP FUNCTION IF EXISTS public.log_player_mark(text, text, numeric, date, text, int);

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


-- ── get_my_club_marks (fix: clubs c ... WHERE c.id) ──────────────────────────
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


-- ── get_club_leaderboard (con reps) ──────────────────────────────────────────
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


-- ── get_marks_to_validate (fix: clubs c ... WHERE c.id) ──────────────────────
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
