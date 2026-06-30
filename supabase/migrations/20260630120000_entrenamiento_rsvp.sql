-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams — Disponibilidad (RSVP) también en ENTRENAMIENTOS
--
-- Hasta ahora la disponibilidad (¿estás? sí/no/duda) solo existía en 'partido'.
-- Esta migración la habilita también en 'entrenamiento':
--   1. El trigger setea availability_opens_at apenas se crea el entrenamiento
--      (la disponibilidad abre al instante, no N días antes como el partido).
--   2. sync_event_availability_callups crea las filas de call-up para el plantel
--      del entrenamiento (antes las borraba por no ser partido).
--
-- get_player_calendar NO necesita cambios: ya devuelve los campos de
-- disponibilidad para cualquier tipo de evento.
--
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1. Trigger: ventana de disponibilidad también para entrenamiento ──────────
CREATE OR REPLACE FUNCTION public.calculate_availability_window()
RETURNS trigger AS $$
BEGIN
  IF NEW.type = 'partido' THEN
    NEW.availability_opens_at :=
      NEW.starts_at - (NEW.availability_window_days || ' days')::interval;
  ELSIF NEW.type = 'entrenamiento' THEN
    -- En entrenamiento la disponibilidad abre apenas se crea el evento.
    NEW.availability_opens_at := COALESCE(NEW.availability_opens_at, now());
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- El trigger trg_calculate_availability_window ya existe; solo redefinimos la función.


-- ── 2. sync_event_availability_callups: aceptar partido Y entrenamiento ───────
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
  v_event public.club_events%ROWTYPE;
  v_created integer := 0;
BEGIN
  SELECT * INTO v_event
  FROM public.club_events
  WHERE id = p_event_id;

  IF NOT FOUND THEN
    RETURN 0;
  END IF;

  -- Solo partido y entrenamiento llevan disponibilidad. El resto de tipos
  -- limpia cualquier fila pendiente sin tocar las que ya tienen respuesta.
  IF v_event.type NOT IN ('partido', 'entrenamiento') THEN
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

  WITH target_players AS (
    SELECT p.id
    FROM public.players p
    WHERE p.club_id = v_event.club_id
      AND p.player_status = 'disponible'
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
      AND p.player_status = 'disponible'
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

NOTIFY pgrst, 'reload schema';
