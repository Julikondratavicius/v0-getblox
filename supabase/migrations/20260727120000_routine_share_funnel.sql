-- Link de rutina compartible: embudo hacia login + self-assign.
--
-- Reemplaza el visor legacy "entrenar sin login" (/blox/r/[token]) por un flujo
-- donde el atleta que abre el link se identifica (login o registro por DNI) y la
-- rutina se le asigna sola (respetando fecha de inicio y duración). El coach
-- comparte el link en su grupo de WhatsApp.
--
-- Idempotente — se corre a mano en Supabase (ver memoria supabase-manual-sql).

-- 1) Flag para revocar el link sin perder el token.
ALTER TABLE public.routines
  ADD COLUMN IF NOT EXISTS share_enabled boolean NOT NULL DEFAULT true;

-- 2) Un token único por rutina (parcial: solo donde hay token).
CREATE UNIQUE INDEX IF NOT EXISTS routines_share_token_key
  ON public.routines (share_token) WHERE share_token IS NOT NULL;

-- 3) SEGURIDAD: sacar la policy legacy que exponía TODA rutina con share_token a
--    cualquiera con la anon key, sin siquiera conocer el token. El flujo nuevo
--    lee solo por RPC SECURITY DEFINER validando el token exacto.
DROP POLICY IF EXISTS "routines: public share link" ON public.routines;

-- 4) Datos públicos mínimos del link (hero pre-login). NO expone los ejercicios,
--    solo lo justo para generar contexto/deseo antes de pedir identificarse.
CREATE OR REPLACE FUNCTION public.get_routine_share_public(p_token text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_routine   record;
  v_days      int;
  v_exercises int;
  v_coach     text;
  v_club      text;
BEGIN
  SELECT r.* INTO v_routine
  FROM public.routines r
  WHERE r.share_token = p_token
    AND r.share_enabled IS TRUE
    AND r.status <> 'archived'
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT count(*) INTO v_days
  FROM public.routine_days d
  WHERE d.routine_id = v_routine.id;

  SELECT count(*) INTO v_exercises
  FROM public.routine_exercises e
  JOIN public.routine_sections s ON s.id = e.section_id
  JOIN public.routine_days d     ON d.id = s.day_id
  WHERE d.routine_id = v_routine.id;

  SELECT t.name INTO v_coach
  FROM public.trainers t
  WHERE t.id = v_routine.trainer_id;

  IF v_routine.club_id IS NOT NULL THEN
    SELECT c.name INTO v_club
    FROM public.clubs c
    WHERE c.id = v_routine.club_id;
  END IF;

  RETURN json_build_object(
    'name',           v_routine.name,
    'duration_weeks', v_routine.duration_weeks,
    'day_count',      v_days,
    'exercise_count', v_exercises,
    'coach_name',     v_coach,
    'club_name',      v_club
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_routine_share_public(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
