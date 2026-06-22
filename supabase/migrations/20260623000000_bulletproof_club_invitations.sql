-- SISTEMA DE INVITACIONES BULLETPROOF
--
-- Tres capas de defensa para que NUNCA un invitado quede sin acceso,
-- sin importar el rol, permisos, o si hubo algún fallo previo en el flujo.
--
-- CAPA 1 — accept_club_invitation: acepta pending Y accepted (re-registros),
--   crea workspace_memberships + squad_staff idempotente para cualquier rol.
--
-- CAPA 2 — RLS en clubs: permite SELECT si tiene workspace_memberships
--   O si tiene una invitación aceptada (por si workspace_memberships no se creó).
--
-- CAPA 3 — get_club_info: auto-sana workspace_memberships + squad_staff en el
--   primer acceso al panel, copiando todos los permisos de la invitación.
--
-- Esta migración es idempotente: se puede correr más de una vez sin efecto.

-- ── CAPA 1: accept_club_invitation robusta ───────────────────────────────────

CREATE OR REPLACE FUNCTION public.accept_club_invitation(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inv      record;
  v_squad_id uuid;
  v_uid      uuid;
  v_email    text;
BEGIN
  -- uid y email del usuario logueado
  v_uid   := auth.uid();
  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;

  IF v_uid IS NULL OR v_email IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_authenticated');
  END IF;

  -- Buscar invitación pending O accepted (permite re-registros)
  SELECT * INTO v_inv
  FROM   public.club_invitations
  WHERE  token = p_token
    AND  status IN ('pending', 'accepted');

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_or_expired');
  END IF;

  -- Verificar que el email coincide
  IF lower(v_inv.email) != lower(v_email) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'email_mismatch');
  END IF;

  -- Crear workspace_memberships — idempotente para cualquier rol
  INSERT INTO public.workspace_memberships
    (user_id, workspace_type, workspace_id, role, invited_by)
  VALUES
    (v_uid, 'club', v_inv.club_id, v_inv.role::text, v_inv.invited_by)
  ON CONFLICT (user_id, workspace_type, workspace_id) DO UPDATE
    SET role = EXCLUDED.role;  -- actualiza el rol si cambió

  -- Buscar squad principal (puede no existir todavía, eso está bien)
  SELECT id INTO v_squad_id
  FROM   public.squads
  WHERE  club_id = v_inv.club_id AND parent_squad_id IS NULL
  LIMIT  1;

  -- Crear squad_staff con todos los permisos del invite — idempotente
  IF v_squad_id IS NOT NULL THEN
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
      can_view_medical               = EXCLUDED.can_view_medical,
      can_view_tactical              = EXCLUDED.can_view_tactical,
      can_edit_roster                = EXCLUDED.can_edit_roster,
      can_invite_staff               = EXCLUDED.can_invite_staff,
      can_create_match_events        = EXCLUDED.can_create_match_events,
      can_create_training_events     = EXCLUDED.can_create_training_events,
      can_create_gym_events          = EXCLUDED.can_create_gym_events,
      can_create_travel_events       = EXCLUDED.can_create_travel_events,
      can_create_institutional_events = EXCLUDED.can_create_institutional_events;
  END IF;

  -- Marcar como aceptada (solo si era pending; preserva accepted_at original)
  UPDATE public.club_invitations
  SET    status = 'accepted', accepted_at = now()
  WHERE  token = p_token AND status = 'pending';

  RETURN jsonb_build_object(
    'ok',        true,
    'club_id',   v_inv.club_id,
    'club_slug', (SELECT slug FROM public.clubs WHERE id = v_inv.club_id)
  );

EXCEPTION WHEN OTHERS THEN
  -- Loguear el error pero nunca crashear el cliente
  RAISE WARNING '[accept_club_invitation] error para token %: %', p_token, SQLERRM;
  RETURN jsonb_build_object('ok', false, 'reason', 'internal_error', 'detail', SQLERRM);
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_club_invitation(text) TO authenticated;


-- ── CAPA 2: RLS en clubs — permite acceso por membresía O invitación aceptada ─

DROP POLICY IF EXISTS "club_members_view_club" ON public.clubs;
CREATE POLICY "club_members_view_club" ON public.clubs
  FOR SELECT USING (
    -- Tiene workspace_memberships activo
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id        = auth.uid()
        AND workspace_type = 'club'
        AND workspace_id   = clubs.id
    )
    OR
    -- Tiene invitación aceptada (fallback si workspace_memberships no se creó)
    EXISTS (
      SELECT 1 FROM public.club_invitations ci
      JOIN   auth.users au ON lower(au.email) = lower(ci.email)
      WHERE  au.id      = auth.uid()
        AND  ci.club_id = clubs.id
        AND  ci.status  = 'accepted'
    )
  );


-- ── CAPA 3: get_club_info auto-sana en el primer acceso al panel ─────────────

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

  -- Si no es miembro ni superadmin → intentar auto-sanar desde invitación aceptada
  IF NOT public.is_club_member(p_club_id) AND NOT v_is_superadmin THEN

    SELECT ci.* INTO v_inv
    FROM   public.club_invitations ci
    JOIN   auth.users au ON lower(au.email) = lower(ci.email)
    WHERE  au.id      = v_uid
      AND  ci.club_id = p_club_id
      AND  ci.status  = 'accepted'
    LIMIT  1;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'reason', 'not_a_member');
    END IF;

    -- Auto-crear workspace_memberships con el rol del invite
    INSERT INTO public.workspace_memberships
      (user_id, workspace_type, workspace_id, role, invited_by)
    VALUES
      (v_uid, 'club', p_club_id, v_inv.role::text, v_inv.invited_by)
    ON CONFLICT (user_id, workspace_type, workspace_id) DO UPDATE
      SET role = EXCLUDED.role;

    -- Auto-crear squad_staff con todos los permisos del invite
    SELECT id INTO v_squad_id
    FROM   public.squads
    WHERE  club_id = p_club_id AND parent_squad_id IS NULL
    LIMIT  1;

    IF v_squad_id IS NOT NULL THEN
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
        can_view_medical               = EXCLUDED.can_view_medical,
        can_view_tactical              = EXCLUDED.can_view_tactical,
        can_edit_roster                = EXCLUDED.can_edit_roster,
        can_invite_staff               = EXCLUDED.can_invite_staff,
        can_create_match_events        = EXCLUDED.can_create_match_events,
        can_create_training_events     = EXCLUDED.can_create_training_events,
        can_create_gym_events          = EXCLUDED.can_create_gym_events,
        can_create_travel_events       = EXCLUDED.can_create_travel_events,
        can_create_institutional_events = EXCLUDED.can_create_institutional_events;
    END IF;

  END IF;

  -- Retornar info completa del club con permisos del usuario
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
    ON  wm.workspace_id   = c.id
    AND wm.user_id        = v_uid
    AND wm.workspace_type = 'club'
  WHERE c.id = p_club_id;

  RETURN COALESCE(v_result, jsonb_build_object('ok', false, 'reason', 'not_found'));

EXCEPTION WHEN OTHERS THEN
  RAISE WARNING '[get_club_info] error para club %: %', p_club_id, SQLERRM;
  RETURN jsonb_build_object('ok', false, 'reason', 'internal_error');
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_info(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
