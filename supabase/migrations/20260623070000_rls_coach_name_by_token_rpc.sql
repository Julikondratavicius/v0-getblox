-- RLS Fase 1 — RPC para leer el nombre del coach por client_token.
-- Lo usa la pantalla /auth/set-password (muestra "tu coach X te invitó").
-- Es token-pura: corre alrededor del set-password, sin user_id linkeado todavía.
-- SECURITY DEFINER resuelve clients + trainers por token → cuando prendamos RLS
-- en clients Y trainers, esta lectura sigue funcionando.

CREATE OR REPLACE FUNCTION public.get_coach_name_by_client_token(p_token text)
RETURNS text
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT t.name
  FROM   public.clients  c
  JOIN   public.trainers t ON t.id = c.trainer_id
  WHERE  c.client_token = p_token
  LIMIT  1;
$$;

GRANT EXECUTE ON FUNCTION public.get_coach_name_by_client_token(text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
