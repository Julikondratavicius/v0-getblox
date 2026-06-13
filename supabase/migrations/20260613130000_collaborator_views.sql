-- ════════════════════════════════════════════════════════════════════════════
-- F2 — Vista del colaborador
--
-- El colaborador (head coach, kine, etc.) invitado a un grupo necesita:
--   1. Una landing personalizada al aceptar (nombre del coach, grupo, rol).
--   2. Ver el roster de atletas del grupo (read-only, scopeado al grupo).
--   3. Ver el perfil de cada atleta (métricas, sesiones, salud) read-only.
--   4. Comentar en cada atleta (solo rol 'commenter').
--
-- Todo el acceso a datos de clientes pasa por RPCs SECURITY DEFINER que validan
-- que auth.uid() es colaborador ACTIVO del grupo. Nunca se expone clients/
-- session_logs directamente (mantienen su RLS coach-scoped).
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ════════════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) RPC: info pública de la invitación (para la landing /equipo/aceptar)
--    Anon-callable: el token es un uuid imposible de adivinar. Devuelve solo
--    datos públicos mínimos (nombre del coach, nombre/color del grupo, rol).
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_invite_info(p_token text)
RETURNS TABLE (group_name text, group_color text, coach_name text, role text, status text)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT g.name, g.color, COALESCE(t.name, ''), gc.role, gc.status
  FROM public.group_collaborators gc
  JOIN public.client_groups g ON g.id = gc.group_id
  JOIN public.trainers t       ON t.id = g.trainer_id
  WHERE gc.invite_token = p_token
  LIMIT 1;
$$;

