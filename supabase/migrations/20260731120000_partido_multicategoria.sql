-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams — Partido multi-categoría + respuestas ricas de disponibilidad
--
-- Un partido se crea una vez y genera N eventos (uno por categoría) unidos por
-- match_group_id. Cada jugador sigue viendo solo el de SU categoría, porque la
-- visibilidad ya se resuelve por squad_id — no se toca esa lógica.
--
-- Gateado para testeo: el comportamiento nuevo de sync_event_availability_callups
-- (preguntarle a TODO el plantel, no solo a los player_status='disponible') aplica
-- únicamente a eventos con match_group_id. Los eventos viejos siguen igual.
--
-- Ver docs/convocatorias-jornada.md
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. Agrupación de partidos ────────────────────────────────────────────────

ALTER TABLE public.club_events
  ADD COLUMN IF NOT EXISTS match_group_id uuid;

CREATE INDEX IF NOT EXISTS idx_club_events_match_group
  ON public.club_events(match_group_id)
  WHERE match_group_id IS NOT NULL;

COMMENT ON COLUMN public.club_events.match_group_id IS
  'Agrupa los partidos creados juntos (mismo rival, misma fecha, N categorías con horarios distintos).';


-- ── 2. Respuestas más ricas en la convocatoria ───────────────────────────────
-- availability_declared responde "¿venís?". La condición física es otra pregunta
-- y va en su propia columna en vez de seguir apilando valores en el mismo campo.

ALTER TABLE public.event_call_ups
  ADD COLUMN IF NOT EXISTS availability_condition text,
  ADD COLUMN IF NOT EXISTS availability_reason    text,
  ADD COLUMN IF NOT EXISTS role                   text,
  ADD COLUMN IF NOT EXISTS sort_order             int;

DO $$ BEGIN
  ALTER TABLE public.event_call_ups
    DROP CONSTRAINT IF EXISTS event_call_ups_availability_condition_check;
  ALTER TABLE public.event_call_ups
    ADD CONSTRAINT event_call_ups_availability_condition_check
    CHECK (availability_condition IS NULL OR availability_condition IN (
      'pleno',      -- llega entero
      'molestia',   -- disponible pero tocado
      'volviendo'   -- volviendo de una lesión
    ));

  ALTER TABLE public.event_call_ups
    DROP CONSTRAINT IF EXISTS event_call_ups_availability_reason_check;
  ALTER TABLE public.event_call_ups
    ADD CONSTRAINT event_call_ups_availability_reason_check
    CHECK (availability_reason IS NULL OR availability_reason IN (
      'trabajo', 'viaje', 'lesion', 'familiar', 'otro'
    ));

  ALTER TABLE public.event_call_ups
    DROP CONSTRAINT IF EXISTS event_call_ups_role_check;
  ALTER TABLE public.event_call_ups
    ADD CONSTRAINT event_call_ups_role_check
    CHECK (role IS NULL OR role IN ('titular', 'suplente'));
END $$;


-- ── 3. sync_event_availability_callups ───────────────────────────────────────
-- Cambio: en los partidos multi-categoría (match_group_id NOT NULL) se le pregunta
-- a TODO el plantel de la categoría, no solo a los que están 'disponible'.
--
-- Por qué: el que viene tocado o volviendo de una lesión es justamente el que más
-- te importa que conteste. El estado del roster pasa a ser contexto para el coach,
-- no un filtro de quién puede responder.
--
-- Los eventos sin match_group_id conservan el comportamiento viejo, así el club en
-- producción no cambia hasta que se suelte el flujo nuevo.

CREATE OR REPLACE FUNCTION public.sync_event_availability_callups(
  p_event_id uuid,
  p_mark_opened boolean DEFAULT false
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event   public.club_events%ROWTYPE;
  v_created integer := 0;
  v_all     boolean := false;
BEGIN
  SELECT * INTO v_event
  FROM public.club_events
  WHERE id = p_event_id;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  IF v_event.type <> 'partido' THEN
    DELETE FROM public.event_call_ups ecu
    WHERE ecu.event_id = p_event_id
      AND ecu.call_up_status = 'pendiente'
      AND ecu.availability_declared IS NULL
      AND ecu.status IS NULL;

    UPDATE public.club_events
       SET availability_window_opened = false
     WHERE id = p_event_id;

    RETURN 0;
  END IF;

  -- Gate de testeo: solo los partidos del flujo nuevo le preguntan a todo el plantel.
  v_all := v_event.match_group_id IS NOT NULL;

  WITH target_players AS (
    SELECT p.id
    FROM public.players p
    WHERE p.club_id = v_event.club_id
      AND (v_all OR p.player_status = 'disponible')
      AND (
        v_event.squad_id IS NULL
        OR p.current_squad_id = v_event.squad_id
        OR EXISTS (
          SELECT 1
          FROM public.squads s
          WHERE s.id = p.current_squad_id
            AND s.parent_squad_id = v_event.squad_id
        )
      )
  )
  DELETE FROM public.event_call_ups ecu
  WHERE ecu.event_id = p_event_id
    AND ecu.call_up_status = 'pendiente'
    AND ecu.availability_declared IS NULL
    AND ecu.status IS NULL
    AND NOT EXISTS (
      SELECT 1 FROM target_players tp WHERE tp.id = ecu.player_id
    );

  WITH target_players AS (
    SELECT p.id
    FROM public.players p
    WHERE p.club_id = v_event.club_id
      AND (v_all OR p.player_status = 'disponible')
      AND (
        v_event.squad_id IS NULL
        OR p.current_squad_id = v_event.squad_id
        OR EXISTS (
          SELECT 1
          FROM public.squads s
          WHERE s.id = p.current_squad_id
            AND s.parent_squad_id = v_event.squad_id
        )
      )
  ),
  inserted AS (
    INSERT INTO public.event_call_ups (event_id, player_id, call_up_status)
    SELECT p_event_id, tp.id, 'pendiente'
    FROM target_players tp
    ON CONFLICT (event_id, player_id) DO NOTHING
    RETURNING id
  )
  SELECT count(*) INTO v_created
  FROM inserted;

  UPDATE public.club_events
     SET availability_window_opened =
       availability_window_opened
       OR p_mark_opened
       OR (availability_opens_at IS NOT NULL AND availability_opens_at <= now())
   WHERE id = p_event_id;

  RETURN v_created;
END;
$$;

GRANT EXECUTE ON FUNCTION public.sync_event_availability_callups(uuid, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sync_event_availability_callups(uuid, boolean) TO service_role;


-- ── 4. Ventana de disponibilidad con "al crear" ──────────────────────────────
-- availability_window_days = 0 significa "preguntar ya". El trigger de hoy calcula
-- starts_at - 0 días = starts_at, que abriría recién el día del partido. Se corrige
-- para que 0 abra la ventana en el momento de la creación.

CREATE OR REPLACE FUNCTION public.calculate_availability_window()
RETURNS trigger AS $$
BEGIN
  IF NEW.type = 'partido' THEN
    IF COALESCE(NEW.availability_window_days, 2) <= 0 THEN
      NEW.availability_opens_at := now();
    ELSE
      NEW.availability_opens_at :=
        NEW.starts_at - (NEW.availability_window_days || ' days')::interval;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ BEGIN
  ALTER TABLE public.club_events
    DROP CONSTRAINT IF EXISTS club_events_availability_window_days_check;
  ALTER TABLE public.club_events
    ADD CONSTRAINT club_events_availability_window_days_check
    CHECK (availability_window_days >= 0 AND availability_window_days <= 30);
END $$;


NOTIFY pgrst, 'reload schema';
