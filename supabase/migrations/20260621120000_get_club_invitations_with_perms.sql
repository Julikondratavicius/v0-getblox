-- Extiende get_club_invitations para retornar también los permisos
-- (necesario para el modal de editar staff en el panel superadmin)
-- DROP primero porque cambia la firma de retorno (Postgres no permite
-- CREATE OR REPLACE cuando cambia el tipo devuelto)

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
  IF NOT EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true) THEN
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

-- RPC para revocar/eliminar un miembro del staff de un club (solo superadmin)
CREATE OR REPLACE FUNCTION public.revoke_club_staff(p_invitation_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inv record;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'access_denied');
  END IF;

  SELECT * INTO v_inv FROM public.club_invitations WHERE id = p_invitation_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  -- Marcar invitación como revocada
  UPDATE public.club_invitations SET status = 'revoked' WHERE id = p_invitation_id;

  -- Si ya había aceptado, eliminar del squad_staff y workspace_memberships
  IF v_inv.status = 'accepted' THEN
    DELETE FROM public.squad_staff ss
    USING public.squads sq
    WHERE ss.squad_id = sq.id
      AND sq.club_id  = v_inv.club_id
      AND ss.user_id  = (SELECT id FROM auth.users WHERE lower(email) = lower(v_inv.email) LIMIT 1);

    DELETE FROM public.workspace_memberships
    WHERE workspace_type = 'club'
      AND workspace_id   = v_inv.club_id
      AND user_id        = (SELECT id FROM auth.users WHERE lower(email) = lower(v_inv.email) LIMIT 1);
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.revoke_club_staff(uuid) TO authenticated;

-- RPC para editar rol y permisos de un miembro del staff (solo superadmin)
CREATE OR REPLACE FUNCTION public.update_club_staff(
  p_invitation_id                  uuid,
  p_role                           text,
  p_can_view_medical               boolean,
  p_can_view_tactical              boolean,
  p_can_edit_roster                boolean,
  p_can_invite_staff               boolean,
  p_can_create_match_events        boolean,
  p_can_create_training_events     boolean,
  p_can_create_gym_events          boolean,
  p_can_create_travel_events       boolean,
  p_can_create_institutional_events boolean
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inv record;
  v_user_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'access_denied');
  END IF;

  SELECT * INTO v_inv FROM public.club_invitations WHERE id = p_invitation_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  -- Actualizar la invitación
  UPDATE public.club_invitations SET
    role                            = p_role::staff_role,
    can_view_medical                = p_can_view_medical,
    can_view_tactical               = p_can_view_tactical,
    can_edit_roster                 = p_can_edit_roster,
    can_invite_staff                = p_can_invite_staff,
    can_create_match_events         = p_can_create_match_events,
    can_create_training_events      = p_can_create_training_events,
    can_create_gym_events           = p_can_create_gym_events,
    can_create_travel_events        = p_can_create_travel_events,
    can_create_institutional_events = p_can_create_institutional_events
  WHERE id = p_invitation_id;

  -- Si el staff ya aceptó, actualizar también squad_staff
  IF v_inv.status = 'accepted' THEN
    SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(v_inv.email) LIMIT 1;

    IF v_user_id IS NOT NULL THEN
      UPDATE public.squad_staff ss SET
        role                            = p_role::staff_role,
        can_view_medical                = p_can_view_medical,
        can_view_tactical               = p_can_view_tactical,
        can_edit_roster                 = p_can_edit_roster,
        can_invite_staff                = p_can_invite_staff,
        can_create_match_events         = p_can_create_match_events,
        can_create_training_events      = p_can_create_training_events,
        can_create_gym_events           = p_can_create_gym_events,
        can_create_travel_events        = p_can_create_travel_events,
        can_create_institutional_events = p_can_create_institutional_events
      FROM public.squads sq
      WHERE ss.squad_id = sq.id
        AND sq.club_id  = v_inv.club_id
        AND ss.user_id  = v_user_id;

      UPDATE public.workspace_memberships SET role = p_role
      WHERE workspace_type = 'club'
        AND workspace_id   = v_inv.club_id
        AND user_id        = v_user_id;
    END IF;
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_club_staff(uuid, text, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean, boolean) TO authenticated;

NOTIFY pgrst, 'reload schema';
