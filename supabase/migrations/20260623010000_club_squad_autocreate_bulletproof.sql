-- ═══════════════════════════════════════════════════════════════════════════
-- FIX DEFINITIVO — clubs nuevos sin squad + acceso resiliente
--
-- BUG RAÍZ ENCONTRADO:
--   Los squads ("Plantel Superior") solo se creaban con un script manual
--   (seed-loscaranchos-squads.sql). Al crear un club nuevo desde el panel,
--   NUNCA se creaba un squad. Sin squad, squad_staff no se puede crear, y
--   sin squad_staff ningún rol tiene permisos. Además, el lookup del club
--   por slug en el panel depende de RLS, que bloquea si falta la membresía.
--
-- SOLUCIÓN (5 capas, todas idempotentes):
--   1. TRIGGER: cada club nuevo crea su squad "Plantel" automáticamente.
--   2. BACKFILL: crea squads para clubs existentes que no tengan, y
--      squad_staff retroactivo para invitaciones ya aceptadas.
--   3. get_club_id_by_slug: RPC SECURITY DEFINER que resuelve slug→id sin
--      depender de RLS (saca la fragilidad del critical path del panel).
--   4. accept_club_invitation: crea el squad si falta antes de squad_staff.
--   5. get_club_info: auto-sana (squad + membership + staff) en cada acceso.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── CAPA 1: TRIGGER — todo club nuevo crea su squad "Plantel" ────────────────

CREATE OR REPLACE FUNCTION public.create_default_squad()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.squads (club_id, name, sport, parent_squad_id)
  VALUES (
    NEW.id,
    'Plantel',
    COALESCE(NEW.sport[1], 'General'),
    NULL
  )
  ON CONFLICT DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_create_default_squad ON public.clubs;
CREATE TRIGGER trg_create_default_squad
  AFTER INSERT ON public.clubs
  FOR EACH ROW
  EXECUTE FUNCTION public.create_default_squad();


-- ── CAPA 2: BACKFILL — squads + squad_staff para clubs existentes ────────────

-- Crear "Plantel" para todo club que no tenga squad principal
INSERT INTO public.squads (club_id, name, sport, parent_squad_id)
SELECT c.id, 'Plantel', COALESCE(c.sport[1], 'General'), NULL
FROM   public.clubs c
WHERE  NOT EXISTS (
  SELECT 1 FROM public.squads s
  WHERE s.club_id = c.id AND s.parent_squad_id IS NULL
);

-- squad_staff retroactivo para toda invitación aceptada cuyo usuario ya existe
INSERT INTO public.squad_staff (
  squad_id, user_id, role,
  can_view_medical, can_view_tactical, can_edit_roster, can_invite_staff,
  can_create_match_events, can_create_training_events, can_create_gym_events,
  can_create_travel_events, can_create_institutional_events
)
SELECT
  s.id, au.id, ci.role,
  ci.can_view_medical, ci.can_view_tactical, ci.can_edit_roster, ci.can_invite_staff,
  ci.can_create_match_events, ci.can_create_training_events, ci.can_create_gym_events,
  ci.can_create_travel_events, ci.can_create_institutional_events
FROM   public.club_invitations ci
JOIN   auth.users au ON lower(au.email) = lower(ci.email)
JOIN   public.squads s ON s.club_id = ci.club_id AND s.parent_squad_id IS NULL
WHERE  ci.status = 'accepted'
ON CONFLICT (squad_id, user_id, role) DO NOTHING;

-- workspace_memberships retroactivo para toda invitación aceptada
INSERT INTO public.workspace_memberships
  (user_id, workspace_type, workspace_id, role, invited_by)
SELECT au.id, 'club', ci.club_id, ci.role::text, ci.invited_by
FROM   public.club_invitations ci
JOIN   auth.users au ON lower(au.email) = lower(ci.email)
WHERE  ci.status = 'accepted'
ON CONFLICT (user_id, workspace_type, workspace_id) DO NOTHING;


-- ── CAPA 3: get_club_id_by_slug — resuelve slug→id sin depender de RLS ───────

CREATE OR REPLACE FUNCTION public.get_club_id_by_slug(p_slug text)
RETURNS uuid
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT id FROM public.clubs WHERE slug = p_slug LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_id_by_slug(text) TO authenticated;


-- ── Helper: garantiza que un club tenga squad principal, devuelve su id ──────

CREATE OR REPLACE FUNCTION public.ensure_club_squad(p_club_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_squad_id uuid;
  v_sport    text;
BEGIN
  SELECT id INTO v_squad_id
  FROM   public.squads
  WHERE  club_id = p_club_id AND parent_squad_id IS NULL
  LIMIT  1;

  IF v_squad_id IS NULL THEN
    SELECT COALESCE(sport[1], 'General') INTO v_sport
    FROM public.clubs WHERE id = p_club_id;

    INSERT INTO public.squads (club_id, name, sport, parent_squad_id)
    VALUES (p_club_id, 'Plantel', v_sport, NULL)
    RETURNING id INTO v_squad_id;
  END IF;

  RETURN v_squad_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.ensure_club_squad(uuid) TO authenticated;


-- ── CAPA 4: accept_club_invitation — crea squad si falta ─────────────────────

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

  -- Garantizar squad (lo crea si falta) y crear squad_staff con permisos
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
    can_view_medical               = EXCLUDED.can_view_medical,
    can_view_tactical              = EXCLUDED.can_view_tactical,
    can_edit_roster                = EXCLUDED.can_edit_roster,
    can_invite_staff               = EXCLUDED.can_invite_staff,
    can_create_match_events        = EXCLUDED.can_create_match_events,
    can_create_training_events     = EXCLUDED.can_create_training_events,
    can_create_gym_events          = EXCLUDED.can_create_gym_events,
    can_create_travel_events       = EXCLUDED.can_create_travel_events,
    can_create_institutional_events = EXCLUDED.can_create_institutional_events;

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


-- ── CAPA 5: RLS clubs — membresía O invitación aceptada ──────────────────────

DROP POLICY IF EXISTS "club_members_view_club" ON public.clubs;
CREATE POLICY "club_members_view_club" ON public.clubs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id = auth.uid() AND workspace_type = 'club' AND workspace_id = clubs.id
    )
    OR
    EXISTS (
      SELECT 1 FROM public.club_invitations ci
      WHERE ci.club_id = clubs.id
        AND ci.status  = 'accepted'
        AND lower(ci.email) = lower((SELECT email FROM auth.users WHERE id = auth.uid()))
    )
  );


-- ── get_club_info — auto-sana squad + membership + staff en cada acceso ──────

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
