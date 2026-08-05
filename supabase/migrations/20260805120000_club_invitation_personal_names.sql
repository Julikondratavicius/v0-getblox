-- BLOX Clubs — nombre y apellido en invitaciones de staff.
--
-- El superadmin carga estos datos junto con el email. Se usan como semilla del
-- perfil personal al crear/aceptar la cuenta, sin pisar perfiles existentes.

ALTER TABLE public.club_invitations
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS last_name  text;

COMMENT ON COLUMN public.club_invitations.first_name IS
  'Nombre cargado por el administrador al invitar al miembro del staff.';

COMMENT ON COLUMN public.club_invitations.last_name IS
  'Apellido cargado por el administrador al invitar al miembro del staff.';

-- La pantalla pública de aceptación necesita estos datos para presentar la
-- invitación y sembrar el perfil cuando la cuenta todavía no tiene un nombre.
CREATE OR REPLACE FUNCTION public.get_club_invite_preview(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'ok',              true,
    'email',           ci.email,
    'first_name',      ci.first_name,
    'last_name',       ci.last_name,
    'club_name',       c.name,
    'club_slug',       c.slug,
    'role',            ci.role,
    'invited_by_name', COALESCE(t.name, u.email),
    'status',          ci.status
  )
  INTO v_result
  FROM   public.club_invitations ci
  JOIN   public.clubs c ON c.id = ci.club_id
  LEFT JOIN auth.users u ON u.id = ci.invited_by
  LEFT JOIN public.trainers t ON t.id = ci.invited_by
  WHERE  ci.token = p_token;

  RETURN COALESCE(v_result, jsonb_build_object('ok', false, 'reason', 'not_found'));
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_invite_preview(text) TO authenticated, anon;

-- El superadmin lista invitaciones mediante este RPC; se recrea para exponer
-- los campos nuevos conservando la firma y permisos vigentes.
DROP FUNCTION IF EXISTS public.get_club_invitations(uuid);

CREATE FUNCTION public.get_club_invitations(p_club_id uuid)
RETURNS TABLE (
  id                              uuid,
  first_name                      text,
  last_name                       text,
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
  IF NOT EXISTS (
    SELECT 1 FROM public.trainers t
    WHERE t.id = auth.uid() AND t.is_superadmin = true
  ) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
      ci.id, ci.first_name, ci.last_name, ci.email, ci.role::text, ci.status,
      ci.created_at, ci.accepted_at,
      ci.can_view_medical, ci.can_view_tactical, ci.can_edit_roster, ci.can_invite_staff,
      ci.can_create_match_events, ci.can_create_training_events, ci.can_create_gym_events,
      ci.can_create_travel_events, ci.can_create_institutional_events
    FROM public.club_invitations ci
    WHERE ci.club_id = p_club_id
    ORDER BY ci.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_invitations(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
