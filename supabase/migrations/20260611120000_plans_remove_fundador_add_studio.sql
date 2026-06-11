-- ════════════════════════════════════════════════════════════════════════════
-- Planes: eliminar 'fundador', agregar 'studio'
--
-- Nueva escalera de planes:
--   free (5 alumnos) · pro (30) · studio (60) · gym (∞) · club (∞)
--
-- Los coaches que tenían 'fundador' pasan a 'pro' (equivalente en features).
--
-- Orden importante: primero migrar las filas, recién después aplicar la
-- nueva constraint (si la aplicáramos antes, fallaría por las filas 'fundador').
-- ════════════════════════════════════════════════════════════════════════════

-- 1) Soltar la constraint vieja para poder reescribir los valores
ALTER TABLE public.trainers DROP CONSTRAINT IF EXISTS trainers_plan_check;

-- 2) Migrar fundador → pro
UPDATE public.trainers SET plan = 'pro' WHERE plan = 'fundador';

-- 3) Nueva constraint con la escalera actualizada
ALTER TABLE public.trainers
  ADD CONSTRAINT trainers_plan_check
  CHECK (plan IN ('free', 'pro', 'studio', 'gym', 'club'));

NOTIFY pgrst, 'reload schema';
