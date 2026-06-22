-- Completa la vinculación jugador -> client en la API de roster.
-- No edita migraciones previas: recrea el RPC con la nueva columna client_id.

DROP FUNCTION IF EXISTS public.get_club_roster(uuid);

CREATE OR REPLACE FUNCTION public.get_club_roster(p_club_id uuid)
RETURNS TABLE (
  player_id            uuid,
  client_id            uuid,
  full_name            text,
  jersey_number        int,
  playing_position     text,
  player_status        text,
  federation_status    text,
  federation_expiry    date,
  current_squad_id     uuid,
  current_squad_name   text,
  position_group_names text[]
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  IF NOT public.is_club_member(p_club_id) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
      p.id,
      p.client_id,
      p.full_name,
      p.jersey_number,
      p.playing_position,
      p.player_status,
      p.federation_status,
      p.federation_expiry,
      p.current_squad_id,
      sq.name,
      COALESCE(
        ARRAY_AGG(DISTINCT pg.name) FILTER (WHERE pg.name IS NOT NULL),
        '{}'::text[]
      )
    FROM public.players p
    JOIN public.squads sq ON sq.id = p.current_squad_id
    LEFT JOIN public.player_position_group ppg
           ON ppg.player_id = p.id AND ppg.unassigned_at IS NULL
    LEFT JOIN public.position_groups pg ON pg.id = ppg.position_group_id
    WHERE p.club_id = p_club_id
    GROUP BY
      p.id, p.client_id, p.full_name, p.jersey_number, p.playing_position,
      p.player_status, p.federation_status, p.federation_expiry,
      p.current_squad_id, sq.name
    ORDER BY p.full_name;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_roster(uuid) TO authenticated;
