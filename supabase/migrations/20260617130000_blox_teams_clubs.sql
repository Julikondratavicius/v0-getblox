-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams — Clubs, Squads, Roster, Staff
--
-- Módulo de estructura organizacional para el plan Club/Gym.
-- Primera implementación: Club Los Caranchos (rugby, Rosario).
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. ENUMS ────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE public.workspace_type AS ENUM ('personal_coaching', 'club');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.staff_role AS ENUM (
    'head_coach',
    'assistant_coach',
    'strength_coach',   -- PF
    'physio',           -- kinesiólogo
    'nutritionist',
    'doctor',
    'club_admin'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ── 2. WORKSPACE MEMBERSHIPS ─────────────────────────────────────────────────
-- Aísla el contexto "personal_coaching" del contexto "club" para un mismo user.
-- El PF con cuenta Pro propia + acceso al club tiene 2 filas; los mundos nunca
-- se mezclan — toda query filtra por workspace_id activo.

CREATE TABLE IF NOT EXISTS public.workspace_memberships (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  workspace_type workspace_type NOT NULL,
  workspace_id   uuid        NOT NULL, -- clubs(id) si 'club'; user_id propio si 'personal_coaching'
  role           text        NOT NULL, -- interpretado por workspace_type
  invited_by     uuid        REFERENCES auth.users(id),
  joined_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, workspace_type, workspace_id)
);

CREATE INDEX IF NOT EXISTS idx_wm_user     ON public.workspace_memberships(user_id);
CREATE INDEX IF NOT EXISTS idx_wm_workspace ON public.workspace_memberships(workspace_type, workspace_id);

ALTER TABLE public.workspace_memberships ENABLE ROW LEVEL SECURITY;

-- Cada usuario ve solo sus propias membresías
DROP POLICY IF EXISTS "own_workspace_memberships_select" ON public.workspace_memberships;
CREATE POLICY "own_workspace_memberships_select" ON public.workspace_memberships
  FOR SELECT USING (user_id = auth.uid());

