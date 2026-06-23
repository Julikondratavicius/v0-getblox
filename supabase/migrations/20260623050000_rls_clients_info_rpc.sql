-- RLS Fase 1 — RPC de info personal del atleta sobre `clients` por token.
-- Mismo patrón que update_client_strength: SECURITY DEFINER, resuelve por
-- client_token y solo toca ese cliente. No prende RLS.
-- Pantalla: /perfil/informacion.

CREATE OR REPLACE FUNCTION public.update_client_info(
  p_token    text,
  p_name     text,
  p_email    text,
  p_whatsapp text,
  p_notes    text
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

  -- Mismo comportamiento que el update directo de la pantalla:
  -- name queda como viene (trim); el resto null si está vacío.
  UPDATE public.clients
  SET    name     = btrim(p_name),
         email    = NULLIF(btrim(p_email), ''),
         whatsapp = NULLIF(btrim(p_whatsapp), ''),
         notes    = NULLIF(btrim(p_notes), '')
  WHERE  id = v_client_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_client_info(text, text, text, text, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
