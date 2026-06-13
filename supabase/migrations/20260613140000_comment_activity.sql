-- ════════════════════════════════════════════════════════════════════════════
-- F2.1 — Actividad de comentarios: no-leídos, feed y conteos
--
-- Hace los comentarios "encontrables" sin entrar al perfil:
--   - comment_reads: marca hasta cuándo cada usuario leyó los comentarios de un
--     atleta. Un comentario es "no leído" si created_at > last_read_at y no es mío.
--   - Conteos de no-leídos propagados a roster y a la lista de grupos.
--   - Feed cronológico del grupo (quién comentó en quién).
--   - El coach (owner) también participa: ve el feed y sus no-leídos.
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ════════════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────────────
-- 1) Tabla de lecturas: por (usuario, atleta)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.comment_reads (
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id    uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, client_id)
);

ALTER TABLE public.comment_reads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "own_reads" ON public.comment_reads;
CREATE POLICY "own_reads" ON public.comment_reads
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────────────────────
-- 2) Marcar leído: un atleta / todo un grupo
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.mark_athlete_comments_read(p_group_id uuid, p_client_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.collaborator_role_in_group(p_group_id) IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;
  INSERT INTO public.comment_reads (user_id, client_id, last_read_at)
  VALUES (auth.uid(), p_client_id, now())
  ON CONFLICT (user_id, client_id) DO UPDATE SET last_read_at = now();
  RETURN jsonb_build_object('ok', true);
END; $$;

GRANT EXECUTE ON FUNCTION public.mark_athlete_comments_read(uuid, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_group_comments_read(p_group_id uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF public.collaborator_role_in_group(p_group_id) IS NULL THEN
    RETURN jsonb_build_object('ok', false);
  END IF;
  -- Marca leídos todos los atletas que tienen comentarios en el grupo
  INSERT INTO public.comment_reads (user_id, client_id, last_read_at)
  SELECT auth.uid(), cc.client_id, now()
  FROM public.collaborator_comments cc
  WHERE cc.group_id = p_group_id
  GROUP BY cc.client_id
  ON CONFLICT (user_id, client_id) DO UPDATE SET last_read_at = now();
  RETURN jsonb_build_object('ok', true);
END; $$;

GRANT EXECUTE ON FUNCTION public.mark_group_comments_read(uuid) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3) Roster con conteos de comentarios (no-leídos + total)
--    DROP necesario: cambia el RETURNS TABLE (agrega columnas de comentarios).
-- ─────────────────────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS public.get_collaborator_roster(uuid);
CREATE OR REPLACE FUNCTION public.get_collaborator_roster(p_group_id uuid)
RETURNS TABLE (
  client_id            uuid,
  name                 text,
  avatar_url           text,
  current_routine_name text,
  last_session_at      timestamptz,
  sessions_28          int,
  total_sessions       int,
  training_days        int,
  total_comments       int,
  unread_comments      int
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE AS $$
#variable_conflict use_column
DECLARE v_role text;
BEGIN
  v_role := public.collaborator_role_in_group(p_group_id);
  IF v_role IS NULL THEN RETURN; END IF;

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
    COALESCE(
      NULLIF(regexp_replace(COALESCE(to_jsonb(c)->>'training_days', ''), '\D', '', 'g'), '')::int,
      NULLIF(to_jsonb(c)->>'training_days_per_week', '')::int,
      3
    ),
    (SELECT count(*)::int FROM public.collaborator_comments cc
       WHERE cc.group_id = p_group_id AND cc.client_id = c.id),
    (SELECT count(*)::int FROM public.collaborator_comments cc
       WHERE cc.group_id = p_group_id AND cc.client_id = c.id
         AND cc.author_id <> auth.uid()
         AND cc.created_at > COALESCE(
           (SELECT r.last_read_at FROM public.comment_reads r
             WHERE r.user_id = auth.uid() AND r.client_id = c.id),
           '-infinity'::timestamptz))
  FROM public.client_group_members m
  JOIN public.clients c ON c.id = m.client_id
  WHERE m.group_id = p_group_id
    AND c.archived_at IS NULL
  ORDER BY c.name;
END; $$;

GRANT EXECUTE ON FUNCTION public.get_collaborator_roster(uuid) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 4) get_my_collaborations + no-leídos por grupo (para los badges en /equipo)
--    DROP necesario: cambia el RETURNS TABLE (agrega unread_comments).
-- ─────────────────────────────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS public.get_my_collaborations();
CREATE OR REPLACE FUNCTION public.get_my_collaborations()
RETURNS TABLE (group_id uuid, group_name text, group_color text, role text, owner_name text, unread_comments int)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT g.id, g.name, g.color, gc.role, t.name,
    (SELECT count(*)::int FROM public.collaborator_comments cc
      WHERE cc.group_id = g.id
        AND cc.author_id <> auth.uid()
        AND cc.created_at > COALESCE(
          (SELECT r.last_read_at FROM public.comment_reads r
            WHERE r.user_id = auth.uid() AND r.client_id = cc.client_id),
          '-infinity'::timestamptz))
  FROM public.group_collaborators gc
  JOIN public.client_groups g ON g.id = gc.group_id
  JOIN public.trainers t       ON t.id = g.trainer_id
  WHERE gc.user_id = auth.uid() AND gc.status = 'active';
$$;

GRANT EXECUTE ON FUNCTION public.get_my_collaborations() TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5) Feed cronológico del grupo (colaborador + coach owner)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_group_comment_feed(p_group_id uuid, p_limit int DEFAULT 50)
RETURNS TABLE (
  id          uuid,
  client_id   uuid,
  client_name text,
  author_id   uuid,
  author_name text,
  body        text,
  created_at  timestamptz,
  is_unread   boolean
)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE AS $$
#variable_conflict use_column
BEGIN
  IF public.collaborator_role_in_group(p_group_id) IS NULL THEN RETURN; END IF;

  RETURN QUERY
  SELECT
    cc.id,
    cc.client_id,
    c.name,
    cc.author_id,
    cc.author_name,
    cc.body,
    cc.created_at,
    (cc.author_id <> auth.uid()
       AND cc.created_at > COALESCE(
         (SELECT r.last_read_at FROM public.comment_reads r
           WHERE r.user_id = auth.uid() AND r.client_id = cc.client_id),
         '-infinity'::timestamptz))
  FROM public.collaborator_comments cc
  JOIN public.clients c ON c.id = cc.client_id
  WHERE cc.group_id = p_group_id
  ORDER BY cc.created_at DESC
  LIMIT GREATEST(p_limit, 1);
END; $$;

GRANT EXECUTE ON FUNCTION public.get_group_comment_feed(uuid, int) TO authenticated;

-- ─────────────────────────────────────────────────────────────────────────────
-- 6) Conteo de no-leídos del grupo (para el badge del coach por grupo)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.get_group_unread_count(p_group_id uuid)
RETURNS int
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT CASE WHEN public.collaborator_role_in_group(p_group_id) IS NULL THEN 0
    ELSE (SELECT count(*)::int FROM public.collaborator_comments cc
      WHERE cc.group_id = p_group_id
        AND cc.author_id <> auth.uid()
        AND cc.created_at > COALESCE(
          (SELECT r.last_read_at FROM public.comment_reads r
            WHERE r.user_id = auth.uid() AND r.client_id = cc.client_id),
          '-infinity'::timestamptz))
  END;
$$;

GRANT EXECUTE ON FUNCTION public.get_group_unread_count(uuid) TO authenticated;

NOTIFY pgrst, 'reload schema';
