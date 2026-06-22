-- ════════════════════════════════════════════════════════════════════════════
-- Normalizar nombres de muscle_group a forma canónica.
--
-- Problema: hay duplicados por casing ("bíceps" vs "Bíceps") y términos
-- en inglés ("Shins", "Trapezius"). Esto causa que el filtro liste el
-- mismo grupo dos veces.
--
-- Solución: mayúscula inicial en español rioplatense, sin duplicados.
-- ════════════════════════════════════════════════════════════════════════════

BEGIN;

-- Preview antes de cambios
SELECT muscle_group, COUNT(*) AS cantidad
FROM public.exercises
GROUP BY muscle_group
ORDER BY muscle_group;

-- ── Unificar variantes a forma canónica ───────────────────────────────────
UPDATE public.exercises SET muscle_group = 'Abdominales'         WHERE muscle_group ILIKE 'abdominales';
UPDATE public.exercises SET muscle_group = 'Abductores'          WHERE muscle_group ILIKE 'abductores';
UPDATE public.exercises SET muscle_group = 'Aductores'           WHERE muscle_group ILIKE 'aductores';
UPDATE public.exercises SET muscle_group = 'Antebrazos'          WHERE muscle_group ILIKE 'antebrazos';
UPDATE public.exercises SET muscle_group = 'Bíceps'              WHERE muscle_group ILIKE 'bíceps' OR muscle_group ILIKE 'biceps';
UPDATE public.exercises SET muscle_group = 'Core'                WHERE muscle_group ILIKE 'core';
UPDATE public.exercises SET muscle_group = 'Cuádriceps'          WHERE muscle_group ILIKE 'cuádriceps' OR muscle_group ILIKE 'cuadriceps';
UPDATE public.exercises SET muscle_group = 'Espalda'             WHERE muscle_group ILIKE 'espalda';
UPDATE public.exercises SET muscle_group = 'Flexores de cadera'  WHERE muscle_group ILIKE 'flexores de cadera';
UPDATE public.exercises SET muscle_group = 'Full body'           WHERE muscle_group ILIKE 'full body';
UPDATE public.exercises SET muscle_group = 'Gemelos'             WHERE muscle_group ILIKE 'gemelos';
UPDATE public.exercises SET muscle_group = 'Glúteos'             WHERE muscle_group ILIKE 'glúteos' OR muscle_group ILIKE 'gluteos';
UPDATE public.exercises SET muscle_group = 'Hombros'             WHERE muscle_group ILIKE 'hombros';
UPDATE public.exercises SET muscle_group = 'Isquiotibiales'      WHERE muscle_group ILIKE 'isquiotibiales';
UPDATE public.exercises SET muscle_group = 'Pecho'               WHERE muscle_group ILIKE 'pecho';
UPDATE public.exercises SET muscle_group = 'Trapecios'           WHERE muscle_group ILIKE 'trapecios' OR muscle_group ILIKE 'trapezius';
UPDATE public.exercises SET muscle_group = 'Tríceps'             WHERE muscle_group ILIKE 'tríceps' OR muscle_group ILIKE 'triceps';

-- "Shins" (tibial anterior / espinillas) → mapeo a "Gemelos" por simplicidad
-- (solo 2 ejercicios afectados). Si después querés un grupo separado, se hace.
UPDATE public.exercises SET muscle_group = 'Gemelos' WHERE muscle_group ILIKE 'shins';

-- Verificación
SELECT muscle_group, COUNT(*) AS cantidad
FROM public.exercises
GROUP BY muscle_group
ORDER BY muscle_group;

COMMIT;
