-- ═══════════════════════════════════════════════════════════════════════════
-- RLS Fase 1 — RPCs para escritura del atleta sobre `clients` por token
--
-- Objetivo: que el atleta pueda guardar sus datos SIN tocar la tabla `clients`
-- directo, para poder prender RLS más adelante sin romper la app. Cada RPC es
-- SECURITY DEFINER, resuelve el cliente por su client_token (credencial del
-- atleta) y solo actualiza ESE cliente — imposible tocar otro.
--
-- Esta migración NO prende RLS. Solo agrega las funciones. La app las usa con
-- fallback al update directo si todavía no están desplegadas → cero rotura.
--
-- Primer RPC: strength_data (pantalla /perfil/fuerza-base).
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.update_client_strength(
  p_token text,
  p_data  jsonb
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_client_id uuid;
BEGIN
  -- El token es la credencial del atleta: resuelve su propio cliente.
  SELECT id INTO v_client_id
  FROM   public.clients
  WHERE  client_token = p_token
  LIMIT  1;

  IF v_client_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'invalid_token');
  END IF;

  UPDATE public.clients
  SET    strength_data = COALESCE(p_data, '{}'::jsonb)
  WHERE  id = v_client_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_client_strength(text, jsonb) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
