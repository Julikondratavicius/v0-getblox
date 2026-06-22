-- ─────────────────────────────────────────────────────────────────────────────
-- get_club_info: agregar permisos de eventos faltantes + flag superadmin
--
-- La versión original (20260617130000) solo exponía can_create_match_events,
-- can_create_training_events y can_create_gym_events en el objeto `staff`.
-- El módulo de calendario necesita además can_create_travel_events y
-- can_create_institutional_events para mostrar los botones correctos.
--
-- Además agregamos `is_superadmin` al nivel raíz para que el front sepa que
-- el usuario puede crear cualquier evento aunque no sea staff de un squad.
--
-- Idempotente: CREATE OR REPLACE. Correr a mano en Supabase.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_club_info(p_club_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_result        jsonb;
  v_is_superadmin boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true
  ) INTO v_is_superadmin;

  IF NOT public.is_club_member(p_club_id) AND NOT v_is_superadmin THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_a_member');
  END IF;

  SELECT jsonb_build_object(
    'ok',            true,
    'is_superadmin', v_is_superadmin,
    'club',       jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'sport', c.sport),
    'membership', jsonb_build_object('role', wm.role),
    'staff', (
      SELECT jsonb_build_object(
        'role',                          ss.role,
        'can_view_medical',              ss.can_view_medical,
        'can_view_tactical',             ss.can_view_tactical,
        'can_edit_roster',               ss.can_edit_roster,
        'can_invite_staff',              ss.can_invite_staff,
        'can_create_match_events',       ss.can_create_match_events,
        'can_create_training_events',    ss.can_create_training_events,
        'can_create_gym_events',         ss.can_create_gym_events,
        'can_create_travel_events',      ss.can_create_travel_events,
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
    ON wm.workspace_id = c.id
   AND wm.user_id = auth.uid()
   AND wm.workspace_type = 'club'
  WHERE c.id = p_club_id;

  RETURN COALESCE(v_result, jsonb_build_object('ok', false, 'reason', 'not_found'));
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_info(uuid) TO authenticated;
