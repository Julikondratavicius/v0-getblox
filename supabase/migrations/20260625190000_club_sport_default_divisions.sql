-- Divisiones deportivas por defecto para clubes.
--
-- Hasta ahora el sistema auto-creaba solo el squad padre "Plantel". Para operar
-- clubes reales, el calendario y el alta de jugadores necesitan divisiones
-- hijas segun deporte, sin depender de scripts manuales por club.

CREATE OR REPLACE FUNCTION public.default_division_names_for_sport(p_sport text)
RETURNS text[]
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN lower(coalesce(p_sport, '')) IN ('rugby') THEN ARRAY['Primera', 'Reserva', 'Pre-reserva A', 'Pre-reserva B']::text[]
    WHEN lower(coalesce(p_sport, '')) IN ('futbol', 'soccer') THEN ARRAY['Primera', 'Reserva', 'Sub 20', 'Sub 18']::text[]
    WHEN lower(coalesce(p_sport, '')) IN ('hockey') THEN ARRAY['Primera', 'Intermedia', 'Quinta', 'Sexta']::text[]
    WHEN lower(coalesce(p_sport, '')) IN ('basquet', 'basket', 'basketball') THEN ARRAY['Primera', 'Reserva', 'U19', 'U17']::text[]
    ELSE ARRAY[]::text[]
  END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_club_sport_divisions(p_club_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_parent_id uuid;
  v_sport text;
  v_division text;
  v_divisions text[];
BEGIN
  v_parent_id := public.ensure_club_squad(p_club_id);

  SELECT coalesce(c.sport[1], 'General')
  INTO v_sport
  FROM public.clubs c
  WHERE c.id = p_club_id;

  v_divisions := public.default_division_names_for_sport(v_sport);

  -- Migracion suave para el seed viejo de rugby.
  IF lower(coalesce(v_sport, '')) = 'rugby'
     AND EXISTS (
       SELECT 1 FROM public.squads
       WHERE club_id = p_club_id
         AND parent_squad_id = v_parent_id
         AND lower(name) = 'pre-reserva'
     )
     AND NOT EXISTS (
       SELECT 1 FROM public.squads
       WHERE club_id = p_club_id
         AND parent_squad_id = v_parent_id
         AND lower(name) = 'pre-reserva a'
     ) THEN
    UPDATE public.squads
    SET name = 'Pre-reserva A'
    WHERE club_id = p_club_id
      AND parent_squad_id = v_parent_id
      AND lower(name) = 'pre-reserva';
  END IF;

  FOREACH v_division IN ARRAY v_divisions LOOP
    INSERT INTO public.squads (club_id, name, sport, parent_squad_id)
    SELECT p_club_id, v_division, coalesce(v_sport, 'General'), v_parent_id
    WHERE NOT EXISTS (
      SELECT 1
      FROM public.squads s
      WHERE s.club_id = p_club_id
        AND s.parent_squad_id = v_parent_id
        AND lower(s.name) = lower(v_division)
    );
  END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION public.default_division_names_for_sport(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_club_sport_divisions(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.create_default_squad()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.ensure_club_sport_divisions(NEW.id);
  RETURN NEW;
END;
$$;

-- Backfill para clubes ya creados.
SELECT public.ensure_club_sport_divisions(c.id)
FROM public.clubs c;

CREATE OR REPLACE FUNCTION public.get_club_squads(p_club_id uuid)
RETURNS TABLE (
  squad_id        uuid,
  squad_name      text,
  parent_squad_id uuid,
  player_count    bigint
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_is_superadmin boolean := false;
BEGIN
  SELECT coalesce(t.is_superadmin, false)
  INTO v_is_superadmin
  FROM public.trainers t
  WHERE t.id = auth.uid();

  IF NOT public.is_club_member(p_club_id) AND NOT v_is_superadmin THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
      sq.id,
      sq.name,
      sq.parent_squad_id,
      COUNT(p.id) AS player_count
    FROM public.squads sq
    LEFT JOIN public.players p ON p.current_squad_id = sq.id
    WHERE sq.club_id = p_club_id
    GROUP BY sq.id, sq.name, sq.parent_squad_id
    ORDER BY
      CASE WHEN sq.parent_squad_id IS NULL THEN 0 ELSE 1 END,
      CASE lower(sq.name)
        WHEN 'plantel' THEN 0
        WHEN 'plantel superior' THEN 0
        WHEN 'primera' THEN 1
        WHEN 'intermedia' THEN 2
        WHEN 'reserva' THEN 2
        WHEN 'pre-reserva' THEN 3
        WHEN 'pre-reserva a' THEN 3
        WHEN 'pre-reserva b' THEN 4
        WHEN 'sub 20' THEN 5
        WHEN 'u19' THEN 5
        WHEN 'sub 18' THEN 6
        WHEN 'u17' THEN 6
        WHEN 'quinta' THEN 7
        WHEN 'sexta' THEN 8
        ELSE 50
      END,
      sq.name;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_squads(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
