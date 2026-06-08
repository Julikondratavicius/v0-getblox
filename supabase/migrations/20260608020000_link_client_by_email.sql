-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Fix: vincular alumno por email cuando ya tiene cuenta (already_exists)
--
-- Problema:
--   Cuando el coach invita a un alumno que ya tiene cuenta en Supabase,
--   inviteUserByEmail retorna "already registered" y NO envía email.
--   El route /api/blox-admin/invite-client devuelve { already_exists: true }
--   pero nunca llama claim_client_by_token → clients.user_id queda NULL.
--   El alumno abre el link y ve "Link sin acceso" en lugar de la app.
--
-- Solución:
--   Función SECURITY DEFINER que accede a auth.users (schema auth, no expuesto
--   por RLS normal) para buscar el uid por email y actualizar clients.user_id.
--   Solo se puede llamar desde el servidor (route handler con service_role)
--   porque acepta p_email como parámetro → no es llamable de forma segura
--   desde el cliente sin validación adicional.
-- ═══════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.link_client_by_email_and_token(
  p_email text,
  p_token text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth, public
AS $$
DECLARE
  v_user_id        uuid;
  v_existing_token text;
BEGIN
  -- 1. Buscar el user_id del usuario por email en auth.users
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = lower(trim(p_email))
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'user_not_found');
  END IF;

  -- 2. Ver si el usuario ya está vinculado a otro token
  SELECT client_token INTO v_existing_token
  FROM public.clients
  WHERE user_id = v_user_id
  LIMIT 1;

  IF v_existing_token IS NOT NULL AND v_existing_token != p_token THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'already_linked_other_token', 'token', v_existing_token);
  END IF;

  -- 3. Si ya está vinculado al mismo token, no hay nada que hacer
  IF v_existing_token = p_token THEN
    RETURN jsonb_build_object('ok', true, 'reason', 'already_linked_same_token');
  END IF;

  -- 4. Vincular: solo si user_id IS NULL y no es el propio trainer
  UPDATE public.clients
  SET user_id = v_user_id
  WHERE client_token = p_token
    AND user_id IS NULL
    AND trainer_id != v_user_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'update_failed');
  END IF;

  RETURN jsonb_build_object('ok', true, 'reason', 'linked');
END;
$$;

-- Solo el rol service_role puede llamar esta función (no anon ni authenticated)
REVOKE EXECUTE ON FUNCTION public.link_client_by_email_and_token(text, text) FROM PUBLIC, anon, authenticated;
GRANT  EXECUTE ON FUNCTION public.link_client_by_email_and_token(text, text) TO service_role;

NOTIFY pgrst, 'reload schema';