-- Superadmin gestiona todo
DROP POLICY IF EXISTS "superadmin_workspace_memberships" ON public.workspace_memberships;
CREATE POLICY "superadmin_workspace_memberships" ON public.workspace_memberships
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 3. CLUBS ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.clubs (
  id         uuid   PRIMARY KEY DEFAULT gen_random_uuid(),
  name       text   NOT NULL,
  slug       text   UNIQUE NOT NULL,
  sport      text[] NOT NULL DEFAULT '{}', -- ['rugby'] o ['rugby','hockey']
  plan       text   NOT NULL DEFAULT 'club_gym',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clubs_slug ON public.clubs(slug);

ALTER TABLE public.clubs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_club" ON public.clubs;
CREATE POLICY "club_members_view_club" ON public.clubs
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id = auth.uid()
        AND workspace_type = 'club'
        AND workspace_id = clubs.id
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_clubs" ON public.clubs;
CREATE POLICY "superadmin_manage_clubs" ON public.clubs
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 4. SQUADS ────────────────────────────────────────────────────────────────
-- Jerarquía: Plantel Superior (parent_squad_id IS NULL) → Primera/Reserva/Pre-reserva

CREATE TABLE IF NOT EXISTS public.squads (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id         uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  name            text NOT NULL,
  sport           text NOT NULL,
  parent_squad_id uuid REFERENCES public.squads(id),
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_squads_club_id ON public.squads(club_id);
CREATE INDEX IF NOT EXISTS idx_squads_parent  ON public.squads(parent_squad_id);

ALTER TABLE public.squads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_squads" ON public.squads;
CREATE POLICY "club_members_view_squads" ON public.squads
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id = auth.uid()
        AND workspace_type = 'club'
        AND workspace_id = squads.club_id
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_squads" ON public.squads;
CREATE POLICY "superadmin_manage_squads" ON public.squads
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 5. SQUAD STAFF ───────────────────────────────────────────────────────────
-- Siempre apunta al Plantel Superior (parent). Permisos granulares por persona.

CREATE TABLE IF NOT EXISTS public.squad_staff (
  id        uuid       PRIMARY KEY DEFAULT gen_random_uuid(),
  squad_id  uuid       NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
  user_id   uuid       NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role      staff_role NOT NULL,

  -- Permisos de scope de datos
  can_view_medical     boolean NOT NULL DEFAULT false,
  can_view_tactical    boolean NOT NULL DEFAULT false,
  can_edit_roster      boolean NOT NULL DEFAULT false,
  can_invite_staff     boolean NOT NULL DEFAULT false,

  -- Permisos de creación de eventos
  can_create_match_events         boolean NOT NULL DEFAULT false,
  can_create_training_events      boolean NOT NULL DEFAULT false,
  can_create_gym_events           boolean NOT NULL DEFAULT false,
  can_create_travel_events        boolean NOT NULL DEFAULT false,
  can_create_institutional_events boolean NOT NULL DEFAULT false,

  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(squad_id, user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_squad_staff_squad   ON public.squad_staff(squad_id);
CREATE INDEX IF NOT EXISTS idx_squad_staff_user    ON public.squad_staff(user_id);

ALTER TABLE public.squad_staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_squad_staff" ON public.squad_staff;
CREATE POLICY "club_members_view_squad_staff" ON public.squad_staff
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.squads sq
      JOIN public.workspace_memberships wm ON wm.workspace_id = sq.club_id
      WHERE sq.id = squad_staff.squad_id
        AND wm.user_id = auth.uid()
        AND wm.workspace_type = 'club'
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_squad_staff" ON public.squad_staff;
CREATE POLICY "superadmin_manage_squad_staff" ON public.squad_staff
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 6. POSITION GROUPS ───────────────────────────────────────────────────────
-- Grupos funcionales transversales a todos los sub-planteles (Forwards, Backs, etc.)
-- Nombre libre por club; siempre referencian al Plantel Superior.

CREATE TABLE IF NOT EXISTS public.position_groups (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  squad_id   uuid NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE, -- Plantel Superior
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_position_groups_squad ON public.position_groups(squad_id);

ALTER TABLE public.position_groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_position_groups" ON public.position_groups;
CREATE POLICY "club_members_view_position_groups" ON public.position_groups
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.squads sq
      JOIN public.workspace_memberships wm ON wm.workspace_id = sq.club_id
      WHERE sq.id = position_groups.squad_id
        AND wm.user_id = auth.uid()
        AND wm.workspace_type = 'club'
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_position_groups" ON public.position_groups;
CREATE POLICY "superadmin_manage_position_groups" ON public.position_groups
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 7. PLAYERS ───────────────────────────────────────────────────────────────
-- Tabla exclusiva del contexto club. NO es clients ni athletes.
-- user_id nullable: el jugador puede no tener cuenta Blox todavía.

CREATE TABLE IF NOT EXISTS public.players (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           uuid REFERENCES auth.users(id),
  club_id           uuid NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  current_squad_id  uuid NOT NULL REFERENCES public.squads(id), -- Primera/Reserva/Pre-reserva

  full_name            text NOT NULL,
  date_of_birth        date,
  jersey_number        int,
  playing_position     text,
  preferred_positions  text[],

  -- Estado federativo
  federation_id     text,
  federation_status text CHECK (federation_status IN ('vigente', 'vencida', 'tramite', 'sin_ficha')),
  federation_expiry date,

  -- Estado operativo (semáforo)
  player_status     text NOT NULL DEFAULT 'disponible'
    CHECK (player_status IN ('disponible', 'lesionado', 'suspendido', 'licencia', 'recuperacion')),

  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_players_club_id        ON public.players(club_id);
CREATE INDEX IF NOT EXISTS idx_players_current_squad  ON public.players(current_squad_id);
CREATE INDEX IF NOT EXISTS idx_players_status         ON public.players(player_status);

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_players" ON public.players;
CREATE POLICY "club_members_view_players" ON public.players
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id = auth.uid()
        AND workspace_type = 'club'
        AND workspace_id = players.club_id
    )
  );

-- Solo staff con can_edit_roster puede modificar jugadores
DROP POLICY IF EXISTS "roster_editors_manage_players" ON public.players;
CREATE POLICY "roster_editors_manage_players" ON public.players
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.squad_staff ss
      JOIN public.squads sq ON sq.id = ss.squad_id AND sq.parent_squad_id IS NULL
      WHERE ss.user_id = auth.uid()
        AND sq.club_id = players.club_id
        AND ss.can_edit_roster = true
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_players" ON public.players;
CREATE POLICY "superadmin_manage_players" ON public.players
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 8. PLAYER POSITION GROUP ─────────────────────────────────────────────────
-- Pivote N:M con timestamps de asignación (unassigned_at = NULL = activo)

CREATE TABLE IF NOT EXISTS public.player_position_group (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  position_group_id uuid NOT NULL REFERENCES public.position_groups(id) ON DELETE CASCADE,
  player_id         uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  assigned_at       date NOT NULL DEFAULT current_date,
  unassigned_at     date,
  UNIQUE(position_group_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_ppg_player ON public.player_position_group(player_id);
CREATE INDEX IF NOT EXISTS idx_ppg_group  ON public.player_position_group(position_group_id);

ALTER TABLE public.player_position_group ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_ppg" ON public.player_position_group;
CREATE POLICY "club_members_view_ppg" ON public.player_position_group
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.players p
      JOIN public.workspace_memberships wm ON wm.workspace_id = p.club_id
      WHERE p.id = player_position_group.player_id
        AND wm.user_id = auth.uid()
        AND wm.workspace_type = 'club'
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_ppg" ON public.player_position_group;
CREATE POLICY "superadmin_manage_ppg" ON public.player_position_group
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 9. PLAYER MEDICAL RECORDS ────────────────────────────────────────────────
-- Tabla aislada. RLS propio. Solo llega quien tiene can_view_medical = true.

CREATE TABLE IF NOT EXISTS public.player_medical_records (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id     uuid NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  record_type   text NOT NULL CHECK (record_type IN ('lesion', 'apto_fisico', 'alergia', 'medicacion', 'nota_clinica')),
  description   text,
  status        text CHECK (status IN ('activo', 'resuelto')),
  date          date NOT NULL DEFAULT current_date,
  recorded_by   uuid REFERENCES auth.users(id),
  estimated_return date,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pmr_player ON public.player_medical_records(player_id);

ALTER TABLE public.player_medical_records ENABLE ROW LEVEL SECURITY;

-- Patrón exacto del spec: el flag can_view_medical es la puerta, no el rol
DROP POLICY IF EXISTS "medical_data_access" ON public.player_medical_records;
CREATE POLICY "medical_data_access" ON public.player_medical_records
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.squad_staff ss
      JOIN public.players pl ON pl.current_squad_id = ss.squad_id
      WHERE pl.id = player_medical_records.player_id
        AND ss.user_id = auth.uid()
        AND ss.can_view_medical = true
    )
  );

DROP POLICY IF EXISTS "medical_data_write" ON public.player_medical_records;
CREATE POLICY "medical_data_write" ON public.player_medical_records
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.squad_staff ss
      JOIN public.players pl ON pl.current_squad_id = ss.squad_id
      WHERE pl.id = player_medical_records.player_id
        AND ss.user_id = auth.uid()
        AND ss.can_view_medical = true
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_medical" ON public.player_medical_records;
CREATE POLICY "superadmin_manage_medical" ON public.player_medical_records
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ═══════════════════════════════════════════════════════════════════════════
-- HELPER FUNCTION
-- ═══════════════════════════════════════════════════════════════════════════

-- Usado internamente por RPCs y RLS
CREATE OR REPLACE FUNCTION public.is_club_member(p_club_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.workspace_memberships
    WHERE user_id = auth.uid()
      AND workspace_type = 'club'
      AND workspace_id = p_club_id
  );
$$;


-- ═══════════════════════════════════════════════════════════════════════════
-- RPCs — SECURITY DEFINER, scopeadas por club
-- ═══════════════════════════════════════════════════════════════════════════

-- Lista de clubes a los que pertenece el usuario (para el workspace switcher)
CREATE OR REPLACE FUNCTION public.get_my_clubs()
RETURNS TABLE (
  club_id   uuid,
  club_name text,
  club_slug text,
  sport     text[],
  wm_role   text,
  joined_at timestamptz
)
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT c.id, c.name, c.slug, c.sport, wm.role, wm.joined_at
  FROM public.workspace_memberships wm
  JOIN public.clubs c ON c.id = wm.workspace_id
  WHERE wm.user_id = auth.uid()
    AND wm.workspace_type = 'club'
  ORDER BY wm.joined_at;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_clubs() TO authenticated;


-- Info del club + permisos del usuario logueado
CREATE OR REPLACE FUNCTION public.get_club_info(p_club_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_result jsonb;
BEGIN
  IF NOT public.is_club_member(p_club_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_a_member');
  END IF;

  SELECT jsonb_build_object(
    'ok',         true,
    'club',       jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'sport', c.sport),
    'membership', jsonb_build_object('role', wm.role),
    'staff', (
      SELECT jsonb_build_object(
        'role',                    ss.role,
        'can_view_medical',        ss.can_view_medical,
        'can_view_tactical',       ss.can_view_tactical,
        'can_edit_roster',         ss.can_edit_roster,
        'can_invite_staff',        ss.can_invite_staff,
        'can_create_match_events', ss.can_create_match_events,
        'can_create_training_events', ss.can_create_training_events,
        'can_create_gym_events',   ss.can_create_gym_events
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
  JOIN public.workspace_memberships wm
    ON wm.workspace_id = c.id
   AND wm.user_id = auth.uid()
   AND wm.workspace_type = 'club'
  WHERE c.id = p_club_id;

  RETURN COALESCE(v_result, jsonb_build_object('ok', false, 'reason', 'not_found'));
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_info(uuid) TO authenticated;


-- Roster completo del club con squad + grupos funcionales
CREATE OR REPLACE FUNCTION public.get_club_roster(p_club_id uuid)
RETURNS TABLE (
  player_id            uuid,
  full_name            text,
  jersey_number        int,
  playing_position     text,
  player_status        text,
  federation_status    text,
  federation_expiry    date,
  current_squad_id     uuid,
  current_squad_name   text,
  position_group_names text[]
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  IF NOT public.is_club_member(p_club_id) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
      p.id,
      p.full_name,
      p.jersey_number,
      p.playing_position,
      p.player_status,
      p.federation_status,
      p.federation_expiry,
      p.current_squad_id,
      sq.name,
      COALESCE(
        ARRAY_AGG(DISTINCT pg.name) FILTER (WHERE pg.name IS NOT NULL),
        '{}'::text[]
      )
    FROM public.players p
    JOIN public.squads sq ON sq.id = p.current_squad_id
    LEFT JOIN public.player_position_group ppg
           ON ppg.player_id = p.id AND ppg.unassigned_at IS NULL
    LEFT JOIN public.position_groups pg ON pg.id = ppg.position_group_id
    WHERE p.club_id = p_club_id
    GROUP BY
      p.id, p.full_name, p.jersey_number, p.playing_position,
      p.player_status, p.federation_status, p.federation_expiry,
      p.current_squad_id, sq.name
    ORDER BY p.full_name;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_roster(uuid) TO authenticated;


-- Sub-planteles del club (para filtros y UI de pases)
CREATE OR REPLACE FUNCTION public.get_club_squads(p_club_id uuid)
RETURNS TABLE (
  squad_id        uuid,
  squad_name      text,
  parent_squad_id uuid,
  player_count    bigint
)
LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
BEGIN
  IF NOT public.is_club_member(p_club_id) THEN
    RAISE EXCEPTION 'access_denied';
  END IF;

  RETURN QUERY
    SELECT
      sq.id,
      sq.name,
      sq.parent_squad_id,
      COUNT(p.id) AS player_count
    FROM public.squads sq
    LEFT JOIN public.players p ON p.current_squad_id = sq.id
    WHERE sq.club_id = p_club_id
    GROUP BY sq.id, sq.name, sq.parent_squad_id
    ORDER BY sq.parent_squad_id NULLS FIRST, sq.name;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_club_squads(uuid) TO authenticated;


-- ═══════════════════════════════════════════════════════════════════════════
-- SEED: Caranchos (solo estructura — los jugadores van por el script de Excel)
--
-- INSTRUCCIONES PARA CORRER MANUALMENTE:
-- 1. Correr esta migración completa primero.
-- 2. Con los IDs generados, insertar en workspace_memberships los accesos
--    de cada miembro del staff con su rol y permisos correspondientes.
-- 3. Correr el script de migración de Excel (a preparar por separado).
-- ═══════════════════════════════════════════════════════════════════════════

NOTIFY pgrst, 'reload schema';
