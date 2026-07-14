-- BLOX - Calendario: volver a los tipos originales
--
-- La prueba de la vista dedicada no debe introducir nuevos tipos de evento.
-- Si la migracion anterior ya corrio, esta recrea el enum con los valores
-- actuales siempre que no existan eventos guardados con los valores removidos.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = 'event_type'
      AND e.enumlabel IN ('reunion', 'evaluacion', 'recuperacion', 'medica', 'personalizado')
  ) THEN
    RETURN;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.club_events
    WHERE type::text IN ('reunion', 'evaluacion', 'recuperacion', 'medica', 'personalizado')
  ) THEN
    RAISE EXCEPTION 'No se puede remover tipos extra de event_type: existen club_events usando esos valores.';
  END IF;

  ALTER TYPE public.event_type RENAME TO event_type_with_extra_calendar_values;

  CREATE TYPE public.event_type AS ENUM (
    'entrenamiento',
    'partido',
    'gimnasio',
    'fisio',
    'viaje',
    'institucional'
  );

  ALTER TABLE public.club_events
    ALTER COLUMN type TYPE public.event_type
    USING type::text::public.event_type;

  DROP TYPE public.event_type_with_extra_calendar_values;
END $$;

NOTIFY pgrst, 'reload schema';