GRANT EXECUTE ON FUNCTION public.get_invite_info(text) TO anon, authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) Helper interno: rol del colaborador activo en un grupo (o NULL)
--    También permite al coach dueño (devuelve 'owner').
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.collaborator_role_in_group(p_group_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE AS $$
DECLARE v_role text;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;

  -- ¿Es el coach dueño del grupo?
  IF EXISTS (
    SELECT 1 FROM public.client_groups g
    WHERE g.id = p_group_id AND g.trainer_id = auth.uid()
  ) THEN
    RETURN 'owner';
  END IF;

  -- ¿Es colaborador activo?
  SELECT gc.role INTO v_role
  FROM public.group_collaborators gc
  WHERE gc.group_id = p_group_id
    AND gc.user_id = auth.uid()
    AND gc.status = 'active'
  LIMIT 1;

  RETURN v_role;  -- 'viewer' | 'commenter' | NULL
END; $$;

GRANT EXECUTE ON FUNCTION public.collaborator_role_in_group(uuid) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) RPC: roster del grupo (lista de atletas con stats resumidas)
--    Solo si el caller es colaborador activo (o coach dueño) del grupo.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_collaborator_roster(p_group_id uuid)
RETURNS TABLE (
  client_id            uuid,
  name                 text,
  avatar_url           text,
  current_routine_name text,
  last_session_at      timestamptz,
  sessions_28          int,
  total_sessions       int,
  training_days        int
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE AS $$
-- use_column: ante colisión entre un OUT param (name, client_id, total_sessions…)
-- y una columna de las tablas, gana la columna. Evita "column reference is ambiguous".
#variable_conflict use_column
DECLARE v_role text;
BEGIN
  v_role := public.collaborator_role_in_group(p_group_id);
  IF v_role IS NULL THEN RETURN; END IF;  -- no autorizado → vacío

  RETURN QUERY
  SELECT
    c.id,
    c.name,
    c.avatar_url,
    c.current_routine_name,
    (SELECT max(sl.logged_at) FROM public.session_logs sl WHERE sl.client_id = c.id),
    (SELECT count(*)::int FROM public.session_logs sl
       WHERE sl.client_id = c.id AND sl.logged_at > now() - interval '28 days'),
    (SELECT count(*)::int FROM public.session_logs sl WHERE sl.client_id = c.id),
    -- Días/semana tolerante al esquema: la columna puede ser training_days (text)
    -- o training_days_per_week (int) según la instancia. to_jsonb evita el 42703.
    COALESCE(
      NULLIF(regexp_replace(COALESCE(to_jsonb(c)->>'training_days', ''), '\D', '', 'g'), '')::int,
      NULLIF(to_jsonb(c)->>'training_days_per_week', '')::int,
      3
    )
  FROM public.client_group_members m
  JOIN public.clients c ON c.id = m.client_id
  WHERE m.group_id = p_group_id
    AND c.archived_at IS NULL
  ORDER BY c.name;
END; $$;

GRANT EXECUTE ON FUNCTION public.get_collaborator_roster(uuid) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4) RPC: detalle de un atleta del grupo (read-only, como jsonb)
--    Valida: caller colaborador del grupo + atleta pertenece al grupo.
--    Devuelve cliente, rutina activa, últimas 84 sesiones, salud y el rol.
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_collaborator_athlete(p_group_id uuid, p_client_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE AS $$
DECLARE
  v_role        text;
  v_cj          jsonb;   -- el cliente como jsonb (robusto a columnas faltantes)
  v_days        int;
  v_assignment  jsonb;
  v_sessions    jsonb;
  v_total       int;
BEGIN
  v_role := public.collaborator_role_in_group(p_group_id);
  IF v_role IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'forbidden');
  END IF;

  -- El atleta debe pertenecer a ESTE grupo
  IF NOT EXISTS (
    SELECT 1 FROM public.client_group_members m
    WHERE m.group_id = p_group_id AND m.client_id = p_client_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_in_group');
  END IF;

  -- to_jsonb(c) serializa solo las columnas que existan en esta instancia;
  -- acceder a una clave inexistente devuelve NULL (no error 42703).
  SELECT to_jsonb(c) INTO v_cj
  FROM public.clients c
  WHERE c.id = p_client_id AND c.archived_at IS NULL;

  IF v_cj IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_found');
  END IF;

  -- Días/semana tolerante al esquema (training_days text | training_days_per_week int)
  v_days := COALESCE(
    NULLIF(regexp_replace(COALESCE(v_cj->>'training_days', ''), '\D', '', 'g'), '')::int,
    NULLIF(v_cj->>'training_days_per_week', '')::int,
    3
  );

  -- Rutina activa (assignment vigente, o el current_routine_name como fallback)
  SELECT jsonb_build_object('routine_name', r.name, 'assigned_at', ra.assigned_at)
    INTO v_assignment
  FROM public.routine_assignments ra
  JOIN public.routines r ON r.id = ra.routine_id
  WHERE ra.client_id = p_client_id AND ra.unassigned_at IS NULL
  ORDER BY ra.assigned_at DESC
  LIMIT 1;

  IF v_assignment IS NULL AND (v_cj->>'current_routine_name') IS NOT NULL THEN
    v_assignment := jsonb_build_object(
      'routine_name', v_cj->>'current_routine_name',
      'assigned_at', v_cj->>'created_at'
    );
  END IF;

  -- Últimas 84 sesiones (para heatmap + historial)
  SELECT COALESCE(jsonb_agg(s ORDER BY s.logged_at DESC), '[]'::jsonb)
    INTO v_sessions
  FROM (
    SELECT sl.logged_at, sl.rpe, sl.comments, sl.duration_minutes
    FROM public.session_logs sl
    WHERE sl.client_id = p_client_id
    ORDER BY sl.logged_at DESC
    LIMIT 84
  ) s;

  SELECT count(*)::int INTO v_total
  FROM public.session_logs sl WHERE sl.client_id = p_client_id;

  RETURN jsonb_build_object(
    'ok', true,
    'role', v_role,
    'client', jsonb_build_object(
      'id', v_cj->>'id',
      'name', v_cj->>'name',
      'avatar_url', v_cj->>'avatar_url',
      'current_routine_name', v_cj->>'current_routine_name',
      'created_at', v_cj->>'created_at',
      'training_days_per_week', v_days,
      'health_data', COALESCE(v_cj->'health_data', '{}'::jsonb),
      'strength_data', COALESCE(v_cj->'strength_data', '{}'::jsonb)
    ),
    'assignment', v_assignment,
    'sessions', v_sessions,
    'total_sessions', v_total
  );
END; $$;

GRANT EXECUTE ON FUNCTION public.get_collaborator_athlete(uuid, uuid) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5) Comentarios de colaborador sobre un atleta (rol 'commenter')
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.collaborator_comments (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    uuid NOT NULL REFERENCES public.client_groups(id) ON DELETE CASCADE,
  client_id   uuid NOT NULL REFERENCES public.clients(id)       ON DELETE CASCADE,
  author_id   uuid NOT NULL REFERENCES auth.users(id)           ON DELETE CASCADE,
  author_name text,
  body        text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 1000),
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_cc_group_client
  ON public.collaborator_comments(group_id, client_id, created_at DESC);

