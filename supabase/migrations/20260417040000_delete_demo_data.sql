-- Limpieza total de datos demo.
-- El trainer demo (00000000-0000-0000-0000-000000000001) se usaba en desarrollo
-- con RLS deshabilitado. Con auth real habilitada ya no es necesario y bloquea el funcionamiento.
--
-- Orden obligatorio por constraints FK:
--   1. Borrar rutinas (ON DELETE CASCADE limpia routine_days / sections / exercises / assignments)
--   2. Borrar trainer (ON DELETE CASCADE limpia clients → session_logs)

DO $$
DECLARE
  demo_id uuid := '00000000-0000-0000-0000-000000000001';
BEGIN
  -- 1. Borrar rutinas del trainer demo (cascade limpia toda la estructura)
  DELETE FROM public.routines WHERE trainer_id = demo_id;

  -- 2. Borrar trainer demo (cascade limpia clients y sus session_logs)
  DELETE FROM public.trainers WHERE id = demo_id;
END;
$$;

-- Recargar schema cache de PostgREST
NOTIFY pgrst, 'reload schema';
