-- Duración de rutina en días.
--
-- `duration_weeks` no puede expresar el caso más común del club: la sesión del
-- miércoles dura UN día. Con semanas, esa rutina quedaba viva siete días y el
-- atleta la seguía viendo el domingo.
--
-- `duration_days` pasa a ser la fuente de verdad del vencimiento. Seguimos
-- escribiendo `duration_weeks` (redondeado para arriba) porque lo lee medio
-- producto; cuando no quede nadie leyéndolo, se borra.
--
-- Idempotente — se corre a mano en Supabase (ver memoria supabase-manual-sql).

ALTER TABLE public.routines
  ADD COLUMN IF NOT EXISTS duration_days integer;

ALTER TABLE public.routine_assignments
  ADD COLUMN IF NOT EXISTS duration_days integer;

-- Backfill: lo que ya existe estaba medido en semanas.
UPDATE public.routines
   SET duration_days = duration_weeks * 7
 WHERE duration_days IS NULL
   AND duration_weeks IS NOT NULL
   AND duration_weeks > 0;

UPDATE public.routine_assignments
   SET duration_days = duration_weeks * 7
 WHERE duration_days IS NULL
   AND duration_weeks IS NOT NULL
   AND duration_weeks > 0;

-- Un año es el techo de cualquier cosa que se programe acá.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'routines_duration_days_range'
  ) THEN
    ALTER TABLE public.routines
      ADD CONSTRAINT routines_duration_days_range
      CHECK (duration_days IS NULL OR (duration_days >= 1 AND duration_days <= 366));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'routine_assignments_duration_days_range'
  ) THEN
    ALTER TABLE public.routine_assignments
      ADD CONSTRAINT routine_assignments_duration_days_range
      CHECK (duration_days IS NULL OR (duration_days >= 1 AND duration_days <= 366));
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
