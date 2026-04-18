-- Evitar que el coach "robe" el slot de usuario de su propio cliente.
-- Si el coach visita la URL del alumno mientras está autenticado,
-- claim_client_by_token NO debe vincularlo como si fuera el alumno.
-- La condición `trainer_id != auth.uid()` lo previene.

CREATE OR REPLACE FUNCTION public.claim_client_by_token(p_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.clients
  SET user_id = auth.uid()
  WHERE client_token = p_token
    AND user_id IS NULL
    AND auth.uid() IS NOT NULL
    AND trainer_id != auth.uid();  -- el coach no puede reclamar sus propios clientes
END;
$$;

-- Recargar schema cache de PostgREST
NOTIFY pgrst, 'reload schema';
