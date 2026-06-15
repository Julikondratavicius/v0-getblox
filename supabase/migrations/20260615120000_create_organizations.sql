-- ================================================================
-- organizations — empresas/marcas que contratan BLOX como producto
--
-- Un trainer puede estar dentro de una org (org_id NOT NULL) o ser
-- independiente (org_id NULL). La feature resolution es:
--   plan bundle → org.features → trainer.features → global disabled
-- ================================================================

CREATE TABLE IF NOT EXISTS public.organizations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name          text NOT NULL,
  slug          text UNIQUE NOT NULL,           -- ej: "crossfit-norte"
  plan          text NOT NULL DEFAULT 'free',   -- hereda el enum de trainers
  features      jsonb NOT NULL DEFAULT '{}',    -- overrides de features para toda la org
  is_active     boolean NOT NULL DEFAULT true,
  contact_email text,
  notes         text,                           -- notas internas del superadmin
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- Vinculamos trainers a una org (nullable → coach independiente)
ALTER TABLE public.trainers
  ADD COLUMN IF NOT EXISTS org_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL;

-- ── RLS ─────────────────────────────────────────────────────────
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

-- Superadmin: acceso total
CREATE POLICY "organizations_superadmin_all" ON public.organizations
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.trainers
      WHERE id = auth.uid() AND is_superadmin = true
    )
  );

-- Trainers: solo pueden leer su propia org
CREATE POLICY "organizations_trainer_read_own" ON public.organizations
  FOR SELECT
  USING (
    id IN (
      SELECT org_id FROM public.trainers
      WHERE id = auth.uid() AND org_id IS NOT NULL
    )
  );

-- ── Índices ──────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS organizations_slug_idx ON public.organizations (slug);
CREATE INDEX IF NOT EXISTS trainers_org_id_idx ON public.trainers (org_id);
