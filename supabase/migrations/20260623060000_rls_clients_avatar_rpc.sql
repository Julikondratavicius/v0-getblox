-- RLS Fase 1 — RPC de avatar del atleta sobre `clients` por token.
-- Mismo patrón: SECURITY DEFINER, resuelve por client_token, solo ese cliente.
-- No prende RLS. Pantalla: /c/[token]/perfil (foto de perfil).

CREATE OR REPLACE FUNCTION public.update_client_avatar(
  p_token      text,
  p_avatar_url text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_client_id uuid;
BEGIN
  SELECT id INTO v_client_id
  FROM   public.clients
  WHERE  client_token = p_token
  LIMIT  1;

  IF v_client_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_token');
  END IF;

  UPDATE public.clients
  SET    avatar_url = p_avatar_url
  WHERE  id = v_client_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_client_avatar(text, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