ALTER TABLE public.collaborator_comments ENABLE ROW LEVEL SECURITY;

-- El coach dueño del grupo puede leer los comentarios (para una futura vista coach)
DROP POLICY IF EXISTS "owner_reads_comments" ON public.collaborator_comments;
CREATE POLICY "owner_reads_comments" ON public.collaborator_comments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.client_groups g
      WHERE g.id = group_id AND g.trainer_id = auth.uid()
    )
  );

-- El autor puede leer/borrar los propios
DROP POLICY IF EXISTS "author_reads_own_comments" ON public.collaborator_comments;
CREATE POLICY "author_reads_own_comments" ON public.collaborator_comments
  FOR SELECT USING (author_id = auth.uid());

DROP POLICY IF EXISTS "author_deletes_own_comments" ON public.collaborator_comments;
CREATE POLICY "author_deletes_own_comments" ON public.collaborator_comments
  FOR DELETE USING (author_id = auth.uid());

-- ── RPC: listar comentarios de un atleta (viewer + commenter + owner) ─────────
CREATE OR REPLACE FUNCTION public.get_athlete_comments(p_group_id uuid, p_client_id uuid)
RETURNS TABLE (id uuid, author_id uuid, author_name text, body text, created_at timestamptz)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE AS $$
#variable_conflict use_column
DECLARE v_role text;
BEGIN
  v_role := public.collaborator_role_in_group(p_group_id);
  IF v_role IS NULL THEN RETURN; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.client_group_members m
    WHERE m.group_id = p_group_id AND m.client_id = p_client_id
  ) THEN RETURN; END IF;

  RETURN QUERY
  SELECT cc.id, cc.author_id, cc.author_name, cc.body, cc.created_at
  FROM public.collaborator_comments cc
  WHERE cc.group_id = p_group_id AND cc.client_id = p_client_id
  ORDER BY cc.created_at DESC;
END; $$;

GRANT EXECUTE ON FUNCTION public.get_athlete_comments(uuid, uuid) TO authenticated;

-- ── RPC: agregar comentario (solo 'commenter' o coach dueño) ──────────────────
CREATE OR REPLACE FUNCTION public.add_collaborator_comment(
  p_group_id uuid, p_client_id uuid, p_body text
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_role_txt text;
  v_name text;
  v_id   uuid;
BEGIN
  v_role_txt := public.collaborator_role_in_group(p_group_id);
  IF v_role_txt IS NULL OR v_role_txt = 'viewer' THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'forbidden');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.client_group_members m
    WHERE m.group_id = p_group_id AND m.client_id = p_client_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'not_in_group');
  END IF;

  IF char_length(coalesce(trim(p_body), '')) = 0 THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'empty');
  END IF;

  -- Nombre del autor: del trainer si es coach, si no del metadata/email de auth
  SELECT COALESCE(
    (SELECT t.name FROM public.trainers t WHERE t.id = auth.uid()),
    (SELECT u.raw_user_meta_data->>'full_name' FROM auth.users u WHERE u.id = auth.uid()),
    (SELECT split_part(u.email, '@', 1) FROM auth.users u WHERE u.id = auth.uid())
  ) INTO v_name;

  INSERT INTO public.collaborator_comments (group_id, client_id, author_id, author_name, body)
  VALUES (p_group_id, p_client_id, auth.uid(), v_name, trim(p_body))
  RETURNING id INTO v_id;

  RETURN jsonb_build_object(
    'ok', true,
    'id', v_id,
    'author_name', v_name,
    'created_at', now()
  );
END; $$;

GRANT EXECUTE ON FUNCTION public.add_collaborator_comment(uuid, uuid, text) TO authenticated;

-- ── RPC: borrar comentario propio ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.delete_collaborator_comment(p_comment_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  DELETE FROM public.collaborator_comments cc
  WHERE cc.id = p_comment_id
    AND (
      cc.author_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.client_groups g
        WHERE g.id = cc.group_id AND g.trainer_id = auth.uid()
      )
    );
  RETURN jsonb_build_object('ok', FOUND);
END; $$;

GRANT EXECUTE ON FUNCTION public.delete_collaborator_comment(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
