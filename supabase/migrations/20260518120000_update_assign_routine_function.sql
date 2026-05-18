-- Actualizar RPC para aceptar duración y computar end_date.
-- También soft-unassign asignaciones activas previas del cliente.

CREATE OR REPLACE FUNCTION public.assign_routine_to_client(
  p_routine_id     uuid,
  p_client_id      uuid,
  p_routine_name   text DEFAULT NULL,
  p_duration_weeks int  DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_duration int;
BEGIN
  -- Verificar que la rutina pertenece al coach autenticado
  IF NOT EXISTS (
    SELECT 1 FROM public.routines
    WHERE id = p_routine_id AND trainer_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Rutina no encontrada o no pertenece al coach';
  END IF;

  -- Verificar que el cliente pertenece al coach autenticado
  IF NOT EXISTS (
    SELECT 1 FROM public.clients
    WHERE id = p_client_id AND trainer_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Cliente no encontrado o no pertenece al coach';
  END IF;

  -- Resolver duración: parámetro explícito > default de la rutina
  IF p_duration_weeks IS NOT NULL THEN
    v_duration := p_duration_weeks;
  ELSE
    SELECT duration_weeks INTO v_duration
    FROM public.routines WHERE id = p_routine_id;
  END IF;

  -- Soft-unassign asignaciones activas previas del cliente
  UPDATE public.routine_assignments
  SET unassigned_at = now()
  WHERE client_id = p_client_id AND unassigned_at IS NULL;

  -- Insertar nueva asignación con duración y end_date
  INSERT INTO public.routine_assignments (routine_id, client_id, duration_weeks, end_date)
  VALUES (
    p_routine_id,
    p_client_id,
    v_duration,
    now() + (COALESCE(v_duration, 4) || ' weeks')::interval
  );

  -- Actualizar nombre de rutina actual en el cliente
  IF p_routine_name IS NOT NULL THEN
    UPDATE public.clients
    SET current_routine_name = p_routine_name
    WHERE id = p_client_id;
  END IF;
END;
$$;

-- Revocar permisos de la firma anterior (3 params) y otorgar a la nueva (4 params)
DO $$
BEGIN
  BEGIN
    REVOKE EXECUTE ON FUNCTION public.assign_routine_to_client(uuid, uuid, text) FROM authenticated;
  EXCEPTION WHEN undefined_function THEN
    NULL;
  END;
END $$;

GRANT EXECUTE ON FUNCTION public.assign_routine_to_client(uuid, uuid, text, int) TO authenticated;

NOTIFY pgrst, 'reload schema';
