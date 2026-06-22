-- Optimiza la carga del calendario filtrando rango/tipo/sub-plantel en Postgres.

CREATE INDEX IF NOT EXISTS idx_club_events_club_starts_at
  ON public.club_events(club_id, starts_at);

CREATE OR REPLACE FUNCTION public.get_visible_events_range(
  p_user_id uuid,
  p_club_id uuid,
  p_from timestamptz DEFAULT NULL,
  p_to timestamptz DEFAULT NULL,
  p_squad_id uuid DEFAULT NULL,
  p_type text DEFAULT NULL
)
RETURNS SETOF public.club_events AS $$
  SELECT e.*
  FROM   public.club_events e
  WHERE  e.club_id = p_club_id
    AND  (p_from IS NULL OR e.starts_at >= p_from)
    AND  (p_to IS NULL OR e.starts_at <= p_to)
    AND  (p_squad_id IS NULL OR e.squad_id = p_squad_id OR e.squad_id IS NULL)
    AND  (p_type IS NULL OR e.type::text = p_type)
    AND (
      EXISTS (
        SELECT 1
        FROM   public.squad_staff ss
        JOIN   public.squads sq ON sq.id = ss.squad_id
        WHERE  ss.user_id = p_user_id
          AND  sq.club_id = p_club_id
      )
      OR
      EXISTS (
        SELECT 1
        FROM   public.players pl
        WHERE  pl.user_id = p_user_id
          AND  pl.current_squad_id = e.squad_id
          AND  pl.club_id = p_club_id
      )
      OR
      e.type = 'institucional'
      OR
      EXISTS (
        SELECT 1
        FROM   public.event_call_ups ecu
        JOIN   public.players pl ON pl.id = ecu.player_id
        WHERE  pl.user_id = p_user_id
          AND  pl.club_id = p_club_id
          AND  ecu.event_id = e.id
      )
    )
  ORDER BY e.starts_at;
$$ LANGUAGE sql STABLE;

GRANT EXECUTE ON FUNCTION public.get_visible_events_range(uuid, uuid, timestamptz, timestamptz, uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_visible_events_range(uuid, uuid, timestamptz, timestamptz, uuid, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
