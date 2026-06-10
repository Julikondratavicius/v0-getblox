-- ════════════════════════════════════════════════════════════════════════════
-- DIAGNÓSTICO: qué hay en la DB asociado a juanjofortuna@gmail.com
-- y al id huérfano 572ee117-5b5e-4e4b-b199-f16f4edd988c.
--
-- Ejecutá las 4 queries y mostrame los resultados.
-- ════════════════════════════════════════════════════════════════════════════

-- 1. ¿Hay user en auth.users con ese email?
SELECT id, email, created_at, email_confirmed_at
FROM auth.users
WHERE email = 'juanjofortuna@gmail.com';

-- 2. ¿Hay user en auth.users con ese id huérfano?
SELECT id, email, created_at, email_confirmed_at
FROM auth.users
WHERE id = '572ee117-5b5e-4e4b-b199-f16f4edd988c';

-- 3. ¿Hay trainers con ese email O con ese id?
SELECT id, name, email, role, plan, created_at
FROM public.trainers
WHERE email = 'juanjofortuna@gmail.com'
   OR id = '572ee117-5b5e-4e4b-b199-f16f4edd988c';

-- 4. ¿Hay identities con ese user_id?
SELECT id, user_id, provider, created_at
FROM auth.identities
WHERE user_id = '572ee117-5b5e-4e4b-b199-f16f4edd988c'
   OR identity_data->>'email' = 'juanjofortuna@gmail.com';
