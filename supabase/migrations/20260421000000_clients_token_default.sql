-- Asegurar que client_token tiene DEFAULT para que nuevos clientes siempre tengan token.
-- También rellenar los clientes existentes que no tienen token aún.

ALTER TABLE public.clients
  ALTER COLUMN client_token SET DEFAULT replace(gen_random_uuid()::text, '-', '');

UPDATE public.clients
  SET client_token = replace(gen_random_uuid()::text, '-', '')
  WHERE client_token IS NULL;

NOTIFY pgrst, 'reload schema';
