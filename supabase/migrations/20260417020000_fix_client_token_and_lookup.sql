-- 1) client_token siempre se genera automáticamente en rows nuevas
ALTER TABLE public.clients
  ALTER COLUMN client_token SET DEFAULT replace(gen_random_uuid()::text, '-', '');

-- 2) Rellenar clientes existentes sin token
UPDATE public.clients
  SET client_token = replace(gen_random_uuid()::text, '-', '')
  WHERE client_token IS NULL;

-- 3) Función SECURITY DEFINER: obtener datos de un cliente por token
--    Necesaria para que el alumno pueda ver su nombre y email antes de
--    autenticarse (la RLS no permite leer filas con user_id IS NULL).
CREATE OR REPLACE FUNCTION public.get_client_by_token(p_token text)
RETURNS TABLE (
  id         uuid,
  name       text,
  email      text,
  client_token text
)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT id, name, email, client_token
  FROM public.clients
  WHERE client_token = p_token
  LIMIT 1;
$$;
