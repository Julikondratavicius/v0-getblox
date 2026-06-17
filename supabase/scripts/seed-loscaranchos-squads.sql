-- ══════════════════════════════════════════════════════════════════════════════
-- Seed: squads de Los Caranchos + squad_staff retroactivo
--
-- CORRER MANUALMENTE en Supabase SQL Editor.
-- Idempotente: usa INSERT ... ON CONFLICT DO NOTHING.
-- ══════════════════════════════════════════════════════════════════════════════

DO $$
DECLARE
  v_club_id    uuid;
  v_sport      text[];
  v_plantel_id uuid;
BEGIN

  -- Obtener el club_id y sport de Los Caranchos
  SELECT id, sport INTO v_club_id, v_sport FROM public.clubs WHERE slug = 'loscaranchos';
  IF v_club_id IS NULL THEN
    RAISE EXCEPTION 'Club loscaranchos no encontrado — verificar que la migración 20260617130000 fue aplicada.';
  END IF;

  -- ── Plantel Superior (top-level, sin parent) ────────────────────────────────
  INSERT INTO public.squads (club_id, name, sport, parent_squad_id)
  VALUES (v_club_id, 'Plantel', v_sport, NULL)
  ON CONFLICT DO NOTHING
  RETURNING id INTO v_plantel_id;

  -- Si ya existía, obtener el id
  IF v_plantel_id IS NULL THEN
    SELECT id INTO v_plantel_id FROM public.squads
    WHERE club_id = v_club_id AND parent_squad_id IS NULL
    LIMIT 1;
  END IF;

  -- ── Sub-squads ──────────────────────────────────────────────────────────────
  INSERT INTO public.squads (club_id, name, sport, parent_squad_id) VALUES
    (v_club_id, 'Primera',     v_sport, v_plantel_id),
    (v_club_id, 'Reserva',     v_sport, v_plantel_id),
    (v_club_id, 'Pre-reserva', v_sport, v_plantel_id)
  ON CONFLICT DO NOTHING;

  -- ── squad_staff retroactivo para todos los que ya aceptaron invitación ──────
  -- Toma los permisos directamente de la club_invitations (status accepted)
  INSERT INTO public.squad_staff (
    squad_id, user_id, role,
    can_view_medical, can_view_tactical, can_edit_roster, can_invite_staff,
    can_create_match_events, can_create_training_events, can_create_gym_events,
    can_create_travel_events, can_create_institutional_events
  )
  SELECT
    v_plantel_id,
    au.id,
    ci.role,
    ci.can_view_medical,
    ci.can_view_tactical,
    ci.can_edit_roster,
    ci.can_invite_staff,
    ci.can_create_match_events,
    ci.can_create_training_events,
    ci.can_create_gym_events,
    ci.can_create_travel_events,
    ci.can_create_institutional_events
  FROM public.club_invitations ci
  JOIN auth.users au ON lower(au.email) = lower(ci.email)
  WHERE ci.club_id = v_club_id
    AND ci.status  = 'accepted'
  ON CONFLICT (squad_id, user_id, role) DO NOTHING;

  RAISE NOTICE 'Squads y squad_staff creados para club %', v_club_id;
END;
$$;
