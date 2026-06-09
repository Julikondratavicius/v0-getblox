-- ═══════════════════════════════════════════════════════════════════════════
-- RPC: get_client_for_dashboard(p_token)
--
-- Problema:
--   Sin políticas SELECT para el rol `authenticated`, las queries directas
--   a clients?user_id=eq.{uuid} devuelven 400.
--   Esto hace que el dashboard del alumno muestre "Link sin acceso" incluso
--   después de que el alumno creó su contraseña y reclamó el token.
--
-- Solución:
--   SECURITY DEFINER RPC que bypasea RLS y resuelve tres casos:
--
--   1. Match:    el llamante ya tiene este token vinculado (caso normal)
--   2. Redirect: el llamante está vinculado a otro token (URL incorrecta)
--   3. Unclaim:  el token existe pero aún no fue reclamado (primer acceso)
--
-- Seguridad:
--   - auth.uid() IS NOT NULL garantiza que solo usuarios autenticados llaman
--   - trainer_id <> auth.uid() evita que el coach reclame su propio cliente
--   - LIMIT 1 + UNION ALL con orden de prioridad evita ambigüedades
-- ═══════════════════════════════════════════════════════════════════════════

DROP FUNCTION IF EXISTS public.get_client_for_dashboard(text);

CREATE FUNCTION public.get_client_for_dashboard(p_token text)
RETURNS TABLE (
  id                     uuid,
  name                   text,
  email                  text,
  client_token           text,
  trainer_id             uuid,
  training_days_per_week int,
  user_id                uuid
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  -- ── Prioridad 1: el usuario ya tiene este token vinculado (caso normal) ──
  SELECT id, name, email, client_token, trainer_id, training_days_per_week, user_id
  FROM public.clients
  WHERE user_id = auth.uid()
    AND client_token = p_token
    AND auth.uid() IS NOT NULL

  UNION ALL

  -- ── Prioridad 2: el usuario tiene un token diferente (redirect a su URL) ─
  SELECT id, name, email, client_token, trainer_id, training_days_per_week, user_id
  FROM public.clients
  WHERE user_id = auth.uid()
    AND client_token <> p_token
    AND auth.uid() IS NOT NULL

  UNION ALL

  -- ── Prioridad 3: token sin reclamar (primer acceso tras la invitación) ────
  SELECT id, name, email, client_token, trainer_id, training_days_per_week, user_id
  FROM public.clients
  WHERE client_token = p_token
    AND user_id IS NULL
    AND auth.uid() IS NOT NULL
    AND trainer_id <> auth.uid()   -- el coach no puede reclamar su propio cliente

  LIMIT 1;
$$;

-- Solo usuarios autenticados pueden llamar esta función
GRANT EXECUTE ON FUNCTION public.get_client_for_dashboard(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
