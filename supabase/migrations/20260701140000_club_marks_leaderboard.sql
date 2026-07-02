-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams — Marcas del plantel (PRs validados + leaderboard)
--
-- El jugador carga una marca (1RM en kg de un ejercicio del catálogo del perfil).
-- La marca queda PENDIENTE hasta que:
--   • un coach/PF la valida  → validada al toque (peso total, alcanza solo), o
--   • ≥ N jugadores la validan (default N = 5) → validada por consenso.
-- Solo las marcas VALIDADAS entran al leaderboard del club.
--
-- Ranking: club entero, un único ranking por ejercicio (decisión de producto).
-- Prueba: no se pide video/foto — solo validación social + del coach.
--
-- Genérico para cualquier club. Todo el acceso pasa por RPCs SECURITY DEFINER
-- que resuelven la identidad por client_token (mismo patrón que get_player_calendar).
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. Umbral de validación configurable por club ────────────────────────────

ALTER TABLE public.clubs
  ADD COLUMN IF NOT EXISTS mark_validation_threshold int NOT NULL DEFAULT 5;


-- ── 2. player_marks — cada marca cargada por un jugador ──────────────────────
-- club_id se denormaliza para scopear el leaderboard sin joins extra.
-- exercise_key reusa los keys del perfil (back_squat, bench_press, …). Sin FK a
-- un catálogo: el catálogo vive en la app (lib/marks/catalog.ts) y puede crecer
-- sin tocar el schema.

CREATE TABLE IF NOT EXISTS public.player_marks (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id     uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  club_id       uuid NOT NULL REFERENCES public.clubs(id)   ON DELETE CASCADE,
  exercise_key  text NOT NULL,
  value_kg      numeric NOT NULL CHECK (value_kg > 0 AND value_kg < 1000),
  achieved_at   date NOT NULL DEFAULT current_date,
  note          text,
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'validated')),
  validated_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_player_marks_player   ON public.player_marks(player_id);
CREATE INDEX IF NOT EXISTS idx_player_marks_club_ex  ON public.player_marks(club_id, exercise_key);
CREATE INDEX IF NOT EXISTS idx_player_marks_leader   ON public.player_marks(club_id, exercise_key, status, value_kg DESC);


-- ── 3. mark_validations — quién validó cada marca ────────────────────────────
-- validator_player_id → validación de un jugador (rol 'player')
-- validator_user_id   → validación de staff/coach (rol 'coach'), no siempre es player
-- Un validador (player o user) no puede validar la misma marca dos veces.

