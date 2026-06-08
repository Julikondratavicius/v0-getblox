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
-- 2. Limpieza de trainers huérfanos (id sin auth user real)
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1) Función: ¿qué roles tengo? ───────────────────────────────────────────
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

-- ─── 2) Limpiar trainers huérfanos ───────────────────────────────────────────
-- Borra filas en trainers cuyo id no existe en auth.users.
-- Estas filas son imposibles de usar (FK violada) y bloquean la integridad.
-- NOTA: este DELETE solo funciona si la FK a auth.users está habilitada.
-- Si no hay FK, las filas huérfanas no causan errores pero tampoco sirven.

DELETE FROM public.trainers t
WHERE NOT EXISTS (
  SELECT 1 FROM auth.users u WHERE u.id = t.id
);

-- ─── 3) Fix puntual para data corrupta conocida ───────────────────────────────
-- Si el usuario corrió el UPDATE anterior y recibió FK violation, significa
-- que el trainer row tiene un ID inválido. El fix manual es:
--
--   a) Identificar el auth user real por email:
--      SELECT id FROM auth.users WHERE email = 'el@email.com';
--
--   b) Insertar trainer row con el UID correcto:
--      INSERT INTO trainers (id, email, name, role, plan, created_at)
--      VALUES ('<uid-real>', 'el@email.com', '', 'coach_solo', 'free', now())
--      ON CONFLICT (id) DO NOTHING;
--
-- El DELETE de arriba ya borra el row huérfano.

NOTIFY pgrst, 'reload schema';
