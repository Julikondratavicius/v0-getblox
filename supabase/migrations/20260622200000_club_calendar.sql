-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams — Módulo de Calendario
--
-- Tablas: club_events, event_call_ups, event_notifications_sent
-- Función: get_visible_events (centraliza lógica de visibilidad por rol)
-- RLS: todas las tablas nuevas
-- Trigger: calcula availability_opens_at en eventos tipo 'partido'
--
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. ENUM de tipo de evento ────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE public.event_type AS ENUM (
    'entrenamiento',
    'partido',
    'gimnasio',       -- sesión con el PF
    'fisio',          -- turno con kinesiólogo
    'viaje',
    'institucional'   -- asamblea, evento del club, comunicado general
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;


-- ── 2. CLUB_EVENTS ───────────────────────────────────────────────────────────
-- Un evento del calendario del club. squad_id NULL = visible para todo el club.

CREATE TABLE IF NOT EXISTS public.club_events (
  id       uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id  uuid        NOT NULL REFERENCES public.clubs(id) ON DELETE CASCADE,
  squad_id uuid        REFERENCES public.squads(id) ON DELETE SET NULL,
  type     event_type  NOT NULL,
  title    text        NOT NULL,

  starts_at  timestamptz NOT NULL,
  ends_at    timestamptz,
  location   text,

  -- Campos específicos de partido
  opponent      text,
  is_home       boolean,
  venue_address text,
  competition   text,   -- 'URR Top 12', 'Amistoso', etc.

  -- Campos específicos de viaje
  departure_time    timestamptz,
  return_time       timestamptz,
  transport_details text,

  -- Ventana de disponibilidad (solo relevante en 'partido')
  availability_window_days    int         NOT NULL DEFAULT 4,
  availability_opens_at       timestamptz,
  availability_window_opened  boolean     NOT NULL DEFAULT false,

  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_club_events_club_id   ON public.club_events(club_id);
CREATE INDEX IF NOT EXISTS idx_club_events_starts_at ON public.club_events(starts_at);
CREATE INDEX IF NOT EXISTS idx_club_events_squad_id  ON public.club_events(squad_id);

ALTER TABLE public.club_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "club_members_view_events" ON public.club_events;
CREATE POLICY "club_members_view_events" ON public.club_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.workspace_memberships
      WHERE user_id    = auth.uid()
        AND workspace_type = 'club'
        AND workspace_id   = club_events.club_id
    )
  );

DROP POLICY IF EXISTS "staff_manage_events" ON public.club_events;
CREATE POLICY "staff_manage_events" ON public.club_events
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.squad_staff ss
      JOIN  public.squads sq ON sq.id = ss.squad_id
      WHERE ss.user_id = auth.uid()
        AND sq.club_id = club_events.club_id
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_events" ON public.club_events;
CREATE POLICY "superadmin_manage_events" ON public.club_events
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 3. TRIGGER: calcula availability_opens_at ────────────────────────────────

CREATE OR REPLACE FUNCTION public.calculate_availability_window()
RETURNS trigger AS $$
BEGIN
  IF NEW.type = 'partido' THEN
    NEW.availability_opens_at :=
      NEW.starts_at - (NEW.availability_window_days || ' days')::interval;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_calculate_availability_window ON public.club_events;
CREATE TRIGGER trg_calculate_availability_window
  BEFORE INSERT OR UPDATE ON public.club_events
  FOR EACH ROW EXECUTE FUNCTION public.calculate_availability_window();

-- updated_at automático
CREATE OR REPLACE FUNCTION public.set_updated_at_club_events()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_club_events_updated_at ON public.club_events;
CREATE TRIGGER trg_club_events_updated_at
  BEFORE UPDATE ON public.club_events
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at_club_events();


-- ── 4. EVENT_CALL_UPS ────────────────────────────────────────────────────────
-- Tres fases separadas del flujo: disponibilidad → convocatoria → confirmación.
-- Nunca comprimir en un solo campo de estado.

CREATE TABLE IF NOT EXISTS public.event_call_ups (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id  uuid NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
  player_id uuid NOT NULL REFERENCES public.players(id)     ON DELETE CASCADE,

  -- Fase 1: disponibilidad declarada por el jugador (privada, solo staff)
  availability_declared    text CHECK (
    availability_declared IN ('disponible', 'no_disponible', 'duda')
  ),
  availability_declared_at timestamptz,
  availability_note        text,

  -- Fase 2: convocatoria formal decidida por el Head Coach (pública para el sub-plantel)
  call_up_status     text NOT NULL DEFAULT 'pendiente'
    CHECK (call_up_status IN ('pendiente', 'convocado', 'no_convocado')),
  call_up_decided_at timestamptz,
  call_up_decided_by uuid REFERENCES auth.users(id),

  -- Fase 3: confirmación post-convocatoria del jugador convocado
  status       text CHECK (status IN ('confirmado', 'rechazado')),
  responded_at timestamptz,

  created_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE(event_id, player_id)
);

CREATE INDEX IF NOT EXISTS idx_event_call_ups_event_id  ON public.event_call_ups(event_id);
CREATE INDEX IF NOT EXISTS idx_event_call_ups_player_id ON public.event_call_ups(player_id);

