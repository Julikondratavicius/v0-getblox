-- ════════════════════════════════════════════════════════════════════════════
-- Borrar ejercicios que contengan "indian club" en el nombre.
-- En el catálogo actual son 2 ejercicios (balanceo en corazón interno/externo).
-- ════════════════════════════════════════════════════════════════════════════

-- Preview de qué se va a borrar (ejecutá esto primero para confirmar)
SELECT id, name FROM public.exercises WHERE name ILIKE '%indian club%';

-- Si la lista te cierra, ejecutá esto:
DELETE FROM public.exercises WHERE name ILIKE '%indian club%';
