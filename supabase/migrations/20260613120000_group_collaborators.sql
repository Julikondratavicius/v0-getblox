-- ════════════════════════════════════════════════════════════════════════════
-- F1 — Colaboradores de grupo
--
-- El PF (dueño del grupo) invita colaboradores (head coach, kine, etc.) que
-- ven/comentan SOLO ese grupo. Por ahora la feature es superadmin-only.
--
-- Correr en el SQL Editor de Supabase. Idempotente.
-- ════════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS public.group_collaborators (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id     uuid NOT NULL REFERENCES public.client_groups(id) ON DELETE CASCADE,
  email        text NOT NULL,
  user_id      uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  role         text NOT NULL DEFAULT 'viewer'  CHECK (role   IN ('viewer', 'commenter')),
  status       text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active', 'revoked')),
  invited_by   uuid NOT NULL REFERENCES public.trainers(id) ON DELETE CASCADE,
  invite_token text UNIQUE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  accepted_at  timestamptz,
  UNIQUE (group_id, email)
);

CREATE INDEX IF NOT EXISTS idx_gc_group ON public.group_collaborators(group_id);
CREATE INDEX IF NOT EXISTS idx_gc_user  ON public.group_collaborators(user_id);
CREATE INDEX IF NOT EXISTS idx_gc_token ON public.group_collaborators(invite_token);

ALTER TABLE public.group_collaborators ENABLE ROW LEVEL SECURITY;

-- El PF dueño del grupo gestiona sus colaboradores
DROP POLICY IF EXISTS "pf_manages_group_collaborators" ON public.group_collaborators;
CREATE POLICY "pf_manages_group_collaborators" ON public.group_collaborators
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.client_groups g
      WHERE g.id = group_id AND g.trainer_id = auth.uid()
    )
  );

-- El colaborador lee sus propias filas
DROP POLICY IF EXISTS "collaborator_reads_own" ON public.group_collaborators;
CREATE POLICY "collaborator_reads_own" ON public.group_collaborators
  FOR SELECT USING (user_id = auth.uid());

-- ── RPC: aceptar invitación (vincula al usuario logueado al grupo) ───────────
CREATE OR REPLACE FUNCTION public.accept_collaborator_invite(p_token text)
RETURNS TABLE (group_id uuid, group_name text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.group_collaborators gc
     SET user_id = auth.uid(), status = 'active', accepted_at = now()
   WHERE gc.invite_token = p_token
     AND gc.status IN ('invited', 'active')
     AND auth.uid() IS NOT NULL;

  RETURN QUERY
    SELECT g.id, g.name
    FROM public.group_collaborators gc
    JOIN public.client_groups g ON g.id = gc.group_id
    WHERE gc.invite_token = p_token;
END; $$;

GRANT EXECUTE ON FUNCTION public.accept_collaborator_invite(text) TO authenticated;

-- ── RPC: vincular por email+token (usuario que YA existía en auth) ───────────
CREATE OR REPLACE FUNCTION public.link_collaborator_by_email_and_token(p_email text, p_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_uid uuid;
BEGIN
  SELECT id INTO v_uid FROM auth.users WHERE lower(email) = lower(p_email) LIMIT 1;
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'user_not_found');
  END IF;
  UPDATE public.group_collaborators
     SET user_id = v_uid, status = 'active', accepted_at = now()
   WHERE invite_token = p_token;
  RETURN jsonb_build_object('ok', true);
END; $$;

-- Solo el service_role la invoca (desde el route handler)
REVOKE ALL ON FUNCTION public.link_collaborator_by_email_and_token(text, text) FROM public, anon, authenticated;

-- ── RPC: grupos donde soy colaborador activo (para la vista /equipo) ─────────
CREATE OR REPLACE FUNCTION public.get_my_collaborations()
RETURNS TABLE (group_id uuid, group_name text, group_color text, role text, owner_name text)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT g.id, g.name, g.color, gc.role, t.name
  FROM public.group_collaborators gc
  JOIN public.client_groups g ON g.id = gc.group_id
  JOIN public.trainers t       ON t.id = g.trainer_id
  WHERE gc.user_id = auth.uid() AND gc.status = 'active';
$$;

GRANT EXECUTE ON FUNCTION public.get_my_collaborations() TO authenticated;

NOTIFY pgrst, 'reload schema';
