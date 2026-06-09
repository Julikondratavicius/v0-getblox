-- ============================================================
-- Sprint 1: Grupos de clientes
-- Permite al coach segmentar sus clientes en grupos
-- y en el futuro asignar rutinas en bulk.
-- ============================================================

-- ── Tabla principal: grupos ──────────────────────────────────
CREATE TABLE IF NOT EXISTS public.client_groups (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  trainer_id  uuid        NOT NULL REFERENCES public.trainers(id) ON DELETE CASCADE,
  name        text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  color       text        NOT NULL DEFAULT '#2a6b4a',
  description text,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- ── Tabla pivote: miembros de grupo (N:M) ───────────────────
CREATE TABLE IF NOT EXISTS public.client_group_members (
  group_id   uuid        NOT NULL REFERENCES public.client_groups(id) ON DELETE CASCADE,
  client_id  uuid        NOT NULL REFERENCES public.clients(id)       ON DELETE CASCADE,
  added_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, client_id)
);

-- ── Índices ──────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_client_groups_trainer
  ON public.client_groups(trainer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_cgm_group
  ON public.client_group_members(group_id);

CREATE INDEX IF NOT EXISTS idx_cgm_client
  ON public.client_group_members(client_id);

-- ── RLS ──────────────────────────────────────────────────────
ALTER TABLE public.client_groups        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_group_members ENABLE ROW LEVEL SECURITY;

-- El coach solo ve y gestiona sus propios grupos
CREATE POLICY "coach_owns_groups" ON public.client_groups
  FOR ALL USING (trainer_id = auth.uid());

-- Los miembros de grupo heredan la visibilidad del grupo
CREATE POLICY "coach_owns_group_members" ON public.client_group_members
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.client_groups g
      WHERE g.id = group_id
        AND g.trainer_id = auth.uid()
    )
  );

-- Reload PostgREST schema cache
NOTIFY pgrst, 'reload schema';
