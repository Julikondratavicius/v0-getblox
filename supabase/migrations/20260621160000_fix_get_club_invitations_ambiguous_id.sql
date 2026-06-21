-- Fix: 42702 column reference "id" is ambiguous en get_club_invitations.
-- La causa: RETURNS TABLE (id uuid, ...) crea una variable PL/pgSQL llamada
-- "id" que choca con trainers.id en la subquery del check de superadmin.
-- Fix: alias de tabla en la subquery para calificar explícitamente.

DROP FUNCTION IF EXISTS public.get_club_invitations(uuid);

CREATE FUNCTION public.get_club_invitations(p_club_id uuid)
RETURNS TABLE (
  id                              uuid,
  email                           text,
  role                            text,
  status                          text,
  created_at                      timestamptz,
  accepted_at                     timestamptz,
  can_view_medical                boolean,
  can_view_tactical               boolean,
  can_edit_roster                 boolean,
  can_invite_staff                boolean,
  can_create_match_events         boolean,
  can_create_training_events      boolean,
  can_create_gym_events           boolean,
  can_create_travel_events        boolean,
  can_create_institutional_events boolean
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  -- Usar alias "t" para evitar ambigüedad con la variable de salida "id"
  IF NOT EXISTS (
    SELECT 1 FROM public.trainers t
    WHERE t.id = auth.uid() AND t.is_superadmin = true
  ) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
      ci.id, ci.email, ci.role::text, ci.status, ci.created_at, ci.accepted_at,
      ci.can_view_medical, ci.can_view_tactical, ci.can_edit_roster, ci.can_invite_staff,
      ci.can_create_match_events, ci.can_create_training_events, ci.can_create_gym_events,
      ci.can_create_travel_events, ci.can_create_institutional_events
    FROM  public.club_invitations ci
    WHERE ci.club_id = p_club_id
    ORDER BY ci.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_invitations(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
