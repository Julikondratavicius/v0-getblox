-- Modo demo / lectura con clave anon sin conflictos de políticas: desactivar RLS en exercises.
-- Si preferís mantener RLS, ejecutá en su lugar 20260409120000_exercises_rls_anon.sql (SELECT para anon).
-- Ejecutá en el SQL Editor del proyecto de Supabase donde importaste los datos.

alter table public.exercises disable row level security;
