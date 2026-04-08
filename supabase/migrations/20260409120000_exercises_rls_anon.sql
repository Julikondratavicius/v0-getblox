-- El seed con service_role escribe sin problemas; la API del panel usa la clave anon.
-- Si RLS está activo y no hay política para `anon`, PostgREST devuelve 0 filas (sin error).

alter table public.exercises enable row level security;

drop policy if exists "exercises_select_anon" on public.exercises;
create policy "exercises_select_anon"
  on public.exercises
  for select
  to anon
  using (true);

drop policy if exists "exercises_delete_anon" on public.exercises;
create policy "exercises_delete_anon"
  on public.exercises
  for delete
  to anon
  using (true);

-- Cuando agregues crear/editar ejercicio desde el panel:
-- create policy "exercises_insert_authenticated" ...;
-- create policy "exercises_update_authenticated" ...;
