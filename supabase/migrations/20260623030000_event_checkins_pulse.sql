-- ═══════════════════════════════════════════════════════════════════════════
-- PULSE — check-in post-evento del atleta
--
-- Después de un evento deportivo (entrenamiento/partido), el jugador recibe en
-- su app una card que pregunta RPE + sensación. Captura carga percibida y
-- bienestar por bloque de entrenamiento → dataset longitudinal para el coach.
--
-- Clave del check-in: last_event_id (el evento de CIERRE del bloque). Eventos
-- continuos (gap ≤ 2h) se agrupan en un bloque del lado cliente; el server solo
-- guarda la respuesta keyed por el evento de cierre.
--
-- El atleta no tiene workspace_memberships ni login: todo va por client_token
-- vía RPCs SECURITY DEFINER. El staff lee la tabla por RLS para la vista coach.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.event_checkins (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id     uuid NOT NULL REFERENCES public.players(id)      ON DELETE CASCADE,
  club_id       uuid NOT NULL REFERENCES public.clubs(id)        ON DELETE CASCADE,
  last_event_id uuid NOT NULL REFERENCES public.club_events(id)  ON DELETE CASCADE,

  event_type    text NOT NULL,
  rpe           smallint CHECK (rpe BETWEEN 1 AND 10),
  feeling       smallint CHECK (feeling BETWEEN 1 AND 5),
  note          text,
  status        text NOT NULL CHECK (status IN ('responded', 'skipped')),

  responded_at  timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now(),

  UNIQUE (player_id, last_event_id)
);

CREATE INDEX IF NOT EXISTS idx_event_checkins_player ON public.event_checkins(player_id);
CREATE INDEX IF NOT EXISTS idx_event_checkins_club   ON public.event_checkins(club_id);
CREATE INDEX IF NOT EXISTS idx_event_checkins_event  ON public.event_checkins(last_event_id);

ALTER TABLE public.event_checkins ENABLE ROW LEVEL SECURITY;

-- Staff del club ve los check-ins de su club (para la vista coach)
DROP POLICY IF EXISTS "staff_view_checkins" ON public.event_checkins;
CREATE POLICY "staff_view_checkins" ON public.event_checkins
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id = auth.uid() AND workspace_type = 'club' AND workspace_id = event_checkins.club_id
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_checkins" ON public.event_checkins;
CREATE POLICY "superadmin_manage_checkins" ON public.event_checkins
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── RPC: check-ins existentes del jugador (para gatear la card) ───────────────
-- Devuelve, por bloque ya resuelto (last_event_id), qué se respondió/omitió.

CREATE OR REPLACE FUNCTION public.get_player_checkins(
  p_token text,
  p_from  timestamptz,
  p_to    timestamptz
)
RETURNS TABLE (
  last_event_id uuid,
  status        text,
  rpe           smallint,
  feeling       smallint
)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT ec.last_event_id, ec.status, ec.rpe, ec.feeling
  FROM   public.event_checkins ec
  JOIN   public.players p ON p.id = ec.player_id
  JOIN   public.clients c
    ON   (p.client_id = c.id OR (c.user_id IS NOT NULL AND p.user_id = c.user_id))
  JOIN   public.club_events e ON e.id = ec.last_event_id
  WHERE  c.client_token = p_token
    AND  e.starts_at >= p_from
    AND  e.starts_at <  p_to;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_checkins(text, timestamptz, timestamptz) TO anon, authenticated;


-- ── RPC: enviar / omitir un check-in ─────────────────────────────────────────
-- Resuelve token → player (validando que pertenezca al club del evento) y hace
-- upsert. p_status = 'responded' (con rpe/feeling) o 'skipped'.

CREATE OR REPLACE FUNCTION public.submit_event_checkin(
  p_token         text,
  p_last_event_id uuid,
  p_rpe           smallint,
  p_feeling       smallint,
  p_note          text,
  p_status        text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_player_id uuid;
  v_club_id   uuid;
  v_type      text;
BEGIN
  IF p_status NOT IN ('responded', 'skipped') THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'bad_status');
  END IF;

  -- El player debe pertenecer al club del evento de cierre
  SELECT p.id, p.club_id, e.type::text
  INTO   v_player_id, v_club_id, v_type
  FROM   public.players p
  JOIN   public.clients c
    ON   (p.client_id = c.id OR (c.user_id IS NOT NULL AND p.user_id = c.user_id))
  JOIN   public.club_events e ON e.id = p_last_event_id AND e.club_id = p.club_id
  WHERE  c.client_token = p_token
  LIMIT  1;

  IF v_player_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  INSERT INTO public.event_checkins
    (player_id, club_id, last_event_id, event_type, rpe, feeling, note, status, responded_at)
  VALUES (
    v_player_id, v_club_id, p_last_event_id, v_type,
    CASE WHEN p_status = 'responded' THEN p_rpe     ELSE NULL END,
    CASE WHEN p_status = 'responded' THEN p_feeling ELSE NULL END,
    CASE WHEN p_status = 'responded' THEN NULLIF(btrim(p_note), '') ELSE NULL END,
    p_status, now()
  )
  ON CONFLICT (player_id, last_event_id) DO UPDATE SET
    rpe          = EXCLUDED.rpe,
    feeling      = EXCLUDED.feeling,
    note         = EXCLUDED.note,
    status       = EXCLUDED.status,
    responded_at = now();

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.submit_event_checkin(text, uuid, smallint, smallint, text, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
