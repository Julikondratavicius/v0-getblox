-- ─────────────────────────────────────────────────────────────────────────────
-- Athletes — Grants explícitos para anon y authenticated
-- Supabase no auto-otorga permisos a tablas creadas vía migración SQL.
-- ─────────────:───────────────────────────────────────────────────────────────

-- Tablas públicamente legibles (filtradas por RLS)
GRANT SELECT ON public.athletes          TO anon, authenticated;
GRANT SELECT ON public.athlete_movements TO anon, authenticated;
GRANT SELECT ON public.personal_records  TO anon, authenticated;

-- El atleta autenticado puede CRUD sus propios registros
GRANT INSERT, UPDATE, DELETE ON public.athletes         TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.personal_records TO authenticated;

NOTIFY pgrst, 'reload schema';
