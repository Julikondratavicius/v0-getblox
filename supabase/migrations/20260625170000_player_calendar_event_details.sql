-- Extiende la agenda del jugador para mostrar detalle de eventos en la app.
-- No cambia permisos: el token del alumno sigue resolviendo la visibilidad.

DROP FUNCTION IF EXISTS public.get_player_calendar(text, timestamptz, timestamptz);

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
  description text,
  starts_at   timestamptz,
  ends_at     timestamptz,
  location    text,
  opponent    text,
  is_home     boolean,
  competition text,
  club_name   text,
  squad_name  text,
  plan_items  jsonb
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_client_id uuid;
  v_user_id   uuid;
BEGIN
  SELECT c.id, c.user_id INTO v_client_id, v_user_id
  FROM   public.clients c
  WHERE  c.client_token = p_token
  LIMIT  1;

  IF v_client_id IS NULL THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT
    e.id, e.club_id, e.squad_id, e.type::text, e.title, e.description,
    e.starts_at, e.ends_at, e.location,
    e.opponent, e.is_home, e.competition,
    cl.name AS club_name,
    sq.name AS squad_name,
    COALESCE(e.plan_items, '[]'::jsonb) AS plan_items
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

NOTIFY pgrst, 'reload schema';
