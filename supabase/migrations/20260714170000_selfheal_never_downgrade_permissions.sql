-- ═══════════════════════════════════════════════════════════════════════════
-- FIX — el self-heal de membresías NUNCA debe bajar permisos ya otorgados.
--
-- BUG RAÍZ:
--   accept_club_invitation() y get_club_info() reconstruyen squad_staff con
--   `ON CONFLICT DO UPDATE SET can_x = EXCLUDED.can_x`, es decir PISAN los
--   permisos de squad_staff con el snapshot de la invitación. Si a un staff
--   se le subió un permiso a mano (ej: can_edit_roster) pero su invitación
--   tenía ese flag en false, cualquier re-aceptación o auto-sanado del panel
--   se lo volvía a bajar. Síntoma: "antes podía editar el plantel y ahora no".
--
-- SOLUCIÓN:
--   Cambiar el DO UPDATE a UNION (OR): el permiso efectivo = el que ya tenía
--   O el que trae la invitación. Así el self-heal solo puede AGREGAR permisos,
--   nunca quitarlos. Idempotente (CREATE OR REPLACE).
--
-- Nota: para revocar un permiso se edita squad_staff directamente; el flujo de
-- invitación es solo para altas/onboarding y por diseño no revoca.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── accept_club_invitation — union de permisos, nunca downgrade ──────────────

CREATE OR REPLACE FUNCTION public.accept_club_invitation(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inv      record;
  v_squad_id uuid;
  v_uid      uuid;
  v_email    text;
BEGIN
  v_uid := auth.uid();
  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;

  IF v_uid IS NULL OR v_email IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_authenticated');
  END IF;

  SELECT * INTO v_inv
  FROM   public.club_invitations
  WHERE  token = p_token AND status IN ('pending', 'accepted');

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_or_expired');
  END IF;

  IF lower(v_inv.email) != lower(v_email) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'email_mismatch');
  END IF;

  -- Membership idempotente
  INSERT INTO public.workspace_memberships
    (user_id, workspace_type, workspace_id, role, invited_by)
  VALUES
    (v_uid, 'club', v_inv.club_id, v_inv.role::text, v_inv.invited_by)
  ON CONFLICT (user_id, workspace_type, workspace_id) DO UPDATE
    SET role = EXCLUDED.role;

  -- Garantizar squad (lo crea si falta) y crear/sanar squad_staff.
  -- UNION de permisos: nunca baja un flag ya otorgado a mano.
  v_squad_id := public.ensure_club_squad(v_inv.club_id);

  INSERT INTO public.squad_staff (
    squad_id, user_id, role,
    can_view_medical, can_view_tactical, can_edit_roster, can_invite_staff,
    can_create_match_events, can_create_training_events, can_create_gym_events,
    can_create_travel_events, can_create_institutional_events
  ) VALUES (
    v_squad_id, v_uid, v_inv.role,
    v_inv.can_view_medical,    v_inv.can_view_tactical,   v_inv.can_edit_roster,
    v_inv.can_invite_staff,    v_inv.can_create_match_events,
    v_inv.can_create_training_events, v_inv.can_create_gym_events,
    v_inv.can_create_travel_events,   v_inv.can_create_institutional_events
  )
  ON CONFLICT (squad_id, user_id, role) DO UPDATE SET
    can_view_medical                = squad_staff.can_view_medical                OR EXCLUDED.can_view_medical,
    can_view_tactical               = squad_staff.can_view_tactical               OR EXCLUDED.can_view_tactical,
    can_edit_roster                 = squad_staff.can_edit_roster                 OR EXCLUDED.can_edit_roster,
    can_invite_staff                = squad_staff.can_invite_staff                OR EXCLUDED.can_invite_staff,
    can_create_match_events         = squad_staff.can_create_match_events         OR EXCLUDED.can_create_match_events,
    can_create_training_events      = squad_staff.can_create_training_events      OR EXCLUDED.can_create_training_events,
    can_create_gym_events           = squad_staff.can_create_gym_events           OR EXCLUDED.can_create_gym_events,
    can_create_travel_events        = squad_staff.can_create_travel_events        OR EXCLUDED.can_create_travel_events,
    can_create_institutional_events = squad_staff.can_create_institutional_events OR EXCLUDED.can_create_institutional_events;

  UPDATE public.club_invitations
  SET    status = 'accepted', accepted_at = now()
  WHERE  token = p_token AND status = 'pending';

  RETURN jsonb_build_object(
    'ok',        true,
    'club_id',   v_inv.club_id,
    'club_slug', (SELECT slug FROM public.clubs WHERE id = v_inv.club_id)
  );