CREATE TABLE IF NOT EXISTS public.mark_validations (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mark_id             uuid NOT NULL REFERENCES public.player_marks(id) ON DELETE CASCADE,
  validator_role      text NOT NULL CHECK (validator_role IN ('player', 'coach')),
  validator_player_id uuid REFERENCES public.players(id)  ON DELETE CASCADE,
  validator_user_id   uuid REFERENCES auth.users(id)      ON DELETE CASCADE,
  created_at          timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (validator_role = 'player' AND validator_player_id IS NOT NULL) OR
    (validator_role = 'coach'  AND validator_user_id   IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_mark_validations_mark ON public.mark_validations(mark_id);

-- Unicidad por validador (índices parciales — cada rol usa su columna)
CREATE UNIQUE INDEX IF NOT EXISTS uq_mark_val_player
  ON public.mark_validations(mark_id, validator_player_id)
  WHERE validator_player_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_mark_val_user
  ON public.mark_validations(mark_id, validator_user_id)
  WHERE validator_user_id IS NOT NULL;


-- ── 4. Recalcular estado de la marca ante cada cambio de validaciones ────────

CREATE OR REPLACE FUNCTION public.recompute_mark_status()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mark_id      uuid;
  v_club_id      uuid;
  v_threshold    int;
  v_coach_count  int;
  v_player_count int;
  v_new_status   text;
BEGIN
  v_mark_id := COALESCE(NEW.mark_id, OLD.mark_id);

  SELECT club_id INTO v_club_id FROM public.player_marks WHERE id = v_mark_id;
  IF v_club_id IS NULL THEN
    RETURN NULL;  -- la marca fue borrada (cascade) → nada que hacer
  END IF;

  SELECT COALESCE(c.mark_validation_threshold, 5) INTO v_threshold
  FROM public.clubs c WHERE c.id = v_club_id;

  SELECT
    COUNT(*) FILTER (WHERE validator_role = 'coach'),
    COUNT(*) FILTER (WHERE validator_role = 'player')
  INTO v_coach_count, v_player_count
  FROM public.mark_validations WHERE mark_id = v_mark_id;

  IF v_coach_count > 0 OR v_player_count >= v_threshold THEN
    v_new_status := 'validated';
  ELSE
    v_new_status := 'pending';
  END IF;

  UPDATE public.player_marks
  SET status       = v_new_status,
      validated_at = CASE
                       WHEN v_new_status = 'validated' AND validated_at IS NULL THEN now()
                       WHEN v_new_status = 'pending' THEN NULL
                       ELSE validated_at
                     END
  WHERE id = v_mark_id;

  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_recompute_mark_status ON public.mark_validations;
CREATE TRIGGER trg_recompute_mark_status
  AFTER INSERT OR DELETE ON public.mark_validations
  FOR EACH ROW EXECUTE FUNCTION public.recompute_mark_status();


-- ── 5. RLS — todo el acceso pasa por RPCs SECURITY DEFINER ───────────────────
-- Se habilita RLS sin políticas públicas: los clientes no tocan estas tablas
-- directo. Solo el superadmin gestiona a mano.

ALTER TABLE public.player_marks     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mark_validations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "superadmin_manage_player_marks" ON public.player_marks;
CREATE POLICY "superadmin_manage_player_marks" ON public.player_marks
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );

DROP POLICY IF EXISTS "superadmin_manage_mark_validations" ON public.mark_validations;
CREATE POLICY "superadmin_manage_mark_validations" ON public.mark_validations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- HELPER: resolver token → jugador (player_id + club_id)
-- ═══════════════════════════════════════════════════════════════════════════

DROP FUNCTION IF EXISTS public._resolve_player_by_token(text);
CREATE OR REPLACE FUNCTION public._resolve_player_by_token(p_token text)
RETURNS TABLE (player_id uuid, club_id uuid)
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
  SELECT p.id, p.club_id
  FROM public.players p
  WHERE p.client_id = v_client_id
     OR (v_user_id IS NOT NULL AND p.user_id = v_user_id)
  LIMIT 1;
END;
$$;


-- ═══════════════════════════════════════════════════════════════════════════
-- RPCs — API del jugador
-- ═══════════════════════════════════════════════════════════════════════════

-- ── Cargar una marca ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.log_player_mark(
  p_token        text,
  p_exercise_key text,
  p_value_kg     numeric,
  p_achieved_at  date DEFAULT NULL,
  p_note         text DEFAULT NULL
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

  INSERT INTO public.player_marks (player_id, club_id, exercise_key, value_kg, achieved_at, note)
  VALUES (
    v_player_id, v_club_id, p_exercise_key, p_value_kg,
    COALESCE(p_achieved_at, current_date),
    NULLIF(btrim(p_note), '')
  )
  RETURNING id INTO v_mark_id;

  RETURN jsonb_build_object('ok', true, 'mark_id', v_mark_id);
END;
$$;

GRANT EXECUTE ON FUNCTION public.log_player_mark(text, text, numeric, date, text) TO anon, authenticated;


-- ── Borrar una marca propia ──────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.delete_player_mark(p_token text, p_mark_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_player_id uuid;
BEGIN
  SELECT player_id INTO v_player_id FROM public._resolve_player_by_token(p_token);
  IF v_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_a_club_player');
  END IF;

  DELETE FROM public.player_marks
  WHERE id = p_mark_id AND player_id = v_player_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.delete_player_mark(text, uuid) TO anon, authenticated;


-- ── Validar la marca de un compañero (rol 'player') ──────────────────────────
CREATE OR REPLACE FUNCTION public.validate_player_mark(p_token text, p_mark_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_player_id   uuid;
  v_club_id     uuid;
  v_mark_owner  uuid;
  v_mark_club   uuid;
  v_status      text;
BEGIN
  SELECT player_id, club_id INTO v_player_id, v_club_id
  FROM public._resolve_player_by_token(p_token);

  IF v_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_a_club_player');
  END IF;

  SELECT player_id, club_id INTO v_mark_owner, v_mark_club
  FROM public.player_marks WHERE id = p_mark_id;

  IF v_mark_owner IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  IF v_mark_club <> v_club_id THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'different_club');
  END IF;

  IF v_mark_owner = v_player_id THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'cannot_validate_own');
  END IF;

  INSERT INTO public.mark_validations (mark_id, validator_role, validator_player_id)
  VALUES (p_mark_id, 'player', v_player_id)
  ON CONFLICT (mark_id, validator_player_id) WHERE validator_player_id IS NOT NULL
  DO NOTHING;

  SELECT status INTO v_status FROM public.player_marks WHERE id = p_mark_id;

  RETURN jsonb_build_object('ok', true, 'status', v_status);
END;
$$;

GRANT EXECUTE ON FUNCTION public.validate_player_mark(text, uuid) TO anon, authenticated;


-- ── Quitar mi validación (toggle) ────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.unvalidate_player_mark(p_token text, p_mark_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_player_id uuid;
  v_status    text;
BEGIN
  SELECT player_id INTO v_player_id FROM public._resolve_player_by_token(p_token);
  IF v_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_a_club_player');
  END IF;

  DELETE FROM public.mark_validations
  WHERE mark_id = p_mark_id AND validator_player_id = v_player_id;

  SELECT status INTO v_status FROM public.player_marks WHERE id = p_mark_id;
  RETURN jsonb_build_object('ok', true, 'status', v_status);
END;
$$;

GRANT EXECUTE ON FUNCTION public.unvalidate_player_mark(text, uuid) TO anon, authenticated;


-- ── Leaderboard del club por ejercicio (solo marcas validadas) ───────────────
-- Mejor marca validada por jugador, rankeada de mayor a menor.
DROP FUNCTION IF EXISTS public.get_club_leaderboard(text, text);
CREATE OR REPLACE FUNCTION public.get_club_leaderboard(p_token text, p_exercise_key text)
RETURNS TABLE (
  player_id    uuid,
  full_name    text,
  avatar_url   text,
  value_kg     numeric,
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
      m.player_id, m.value_kg, m.achieved_at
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
    b.achieved_at,
    (p.id = v_player_id) AS is_me
  FROM best b
  JOIN public.players p ON p.id = b.player_id
  LEFT JOIN public.clients cl ON cl.id = p.client_id
  ORDER BY b.value_kg DESC, b.achieved_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_leaderboard(text, text) TO anon, authenticated;


-- ── Mis marcas (todas, con estado + conteo de validaciones) ──────────────────
DROP FUNCTION IF EXISTS public.get_my_club_marks(text);
CREATE OR REPLACE FUNCTION public.get_my_club_marks(p_token text)
RETURNS TABLE (
  id                uuid,
  exercise_key      text,
  value_kg          numeric,
  achieved_at       date,
  status            text,
  player_validations int,
  coach_validated   boolean,
  threshold         int,
  created_at        timestamptz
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


-- ── Marcas de compañeros pendientes de validar (que yo todavía no validé) ────
DROP FUNCTION IF EXISTS public.get_marks_to_validate(text);
CREATE OR REPLACE FUNCTION public.get_marks_to_validate(p_token text)
RETURNS TABLE (
  id                 uuid,
  player_id          uuid,
  full_name          text,
  avatar_url         text,
  exercise_key       text,
  value_kg           numeric,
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