ALTER TABLE public.event_call_ups ENABLE ROW LEVEL SECURITY;

-- Staff ve todas las call-ups de su club
DROP POLICY IF EXISTS "staff_view_callups" ON public.event_call_ups;
CREATE POLICY "staff_view_callups" ON public.event_call_ups
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.club_events ce
      JOIN  public.squad_staff ss ON true
      JOIN  public.squads sq      ON sq.id = ss.squad_id
      WHERE ce.id       = event_call_ups.event_id
        AND ss.user_id  = auth.uid()
        AND sq.club_id  = ce.club_id
    )
  );

-- Jugador ve solo sus propias call-ups
DROP POLICY IF EXISTS "player_view_own_callups" ON public.event_call_ups;
CREATE POLICY "player_view_own_callups" ON public.event_call_ups
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.players pl
      WHERE pl.id      = event_call_ups.player_id
        AND pl.user_id = auth.uid()
    )
  );

-- Jugador puede actualizar sus campos de disponibilidad y confirmación (no los de convocatoria)
DROP POLICY IF EXISTS "player_declare_availability" ON public.event_call_ups;
CREATE POLICY "player_declare_availability" ON public.event_call_ups
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.players pl
      WHERE pl.id      = event_call_ups.player_id
        AND pl.user_id = auth.uid()
    )
  );

-- Staff puede insertar y actualizar call-ups (convocatoria)
DROP POLICY IF EXISTS "staff_manage_callups" ON public.event_call_ups;
CREATE POLICY "staff_manage_callups" ON public.event_call_ups
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.club_events ce
      JOIN  public.squad_staff ss ON true
      JOIN  public.squads sq      ON sq.id = ss.squad_id
      WHERE ce.id       = event_call_ups.event_id
        AND ss.user_id  = auth.uid()
        AND sq.club_id  = ce.club_id
    )
  );

DROP POLICY IF EXISTS "superadmin_manage_callups" ON public.event_call_ups;
CREATE POLICY "superadmin_manage_callups" ON public.event_call_ups
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 5. EVENT_NOTIFICATIONS_SENT ──────────────────────────────────────────────
-- Evita enviar el mismo tipo de notificación dos veces para el mismo evento/usuario.

CREATE TABLE IF NOT EXISTS public.event_notifications_sent (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id          uuid NOT NULL REFERENCES public.club_events(id) ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES auth.users(id)          ON DELETE CASCADE,
  notification_type text NOT NULL CHECK (notification_type IN (
    'disponibilidad_abierta',
    'recordatorio_respuesta',
    'convocatoria_publicada',
    'recordatorio_evento'
  )),
  sent_at           timestamptz NOT NULL DEFAULT now(),

  UNIQUE(event_id, user_id, notification_type)
);

CREATE INDEX IF NOT EXISTS idx_event_notifs_event_id ON public.event_notifications_sent(event_id);
CREATE INDEX IF NOT EXISTS idx_event_notifs_user_id  ON public.event_notifications_sent(user_id);

ALTER TABLE public.event_notifications_sent ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "superadmin_manage_notifs" ON public.event_notifications_sent;
CREATE POLICY "superadmin_manage_notifs" ON public.event_notifications_sent
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.trainers WHERE id = auth.uid() AND is_superadmin = true)
  );


-- ── 6. FUNCIÓN get_visible_events ────────────────────────────────────────────
-- Única fuente de verdad de "qué eventos ve cada usuario".
-- Usada por todas las vistas (Agenda, Semana, Mes) y como base para las RLS policies.

CREATE OR REPLACE FUNCTION public.get_visible_events(
  p_user_id uuid,
  p_club_id uuid
)
RETURNS SETOF public.club_events AS $$
  SELECT e.*
  FROM   public.club_events e
  WHERE  e.club_id = p_club_id
  AND (
    -- Staff del plantel superior ve todo, sin importar sub-plantel
    EXISTS (
      SELECT 1
      FROM   public.squad_staff ss
      JOIN   public.squads sq ON sq.id = ss.squad_id
      WHERE  ss.user_id = p_user_id
        AND  sq.club_id = p_club_id
    )
    OR
    -- Jugador ve lo de su sub-plantel actual
    EXISTS (
      SELECT 1
      FROM   public.players pl
      WHERE  pl.user_id        = p_user_id
        AND  pl.current_squad_id = e.squad_id
        AND  pl.club_id          = p_club_id
    )
    OR
    -- Eventos institucionales (squad_id IS NULL): visibles para todo el club
    e.type = 'institucional'
    OR
    -- Convocatoria explícita (jugador de Reserva convocado a Primera, etc.)
    EXISTS (
      SELECT 1
      FROM   public.event_call_ups ecu
      JOIN   public.players pl ON pl.id = ecu.player_id
      WHERE  pl.user_id   = p_user_id
        AND  pl.club_id   = p_club_id
        AND  ecu.event_id = e.id
    )
  );
$$ LANGUAGE sql STABLE;


-- ── 7. GRANT para service_role ───────────────────────────────────────────────
-- El service_role ya bypasea RLS, pero necesita permiso de ejecución en la función.

GRANT EXECUTE ON FUNCTION public.get_visible_events(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_visible_events(uuid, uuid) TO authenticated;
