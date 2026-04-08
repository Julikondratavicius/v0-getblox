-- "new row violates row-level security policy" al crear cliente: el panel usa la clave anon.
-- Opción demo (recomendada): desactivar RLS en clients.
-- Ejecutá este archivo completo en Supabase → SQL Editor del proyecto correcto.

alter table public.clients disable row level security;

-- Evita políticas viejas si más adelante volvés a activar RLS sin revisar reglas.
drop policy if exists "clients_select_anon" on public.clients;
drop policy if exists "clients_insert_anon" on public.clients;
drop policy if exists "clients_update_anon" on public.clients;
drop policy if exists "clients_delete_anon" on public.clients;
drop policy if exists "allow insert clients" on public.clients;

/*
-- Si en producción querés RLS encendido, en lugar del bloque de arriba ejecutá algo así:

alter table public.clients enable row level security;

drop policy if exists "clients_select_anon" on public.clients;
drop policy if exists "clients_insert_anon" on public.clients;
drop policy if exists "clients_update_anon" on public.clients;
drop policy if exists "clients_delete_anon" on public.clients;
drop policy if exists "allow insert clients" on public.clients;

create policy "clients_select_anon"
  on public.clients for select to anon using (true);
create policy "clients_insert_anon"
  on public.clients for insert to anon with check (true);
create policy "clients_update_anon"
  on public.clients for update to anon using (true) with check (true);
create policy "clients_delete_anon"
  on public.clients for delete to anon using (true);
*/
