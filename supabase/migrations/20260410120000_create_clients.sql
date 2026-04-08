-- Clientes asignados a un entrenador (trainer_id = auth user u otro id estable que uses).

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  trainer_id uuid not null,
  training_days_per_week int,
  whatsapp text default '' not null,
  notes text default '' not null,
  avatar_url text,
  current_routine_name text,
  created_at timestamptz not null default now()
);

create index if not exists clients_trainer_id_idx on public.clients (trainer_id);
create index if not exists clients_email_idx on public.clients (email);

alter table public.clients enable row level security;

drop policy if exists "clients_select_anon" on public.clients;
create policy "clients_select_anon"
  on public.clients
  for select
  to anon
  using (true);

drop policy if exists "clients_insert_anon" on public.clients;
create policy "clients_insert_anon"
  on public.clients
  for insert
  to anon
  with check (true);

drop policy if exists "clients_update_anon" on public.clients;
create policy "clients_update_anon"
  on public.clients
  for update
  to anon
  using (true)
  with check (true);

drop policy if exists "clients_delete_anon" on public.clients;
create policy "clients_delete_anon"
  on public.clients
  for delete
  to anon
  using (true);
