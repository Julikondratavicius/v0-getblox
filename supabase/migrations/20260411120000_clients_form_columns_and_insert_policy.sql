-- Formulario "Nuevo cliente": training_days (texto), whatsapp, notes.
-- whatsapp/notes pueden existir desde migración previa; IF NOT EXISTS evita error.

alter table public.clients add column if not exists training_days text;

alter table public.clients add column if not exists whatsapp text;

alter table public.clients add column if not exists notes text;

-- Copiar legado int → texto si aplica
update public.clients
set training_days = training_days_per_week::text
where training_days is null
  and training_days_per_week is not null;

alter table public.clients enable row level security;

drop policy if exists "clients_insert_anon" on public.clients;

drop policy if exists "allow insert clients" on public.clients;
create policy "allow insert clients"
  on public.clients
  for insert
  to anon
  with check (true);
