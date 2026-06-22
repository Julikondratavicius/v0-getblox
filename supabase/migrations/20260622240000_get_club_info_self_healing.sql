-- Solución completa al problema de membresías desincronizadas.
--
-- Problema: workspace_memberships solo se crea cuando el usuario pasa por
-- /club/unirse. Si ese flujo falla (sesión stale, navegación directa,
-- re-registro), el usuario queda con invitation.status='accepted' pero sin
-- workspace_memberships → "No tenés acceso" para siempre.
--
-- Dos fixes complementarios:
--
-- 1. RLS en clubs: además de miembros activos, permitir acceso a usuarios
--    con invitación aceptada (status='accepted'). Esto permite que la query
--    del plantel page no falle antes de que get_club_info pueda auto-reparar.
--
-- 2. get_club_info: si el usuario tiene invitación aceptada pero no tiene
--    workspace_memberships, los crea en ese momento (auto-heal idempotente).
--    Elimina STABLE porque ahora puede escribir datos.

-- ── Fix 1: RLS en clubs ──────────────────────────────────────────────────────

DROP POLICY IF EXISTS "club_members_view_club" ON public.clubs;
CREATE POLICY "club_members_view_club" ON public.clubs
  FOR SELECT USING (
    -- Miembro activo con workspace_memberships
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id        = auth.uid()
        AND workspace_type = 'club'
        AND workspace_id   = clubs.id
    )
    OR
    -- Invitado con invitación aceptada (sincronización pendiente con get_club_info)
    EXISTS (
      SELECT 1 FROM public.club_invitations ci
      JOIN   auth.users au ON lower(au.email) = lower(ci.email)
      WHERE  au.id      = auth.uid()
        AND  ci.club_id = clubs.id
        AND  ci.status  = 'accepted'
    )
  );

-- ── Fix 2: get_club_info auto-healing ────────────────────────────────────────

DROP FUNCTION IF EXISTS public.get_club_info(uuid);

CREATE FUNCTION public.get_club_info(p_club_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_result        jsonb;
  v_is_superadmin boolean;
  v_inv           record;
  v_squad_id      uuid;
BEGIN
  -- ── 1. ¿Es superadmin? ─────────────────────────────────────────────────
  SELECT EXISTS (
    SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true
  ) INTO v_is_superadmin;

  -- ── 2. ¿Es miembro? Si no, intentar auto-reparar ───────────────────────
  IF NOT public.is_club_member(p_club_id) AND NOT v_is_superadmin THEN

    -- Buscar invitación aceptada para este usuario en este club
    SELECT ci.* INTO v_inv
    FROM   public.club_invitations ci
    JOIN   auth.users au ON lower(au.email) = lower(ci.email)
    WHERE  au.id        = auth.uid()
      AND  ci.club_id   = p_club_id
      AND  ci.status    = 'accepted'
    LIMIT  1;

    IF NOT FOUND THEN
      -- Sin invitación aceptada → acceso denegado
      RETURN jsonb_build_object('ok', false, 'reason', 'not_a_member');
    END IF;

    -- Invitación aceptada pero workspace_memberships faltante → crear ahora
    INSERT INTO public.workspace_memberships
      (user_id, workspace_type, workspace_id, role, invited_by)
    VALUES
      (auth.uid(), 'club', p_club_id, v_inv.role::text, v_inv.invited_by)
    ON CONFLICT (user_id, workspace_type, workspace_id) DO NOTHING;

    -- Buscar squad principal para crear squad_staff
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
        v_squad_id, auth.uid(), v_inv.role,
        v_inv.can_view_medical, v_inv.can_view_tactical, v_inv.can_edit_roster,
        v_inv.can_invite_staff, v_inv.can_create_match_events,
        v_inv.can_create_training_events, v_inv.can_create_gym_events,
        v_inv.can_create_travel_events, v_inv.can_create_institutional_events
      )
      ON CONFLICT (squad_id, user_id, role) DO NOTHING;
    END IF;

  END IF;

  -- ── 3. Retornar info del club ───────────────────────────────────────────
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
      WHERE ss.user_id = auth.uid()
        AND sq.club_id = p_club_id
      LIMIT 1
    )
  )
  INTO v_result
  FROM public.clubs c
  LEFT JOIN public.workspace_memberships wm
    ON  wm.workspace_id   = c.id
    AND wm.user_id        = auth.uid()
    AND wm.workspace_type = 'club'
  WHERE c.id = p_club_id;

  RETURN COALESCE(v_result, jsonb_build_object('ok', false, 'reason', 'not_found'));
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_info(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
