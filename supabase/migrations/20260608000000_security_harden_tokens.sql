-- ═══════════════════════════════════════════════════════════════════════
-- BLOX Security — hardening de tokens de invitación
--
-- Problemas resueltos:
-- 1. get_client_by_token exponía name + email antes de auth (PII pre-auth).
--    Ahora devuelve solo id + client_token para verificar existencia.
--
-- 2. claim_client_by_token permitía que un usuario autenticado que ya
--    tiene un cliente diferente reclamara el slot de otro usuario si
--    ese slot todavía tenía user_id = NULL.
--    Ahora bloquea silenciosamente si el caller ya tiene otro slot.
-- ═══════════════════════════════════════════════════════════════════════

-- 1) Strip PII: get_client_by_token ya no devuelve name ni email.
--    El frontend solo necesita saber si el token existe para intentar el claim.
--    DROP necesario porque cambia el tipo de retorno (no permite CREATE OR REPLACE).
DROP FUNCTION IF EXISTS public.get_client_by_token(text);
CREATE FUNCTION public.get_client_by_token(p_token text)
RETURNS TABLE (id uuid, client_token text)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT id, client_token
  FROM public.clients
  WHERE client_token = p_token
  LIMIT 1;
$$;

-- 2) Harden claim: bloquear silenciosamente si el caller ya tiene otro cliente.
--    También mantiene: user_id IS NULL, auth.uid() IS NOT NULL, trainer_id != auth.uid().
CREATE OR REPLACE FUNCTION public.claim_client_by_token(p_token text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Si este usuario ya tiene un cliente con distinto token, abortar silenciosamente.
  -- No revelar nada: sin mensajes de error, sin excepción.
  IF EXISTS (
    SELECT 1 FROM public.clients
    WHERE user_id = auth.uid()
      AND client_token != p_token
  ) THEN
    RETURN;
  END IF;

  UPDATE public.clients
  SET user_id = auth.uid()
  WHERE client_token = p_token
    AND user_id IS NULL
    AND auth.uid() IS NOT NULL
    AND trainer_id != auth.uid();
END;
$$;

NOTIFY pgrst, 'reload schema';
