-- Motor de racha SEMANAL del atleta + registro de hitos server-side.
--
-- Semántica (decisión de producto, no tocar sin revisar):
--   · Semana = lunes a domingo en hora argentina.
--   · Semana cumplida = días DISTINTOS con sesión >= meta del coach
--     (clients.training_days_per_week). Dos sesiones el mismo día cuentan una.
--   · Semana protegida = sin rutina asignada vigente esa semana (gap entre
--     rutinas, vacaciones del plan): se saltea, ni suma ni rompe la racha.
--   · Racha = semanas cumplidas consecutivas hacia atrás. La semana en curso
--     suma solo cuando ya está cumplida.
--   · Sin meta cargada → sin racha (goal null): la app muestra solo el conteo.
--
-- Idempotente: se puede correr más de una vez sin efectos colaterales.

-- ── Hitos del atleta (qué celebraciones ya vio, compartido web + mobile) ──────
CREATE TABLE IF NOT EXISTS public.athlete_milestones (
  id           uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id    uuid        NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  milestone_id text        NOT NULL,
  achieved_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, milestone_id)
);

COMMENT ON TABLE public.athlete_milestones IS
  'Hitos de gamificación ya celebrados por atleta (primera sesión, rachas, etc.). Un hito se celebra una sola vez.';

CREATE INDEX IF NOT EXISTS athlete_milestones_client_id_idx
  ON public.athlete_milestones (client_id);

-- RLS: deny-all. Solo la API (service_role) lee/escribe hitos.
ALTER TABLE public.athlete_milestones ENABLE ROW LEVEL SECURITY;

-- ── Estado semanal del atleta ────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_athlete_week_state(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  tz CONSTANT text := 'America/Argentina/Buenos_Aires';
  v_client_id       uuid;
  v_goal            int;
  v_today           date;
  v_week_start      date;
  v_week_sessions   int := 0;
  v_streak          int := 0;
  v_counts          jsonb;
  v_oldest          date;
  v_wk              date;
  v_cnt             int;
  v_covered         boolean;
  v_current_covered boolean := true;
  v_trained_days    jsonb := '[]'::jsonb;
BEGIN
  SELECT c.id,
         NULLIF(regexp_replace(COALESCE(c.training_days_per_week, ''), '\D', '', 'g'), '')::int
    INTO v_client_id, v_goal
    FROM public.clients c
   WHERE c.client_token = p_token
   LIMIT 1;

  IF v_client_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_token');
  END IF;

  -- Meta absurda (>7) se ignora: mejor sin racha que con una racha imposible.
  IF v_goal IS NOT NULL AND (v_goal < 1 OR v_goal > 7) THEN
    v_goal := NULL;
  END IF;

  v_today      := (now() AT TIME ZONE tz)::date;
  v_week_start := (date_trunc('week', v_today::timestamp))::date;

  -- Días entrenados agrupados por semana (ventana de 2 años).
  SELECT jsonb_object_agg(wk::text, cnt), min(wk)
    INTO v_counts, v_oldest
    FROM (
      SELECT (date_trunc('week', d::timestamp))::date AS wk, count(*) AS cnt
        FROM (
          SELECT DISTINCT (sl.logged_at AT TIME ZONE tz)::date AS d
            FROM public.session_logs sl
           WHERE sl.client_id = v_client_id
             AND sl.logged_at > now() - interval '110 weeks'
        ) days
       GROUP BY 1
    ) weekly;

  v_week_sessions := COALESCE((v_counts ->> v_week_start::text)::int, 0);

  -- Fechas entrenadas de la semana en curso (para pintar los puntos L-D).
  SELECT COALESCE(jsonb_agg(DISTINCT to_char((sl.logged_at AT TIME ZONE tz)::date, 'YYYY-MM-DD')), '[]'::jsonb)
    INTO v_trained_days
    FROM public.session_logs sl
   WHERE sl.client_id = v_client_id
     AND (sl.logged_at AT TIME ZONE tz)::date >= v_week_start;

  -- ¿La semana en curso tiene rutina vigente? (si no, la UI baja el tono).
  SELECT EXISTS (
    SELECT 1
      FROM public.routine_assignments ra
     WHERE ra.client_id = v_client_id
       AND (ra.assigned_at AT TIME ZONE tz)::date <= v_week_start + 6
       AND (LEAST(COALESCE(ra.unassigned_at, 'infinity'::timestamptz),
                  COALESCE(ra.end_date,      'infinity'::timestamptz)) AT TIME ZONE tz)::date >= v_week_start
  ) INTO v_current_covered;

  IF v_goal IS NOT NULL AND v_counts IS NOT NULL THEN
    IF v_week_sessions >= v_goal THEN
      v_streak := 1;
    END IF;

    v_wk := v_week_start - 7;
    WHILE v_wk >= v_oldest LOOP
      v_cnt := COALESCE((v_counts ->> v_wk::text)::int, 0);
      IF v_cnt >= v_goal THEN
        v_streak := v_streak + 1;
      ELSE
        SELECT EXISTS (
          SELECT 1
            FROM public.routine_assignments ra
           WHERE ra.client_id = v_client_id
             AND (ra.assigned_at AT TIME ZONE tz)::date <= v_wk + 6
             AND (LEAST(COALESCE(ra.unassigned_at, 'infinity'::timestamptz),
                        COALESCE(ra.end_date,      'infinity'::timestamptz)) AT TIME ZONE tz)::date >= v_wk
        ) INTO v_covered;
        -- Con rutina vigente y semana incumplida → la racha se corta acá.
        -- Sin rutina vigente → semana protegida: se saltea y seguimos mirando atrás.
        IF v_covered THEN
          EXIT;
        END IF;
      END IF;
      v_wk := v_wk - 7;
    END LOOP;
  END IF;

  RETURN jsonb_build_object(
    'ok',             true,
    'goal',           v_goal,
    'week_start',     v_week_start,
    'week_sessions',  v_week_sessions,
    'week_done',      v_goal IS NOT NULL AND v_week_sessions >= v_goal,
    'streak_weeks',   v_streak,
    'week_protected', NOT v_current_covered,
    'trained_days',   v_trained_days
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_athlete_week_state(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
