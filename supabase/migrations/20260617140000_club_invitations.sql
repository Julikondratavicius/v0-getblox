-- ═══════════════════════════════════════════════════════════════════════════
-- Club Invitations — flujo de onboarding automático del staff
--
-- El superadmin invita al staff desde el panel. Cuando aceptan el link del
-- email, se crean workspace_memberships + squad_staff en una transacción.
-- Sin SQL manual. Correr después de 20260617130000_blox_teams_clubs.sql
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.club_invitations (
  id      uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id uuid NOT NULL REFERENCES public.clubs(id)    ON DELETE CASCADE,
  email   text NOT NULL,
  role    staff_role NOT NULL,

  -- Snapshot de permisos (se copian a squad_staff al aceptar)
  can_view_medical              boolean NOT NULL DEFAULT false,
  can_view_tactical             boolean NOT NULL DEFAULT false,
  can_edit_roster               boolean NOT NULL DEFAULT false,
  can_invite_staff              boolean NOT NULL DEFAULT false,
  can_create_match_events       boolean NOT NULL DEFAULT false,
  can_create_training_events    boolean NOT NULL DEFAULT false,
  can_create_gym_events         boolean NOT NULL DEFAULT false,
  can_create_travel_events      boolean NOT NULL DEFAULT false,
  can_create_institutional_events boolean NOT NULL DEFAULT false,

  token      text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked')),
  invited_by uuid NOT NULL REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,

  UNIQUE(club_id, email)
);

CREATE INDEX IF NOT EXISTS idx_ci_club  ON public.club_invitations(club_id);
CREATE INDEX IF NOT EXISTS idx_ci_token ON public.club_invitations(token);
CREATE INDEX IF NOT EXISTS idx_ci_email ON public.club_invitations(email);

ALTER TABLE public.club_invitations ENABLE ROW LEVEL SECURITY;

-- Solo superadmin gestiona invitaciones (por ahora)
DROP POLICY IF EXISTS "superadmin_manage_club_invitations" ON public.club_invitations;
CREATE POLICY "superadmin_manage_club_invitations" ON public.club_invitations
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );

-- El invitado puede leer su propia invitación (para la preview del accept page)
DROP POLICY IF EXISTS "invitee_read_own" ON public.club_invitations;
CREATE POLICY "invitee_read_own" ON public.club_invitations
  FOR SELECT USING (lower(email) = lower((SELECT email FROM auth.users WHERE id = auth.uid())));


-- ── RPC: preview sin ser miembro (para el accept page) ───────────────────────

CREATE OR REPLACE FUNCTION public.get_club_invite_preview(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE v_result jsonb;
BEGIN
  SELECT jsonb_build_object(
    'ok',             true,
    'club_name',      c.name,
    'club_slug',      c.slug,
    'role',           ci.role,
    'invited_by_name', COALESCE(t.name, u.email),
    'status',         ci.status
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


-- ── RPC: aceptar invitación — crea workspace_memberships + squad_staff ────────

CREATE OR REPLACE FUNCTION public.accept_club_invitation(p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_inv    record;
  v_squad  uuid;
BEGIN
  -- Obtener la invitación
  SELECT * INTO v_inv
  FROM   public.club_invitations
  WHERE  token = p_token AND status = 'pending';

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

  -- Crear squad_staff con los permisos del invite (idempotente)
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

  -- Marcar como aceptada
  UPDATE public.club_invitations
  SET    status = 'accepted', accepted_at = now()
  WHERE  token = p_token;

  RETURN jsonb_build_object(
    'ok',        true,
    'club_id',   v_inv.club_id,
    'club_slug', (SELECT slug FROM public.clubs WHERE id = v_inv.club_id)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.accept_club_invitation(text) TO authenticated;


-- ── RPC: listar invitaciones de un club (para el panel admin) ─────────────────

CREATE OR REPLACE FUNCTION public.get_club_invitations(p_club_id uuid)
RETURNS TABLE (
  id          uuid,
  email       text,
  role        text,
  status      text,
  created_at  timestamptz,
  accepted_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  -- Solo superadmin puede listar invitaciones
  IF NOT EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT ci.id, ci.email, ci.role::text, ci.status, ci.created_at, ci.accepted_at
    FROM   public.club_invitations ci
    WHERE  ci.club_id = p_club_id
    ORDER  BY ci.created_at DESC;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_invitations(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
