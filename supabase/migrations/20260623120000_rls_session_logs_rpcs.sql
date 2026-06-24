-- RLS Fase 2 (session_logs) — RPCs del atleta por token.
-- El insert de sesión ya va por API route (/api/blox-app/sessions, service_role).
-- Quedan dos accesos directos del atleta en el dashboard:
--   1. leer sus session_logs (stats, racha, Pulse)
--   2. actualizar el RPE de una sesión (RpeQuickCard)
-- Ambos por RPC SECURITY DEFINER resolviendo el cliente por client_token, para
-- que funcionen también con atletas token-puros (sin sesión) bajo RLS.

-- ── Leer los session_logs del propio cliente ─────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_client_session_logs(
  p_token text,
  p_limit int DEFAULT 60
)
RETURNS SETOF public.session_logs
LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT sl.*
  FROM   public.session_logs sl
  JOIN   public.clients c ON c.id = sl.client_id
  WHERE  c.client_token = p_token
  ORDER  BY sl.logged_at DESC
  LIMIT  GREATEST(1, LEAST(COALESCE(p_limit, 60), 200));
$$;

GRANT EXECUTE ON FUNCTION public.get_client_session_logs(text, int) TO anon, authenticated;

-- ── Actualizar RPE/comentario de una sesión propia ───────────────────────────
CREATE OR REPLACE FUNCTION public.update_session_rpe(
  p_token      text,
  p_session_id uuid,
  p_rpe        smallint,
  p_comment    text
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

  -- Solo sesiones del propio cliente (id + client_id) — no puede tocar otras.
  UPDATE public.session_logs
  SET    rpe = p_rpe,
         comments = NULLIF(btrim(p_comment), '')
  WHERE  id = p_session_id
    AND  client_id = v_client_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  RETURN jsonb_build_object('ok', true);
END;
$$;

GRANT EXECUTE ON FUNCTION public.update_session_rpe(text, uuid, smallint, text) TO anon, authenticated;

NOTIFY pgrst, 'reload schema';
