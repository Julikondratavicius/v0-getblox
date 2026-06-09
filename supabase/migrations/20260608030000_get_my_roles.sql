-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Roles duales: un usuario puede ser coach Y atleta al mismo tiempo
--
-- Diseño:
--   auth.users (1 cuenta por persona)
--     ├── trainers.id = auth.uid()  → es coach
--     └── clients.user_id = auth.uid() → es atleta de OTRO coach
--
-- Esta migración agrega:
-- 1. get_my_roles() → devuelve { is_coach, client_token } para el usuario actual
--
-- NOTA: la limpieza de trainers huérfanos se hace manualmente con el script
-- del README porque algunos pueden tener rutinas/clientes asociados.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.get_my_roles()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_coach   boolean := false;
  v_client_tok text    := null;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('is_coach', false, 'client_token', null);
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.trainers WHERE id = auth.uid()
  ) INTO v_is_coach;

  SELECT client_token INTO v_client_tok
  FROM public.clients
  WHERE user_id = auth.uid()
  LIMIT 1;

  RETURN jsonb_build_object(
    'is_coach',      v_is_coach,
    'client_token',  v_client_tok
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_roles() TO authenticated;

NOTIFY pgrst, 'reload schema';
