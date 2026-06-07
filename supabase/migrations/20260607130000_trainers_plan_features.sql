-- ================================================================
-- MIGRACIÓN: Sistema de planes + feature flags por trainer
-- ================================================================

-- 1. Expandir constraint de plan para incluir gym y club
ALTER TABLE public.trainers DROP CONSTRAINT IF EXISTS trainers_plan_check;
ALTER TABLE public.trainers
  ADD CONSTRAINT trainers_plan_check
  CHECK (plan IN ('free', 'fundador', 'pro', 'gym', 'club'));

-- 2. Agregar features JSONB (overrides individuales por trainer)
ALTER TABLE public.trainers
  ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 3. Agregar flag de superadmin (ve y prueba todo)
ALTER TABLE public.trainers
  ADD COLUMN IF NOT EXISTS is_superadmin BOOLEAN NOT NULL DEFAULT false;

-- 4. Expandir constraint de role para incluir club
ALTER TABLE public.trainers DROP CONSTRAINT IF EXISTS trainers_role_check;
ALTER TABLE public.trainers
  ADD CONSTRAINT trainers_role_check
  CHECK (role IN ('coach_solo', 'coach_gym', 'gym_owner', 'club'));

NOTIFY pgrst, 'reload schema';
