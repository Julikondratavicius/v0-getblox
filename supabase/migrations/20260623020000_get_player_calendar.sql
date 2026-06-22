-- ═══════════════════════════════════════════════════════════════════════════
-- Calendario del jugador — visibilidad de eventos del plantel en la app del atleta
--
-- El jugador entra a la app vía /c/<client_token> (sin login, sin cuenta nueva).
-- NO tiene workspace_memberships (eso es solo para staff), así que la RLS de
-- club_events lo bloquearía. Este RPC SECURITY DEFINER resuelve la identidad por
-- token y devuelve los eventos visibles para ese jugador.
--
-- Genérico para CUALQUIER club: resuelve el club y el plantel del propio jugador,
-- no hay nada hardcodeado. Si mañana entra un club nuevo, funciona solo.
--
-- Visibilidad de un evento para el jugador:
--   • squad_id IS NULL                          → evento de todo el club
--   • squad_id = current_squad_id del jugador   → evento de su división
--   • squad_id = plantel padre de su división   → evento del Plantel Superior
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.get_player_calendar(
  p_token text,
  p_from  timestamptz,
  p_to    timestamptz
)
RETURNS TABLE (
  id          uuid,
  club_id     uuid,
  squad_id    uuid,
  type        text,
  title       text,
  starts_at   timestamptz,
  ends_at     timestamptz,
  location    text,
  opponent    text,
  is_home     boolean,
  competition text,
  club_name   text,
  squad_name  text
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_client_id uuid;
  v_user_id   uuid;
BEGIN
  -- Resolver token → client (el link permanente del alumno)
  SELECT c.id, c.user_id INTO v_client_id, v_user_id
  FROM   public.clients c
  WHERE  c.client_token = p_token
  LIMIT  1;

  IF v_client_id IS NULL THEN
    RETURN;  -- token inválido → sin eventos
  END IF;

  RETURN QUERY
  SELECT
    e.id, e.club_id, e.squad_id, e.type::text, e.title,
    e.starts_at, e.ends_at, e.location,
    e.opponent, e.is_home, e.competition,
    cl.name AS club_name,
    sq.name AS squad_name
  FROM public.players p
  JOIN public.club_events e
    ON  e.club_id = p.club_id
    AND (
      e.squad_id IS NULL
      OR e.squad_id = p.current_squad_id
      OR e.squad_id = (
        SELECT s.parent_squad_id FROM public.squads s WHERE s.id = p.current_squad_id
      )
    )
  JOIN public.clubs  cl ON cl.id = e.club_id
  LEFT JOIN public.squads sq ON sq.id = e.squad_id
  WHERE (
      p.client_id = v_client_id
      OR (v_user_id IS NOT NULL AND p.user_id = v_user_id)
    )
    AND e.starts_at >= p_from
    AND e.starts_at <  p_to
  ORDER BY e.starts_at ASC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_player_calendar(text, timestamptz, timestamptz) TO anon, authenticated;


-- ── Helper: ¿este token corresponde a un jugador de algún club? ──────────────
-- Para gatear la UI (mostrar el tab Agenda / la sección "Esta semana" solo a
-- jugadores de club, no a clientes normales del coach).

CREATE OR REPLACE FUNCTION public.player_has_club(p_token text)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.clients c
    JOIN public.players p
      ON p.client_id = c.id
      OR (c.user_id IS NOT NULL AND p.user_id = c.user_id)
    WHERE c.client_token = p_token
  );
$$;

GRANT EXECUTE ON FUNCTION public.player_has_club(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
