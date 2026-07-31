-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX Teams — Realtime en event_call_ups
--
-- La pantalla de convocatoria muestra las respuestas del plantel en vivo: cuando
-- un jugador contesta desde su app, la fila entra sola en el panel del coach.
-- Para eso la tabla tiene que estar en la publicación de Realtime.
--
-- REPLICA IDENTITY FULL: sin esto los eventos UPDATE llegan sin los valores
-- viejos y sin las columnas que no cambiaron, que es justo lo que necesitamos
-- para saber de qué evento es la fila que cambió.
--
-- Ver docs/convocatorias-jornada.md
-- Idempotente. Correr en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════

ALTER TABLE public.event_call_ups REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM   pg_publication_tables
    WHERE  pubname     = 'supabase_realtime'
      AND  schemaname  = 'public'
      AND  tablename   = 'event_call_ups'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.event_call_ups;
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
