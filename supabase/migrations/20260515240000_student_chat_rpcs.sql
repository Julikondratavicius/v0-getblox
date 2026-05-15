-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — RPCs SECURITY DEFINER para el chat del alumno
--
-- Problema: el chat del alumno depende de que clients.user_id esté seteado
-- (vía claim_client_by_token) para que las policies de RLS de messages
-- funcionen. Cualquier fallo silencioso en claim → chat roto.
--
-- Solución: RPCs SECURITY DEFINER que operan por token (la credencial
-- existente del alumno). Coherente con el modelo de seguridad actual:
-- el token en la URL es el acceso del alumno.
--
-- También auto-claimea el user_id si el alumno está autenticado con
-- Supabase Auth, para que Realtime siga funcionando.
-- ═══════════════════════════════════════════════════════════════════════════

-- ─── 1) Leer mensajes por token ───────────────────────────────────────────────
DROP FUNCTION IF EXISTS public.get_messages_for_token(text);
CREATE FUNCTION public.get_messages_for_token(p_token text)
RETURNS TABLE (
  id         uuid,
  client_id  uuid,
  trainer_id uuid,
  direction  text,
  body       text,
  channel    text,
  sent_at    timestamptz,
  read_at    timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT
    m.id, m.client_id, m.trainer_id, m.direction::text,
    m.body, m.channel::text, m.sent_at, m.read_at
  FROM public.messages m
  INNER JOIN public.clients c ON c.id = m.client_id
  WHERE c.client_token = p_token
    AND m.channel != 'note'
  ORDER BY m.sent_at ASC
  LIMIT 200;
$$;

GRANT EXECUTE ON FUNCTION public.get_messages_for_token(text) TO anon, authenticated;

-- ─── 2) Enviar mensaje por token ──────────────────────────────────────────────
DROP FUNCTION IF EXISTS public.send_message_for_token(text, text);
CREATE FUNCTION public.send_message_for_token(p_token text, p_body text)
RETURNS TABLE (
  id         uuid,
  client_id  uuid,
  trainer_id uuid,
  direction  text,
  body       text,
  channel    text,
  sent_at    timestamptz,
  read_at    timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id  uuid;
  v_trainer_id uuid;
BEGIN
  SELECT id, trainer_id INTO v_client_id, v_trainer_id
  FROM public.clients
  WHERE client_token = p_token
  LIMIT 1;

  IF v_client_id IS NULL THEN
    RAISE EXCEPTION 'Cliente no encontrado para el token proporcionado';
  END IF;

  -- Auto-claim: si el alumno está autenticado y user_id es null, vincularlo
  IF auth.uid() IS NOT NULL THEN
    UPDATE public.clients
    SET user_id = auth.uid()
    WHERE client_token = p_token
      AND user_id IS NULL
      AND trainer_id != auth.uid();
  END IF;

  RETURN QUERY
    INSERT INTO public.messages (trainer_id, client_id, direction, body, channel)
    VALUES (v_trainer_id, v_client_id, 'inbound', p_body, 'app')
    RETURNING
      id, client_id, trainer_id, direction::text,
      body, channel::text, sent_at, read_at;
END;
$$;

GRANT EXECUTE ON FUNCTION public.send_message_for_token(text, text) TO anon, authenticated;

-- ─── 3) Marcar mensajes del coach como leídos por token ───────────────────────
DROP FUNCTION IF EXISTS public.mark_messages_read_for_token(text);
CREATE FUNCTION public.mark_messages_read_for_token(p_token text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.messages m
  SET read_at = now()
  FROM public.clients c
  WHERE c.id = m.client_id
    AND c.client_token = p_token
    AND m.direction = 'outbound'
    AND m.read_at IS NULL;
$$;

GRANT EXECUTE ON FUNCTION public.mark_messages_read_for_token(text) TO anon, authenticated;

-- ─── Recargar schema cache ────────────────────────────────────────────────────
NOTIFY pgrst, 'reload schema';
