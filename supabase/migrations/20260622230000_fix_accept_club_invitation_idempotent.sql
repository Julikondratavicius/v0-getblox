-- Hace accept_club_invitation idempotente para re-registros.
--
-- Problema anterior: el RPC solo procesaba invitaciones con status='pending'.
-- Si un usuario borraba su cuenta y re-creaba, la invitación seguía como
-- 'accepted' y el RPC devolvía error — nunca creaba workspace_memberships
-- para el nuevo usuario.
--
-- Fix: acepta también invitaciones ya aceptadas. La creación de
-- workspace_memberships y squad_staff ya era ON CONFLICT DO NOTHING
-- (idempotente), y el UPDATE de status solo actualiza si está 'pending'.

CREATE OR REPLACE FUNCTION public.accept_club_invitation(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inv    record;
  v_squad  uuid;
BEGIN
  -- Aceptar pending O accepted (para re-registros donde borraron su cuenta)
  SELECT * INTO v_inv
  FROM   public.club_invitations
  WHERE  token = p_token
    AND  status IN ('pending', 'accepted');

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_or_expired');
  END IF;

  -- Verificar que el email del invitado coincide con el usuario logueado
  IF lower(v_inv.email) != lower((SELECT email FROM auth.users WHERE id = auth.uid())) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'email_mismatch');
  END IF;

  -- Obtener el Plantel Superior (parent_squad_id IS NULL)
  SELECT id INTO v_squad
  FROM   public.squads
  WHERE  club_id = v_inv.club_id AND parent_squad_id IS NULL
  LIMIT  1;

  -- Crear workspace_membership (idempotente)
  INSERT INTO public.workspace_memberships (user_id, workspace_type, workspace_id, role, invited_by)
  VALUES (auth.uid(), 'club', v_inv.club_id, v_inv.role::text, v_inv.invited_by)
  ON CONFLICT (user_id, workspace_type, workspace_id) DO NOTHING;

  -- Crear squad_staff con permisos del invite (idempotente, solo si existe squad)
  IF v_squad IS NOT NULL THEN
    INSERT INTO public.squad_staff (
      squad_id, user_id, role,
      can_view_medical, can_view_tactical, can_edit_roster, can_invite_staff,
      can_create_match_events, can_create_training_events, can_create_gym_events,
      can_create_travel_events, can_create_institutional_events
    ) VALUES (
      v_squad, auth.uid(), v_inv.role,
      v_inv.can_view_medical, v_inv.can_view_tactical, v_inv.can_edit_roster, v_inv.can_invite_staff,
      v_inv.can_create_match_events, v_inv.can_create_training_events, v_inv.can_create_gym_events,
      v_inv.can_create_travel_events, v_inv.can_create_institutional_events
    )
    ON CONFLICT (squad_id, user_id, role) DO NOTHING;
  END IF;

  -- Marcar como aceptada (solo si estaba pendiente, preserva accepted_at original)
  UPDATE public.club_invitations
  SET    status = 'accepted', accepted_at = now()
  WHERE  token = p_token AND status = 'pending';

  RETURN jsonb_build_object(
    'ok',        true,
    'club_id',   v_inv.club_id,
    'club_slug', (SELECT slug FROM public.clubs WHERE id = v_inv.club_id)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_club_invitation(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
