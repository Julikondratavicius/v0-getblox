-- ════════════════════════════════════════════════════════════════════════════
-- F2.2 — Dashboard del colaborador (estilo "Mi negocio", scopeado a sus grupos)
--
-- get_collaborator_overview() agrega métricas SOLO sobre los atletas de los
-- grupos donde el caller es colaborador activo. Mismas definiciones que el
-- dashboard del coach (activo = sesión < 7 días, en riesgo = ≥ 7 días sin
-- entrenar o nunca), + lesiones activas, + actividad reciente y comentarios.
--
-- Nunca expone datos fuera de esos grupos.
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ════════════════════════════════════════════════════════════════════════════

CREATE OR REPLACE FUNCTION public.get_collaborator_overview()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE AS $$
DECLARE
  v_clients  uuid[];
  v_total    int;
  v_active   int;
  v_sessions int;
  v_injuries int;
  v_recent   jsonb;
  v_comments jsonb;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;

  -- client_ids distintos de todos los grupos donde soy colaborador activo
  SELECT COALESCE(array_agg(DISTINCT m.client_id), '{}')
    INTO v_clients
  FROM public.group_collaborators gc
  JOIN public.client_group_members m ON m.group_id = gc.group_id
  JOIN public.clients c ON c.id = m.client_id AND c.archived_at IS NULL
  WHERE gc.user_id = auth.uid() AND gc.status = 'active';

  v_total := COALESCE(array_length(v_clients, 1), 0);

  SELECT count(*)::int INTO v_sessions
  FROM public.session_logs sl WHERE sl.client_id = ANY(v_clients);

  SELECT count(DISTINCT sl.client_id)::int INTO v_active
  FROM public.session_logs sl
  WHERE sl.client_id = ANY(v_clients) AND sl.logged_at > now() - interval '7 days';

  -- Lesiones activas (health_data->'lesiones' con activa=true). to_jsonb por si
  -- la columna no existiera en alguna instancia.
  SELECT count(*)::int INTO v_injuries
  FROM public.clients c
  WHERE c.id = ANY(v_clients)
    AND EXISTS (
      SELECT 1 FROM jsonb_array_elements(
        COALESCE(to_jsonb(c)->'health_data'->'lesiones', '[]'::jsonb)
      ) l
      WHERE (l->>'activa')::boolean IS TRUE
    );

  -- Actividad reciente: últimas 6 sesiones
  SELECT COALESCE(jsonb_agg(r ORDER BY r.logged_at DESC), '[]'::jsonb)
    INTO v_recent
  FROM (
    SELECT sl.client_id, c.name AS client_name, sl.logged_at, sl.rpe
    FROM public.session_logs sl
    JOIN public.clients c ON c.id = sl.client_id
    WHERE sl.client_id = ANY(v_clients)
    ORDER BY sl.logged_at DESC
    LIMIT 6
  ) r;

  -- Comentarios recientes del equipo (en todos mis grupos)
  SELECT COALESCE(jsonb_agg(x ORDER BY x.created_at DESC), '[]'::jsonb)
    INTO v_comments
  FROM (
    SELECT cc.id, cc.group_id, cc.client_id, c.name AS client_name,
           cc.author_id, cc.author_name, cc.body, cc.created_at,
           (cc.author_id <> auth.uid() AND cc.created_at > COALESCE(
             (SELECT r.last_read_at FROM public.comment_reads r
               WHERE r.user_id = auth.uid() AND r.client_id = cc.client_id),
             '-infinity'::timestamptz)) AS is_unread
    FROM public.collaborator_comments cc
    JOIN public.clients c ON c.id = cc.client_id
    WHERE cc.group_id IN (
      SELECT gc.group_id FROM public.group_collaborators gc
      WHERE gc.user_id = auth.uid() AND gc.status = 'active'
    )
    ORDER BY cc.created_at DESC
    LIMIT 6
  ) x;

  RETURN jsonb_build_object(
    'ok', true,
    'total_clients',  v_total,
    'active_week',    COALESCE(v_active, 0),
    'total_sessions', COALESCE(v_sessions, 0),
    'at_risk',        GREATEST(v_total - COALESCE(v_active, 0), 0),
    'injuries',       COALESCE(v_injuries, 0),
    'recent_activity', v_recent,
    'recent_comments', v_comments
  );
END; $$;

GRANT EXECUTE ON FUNCTION public.get_collaborator_overview() TO authenticated;

NOTIFY pgrst, 'reload schema';
