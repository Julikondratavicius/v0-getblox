-- ════════════════════════════════════════════════════════════════════════════
-- Subir 2 trainers al plan PRO:
--   - Juan Cavallero  (57895c03-4869-458c-8eb0-5d3a78ad0d08)
--   - Juanjo Fortuna  (8c24fd32-9e3f-4374-a4af-16667b197fa8)
--
-- Las features mensajes, wods y referidos quedan ocultas a nivel global
-- vía GLOBAL_DISABLED_FEATURES en lib/config/features.config.ts.
-- No hace falta override individual en trainers.features.
-- ════════════════════════════════════════════════════════════════════════════

-- Preview de qué se va a actualizar
SELECT id, name, email, plan
FROM public.trainers
WHERE id IN (
  '57895c03-4869-458c-8eb0-5d3a78ad0d08',
  '8c24fd32-9e3f-4374-a4af-16667b197fa8'
);

-- Aplicar el upgrade
UPDATE public.trainers
SET plan = 'pro'
WHERE id IN (
  '57895c03-4869-458c-8eb0-5d3a78ad0d08',
  '8c24fd32-9e3f-4374-a4af-16667b197fa8'
);

-- Verificar
SELECT id, name, email, plan, features, is_superadmin
FROM public.trainers
WHERE id IN (
  '57895c03-4869-458c-8eb0-5d3a78ad0d08',
  '8c24fd32-9e3f-4374-a4af-16667b197fa8'
);
