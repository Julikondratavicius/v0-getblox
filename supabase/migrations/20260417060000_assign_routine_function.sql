-- Función atómica para asignar rutina a cliente.
-- SECURITY DEFINER → corre con permisos del owner (postgres), bypasa RLS.
-- Verifica ownership con auth.uid() del coach que llama.

-- Asegurar que la columna existe (puede no estar en instancias viejas)
ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS current_routine_name text;

-- La función
CREATE OR REPLACE FUNCTION public.assign_routine_to_client(
  p_routine_id   uuid,
  p_client_id    uuid,
  p_routine_name text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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

  -- Insertar asignación solo si no existe una activa para ese cliente+rutina
  INSERT INTO public.routine_assignments (routine_id, client_id)
  SELECT p_routine_id, p_client_id
  WHERE NOT EXISTS (
    SELECT 1 FROM public.routine_assignments
    WHERE routine_id = p_routine_id
      AND client_id  = p_client_id
      AND unassigned_at IS NULL
  );

  -- Actualizar nombre de rutina actual en el cliente
  IF p_routine_name IS NOT NULL THEN
    UPDATE public.clients
    SET current_routine_name = p_routine_name
    WHERE id = p_client_id;
  END IF;
END;
$$;

-- Dar permisos de ejecución al rol autenticado
GRANT EXECUTE ON FUNCTION public.assign_routine_to_client(uuid, uuid, text) TO authenticated;

-- Recargar schema cache de PostgREST
NOTIFY pgrst, 'reload schema';