EXCEPTION WHEN OTHERS THEN
  RAISE WARNING '[accept_club_invitation] error token %: %', p_token, SQLERRM;
  RETURN jsonb_build_object('ok', false, 'reason', 'internal_error', 'detail', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_club_invitation(text) TO authenticated;


-- ── get_club_info — mismo union de permisos en el auto-sanado del panel ──────

DROP FUNCTION IF EXISTS public.get_club_info(uuid);
CREATE FUNCTION public.get_club_info(p_club_id uuid)
RETURNS jsonb
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_result        jsonb;
  v_is_superadmin boolean;
  v_inv           record;
  v_squad_id      uuid;
  v_uid           uuid;
BEGIN
  v_uid := auth.uid();

  SELECT EXISTS (
    SELECT 1 FROM public.trainers WHERE id = v_uid AND is_superadmin = true
  ) INTO v_is_superadmin;

  IF NOT public.is_club_member(p_club_id) AND NOT v_is_superadmin THEN
    SELECT ci.* INTO v_inv
    FROM   public.club_invitations ci
    WHERE  ci.club_id = p_club_id
      AND  ci.status  = 'accepted'
      AND  lower(ci.email) = lower((SELECT email FROM auth.users WHERE id = v_uid))
    LIMIT  1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'not_a_member');
    END IF;

    INSERT INTO public.workspace_memberships
      (user_id, workspace_type, workspace_id, role, invited_by)
    VALUES
      (v_uid, 'club', p_club_id, v_inv.role::text, v_inv.invited_by)
    ON CONFLICT (user_id, workspace_type, workspace_id) DO UPDATE
      SET role = EXCLUDED.role;

    v_squad_id := public.ensure_club_squad(p_club_id);

    INSERT INTO public.squad_staff (
      squad_id, user_id, role,
      can_view_medical, can_view_tactical, can_edit_roster, can_invite_staff,
      can_create_match_events, can_create_training_events, can_create_gym_events,
      can_create_travel_events, can_create_institutional_events
    ) VALUES (
      v_squad_id, v_uid, v_inv.role,
      v_inv.can_view_medical,    v_inv.can_view_tactical,   v_inv.can_edit_roster,
      v_inv.can_invite_staff,    v_inv.can_create_match_events,
      v_inv.can_create_training_events, v_inv.can_create_gym_events,
      v_inv.can_create_travel_events,   v_inv.can_create_institutional_events
    )
    ON CONFLICT (squad_id, user_id, role) DO UPDATE SET
      can_view_medical                = squad_staff.can_view_medical                OR EXCLUDED.can_view_medical,
      can_view_tactical               = squad_staff.can_view_tactical               OR EXCLUDED.can_view_tactical,
      can_edit_roster                 = squad_staff.can_edit_roster                 OR EXCLUDED.can_edit_roster,
      can_invite_staff                = squad_staff.can_invite_staff                OR EXCLUDED.can_invite_staff,
      can_create_match_events         = squad_staff.can_create_match_events         OR EXCLUDED.can_create_match_events,
      can_create_training_events      = squad_staff.can_create_training_events      OR EXCLUDED.can_create_training_events,
      can_create_gym_events           = squad_staff.can_create_gym_events           OR EXCLUDED.can_create_gym_events,
      can_create_travel_events        = squad_staff.can_create_travel_events        OR EXCLUDED.can_create_travel_events,
      can_create_institutional_events = squad_staff.can_create_institutional_events OR EXCLUDED.can_create_institutional_events;
  END IF;

  SELECT jsonb_build_object(
    'ok',            true,
    'is_superadmin', v_is_superadmin,
    'club',       jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'sport', c.sport),
    'membership', jsonb_build_object('role', wm.role),
    'staff', (
      SELECT jsonb_build_object(
        'role',                            ss.role,
        'can_view_medical',                ss.can_view_medical,
        'can_view_tactical',               ss.can_view_tactical,
        'can_edit_roster',                 ss.can_edit_roster,
        'can_invite_staff',               ss.can_invite_staff,
        'can_create_match_events',         ss.can_create_match_events,
        'can_create_training_events',      ss.can_create_training_events,
        'can_create_gym_events',           ss.can_create_gym_events,
        'can_create_travel_events',        ss.can_create_travel_events,
        'can_create_institutional_events', ss.can_create_institutional_events
      )
      FROM public.squad_staff ss
      JOIN public.squads sq ON sq.id = ss.squad_id AND sq.parent_squad_id IS NULL
      WHERE ss.user_id = v_uid AND sq.club_id = p_club_id
      LIMIT 1
    )
  )
  INTO v_result
  FROM public.clubs c
  LEFT JOIN public.workspace_memberships wm
    ON wm.workspace_id = c.id AND wm.user_id = v_uid AND wm.workspace_type = 'club'
  WHERE c.id = p_club_id;

  RETURN COALESCE(v_result, jsonb_build_object('ok', false, 'reason', 'not_found'));

EXCEPTION WHEN OTHERS THEN
  RAISE WARNING '[get_club_info] error club %: %', p_club_id, SQLERRM;
  RETURN jsonb_build_object('ok', false, 'reason', 'internal_error');
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_info(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
