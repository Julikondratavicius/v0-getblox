-- Tabla de entrenadores (perfil del coach).
-- Hoy se usa un DEMO_TRAINER_ID fijo ('00000000-0000-0000-0000-000000000001').
-- Cuando se active Supabase Auth, `id` va a ser igual a `auth.users.id`.

create table if not exists public.trainers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  role text not null default 'coach_solo'
    check (role in ('coach_solo', 'coach_gym', 'gym_owner')),
  plan text not null default 'free'
    check (plan in ('free', 'fundador', 'pro')),
  avatar_url text,
  created_at timestamptz not null default now()
);

comment on table public.trainers is 'Perfil del entrenador. Mientras no esté Supabase Auth, se usa el DEMO_TRAINER_ID fijo.';

create index if not exists trainers_email_idx on public.trainers (email);

-- Insertar el trainer demo para que las FK no fallen durante el desarrollo.
insert into public.trainers (id, name, email, role, plan)
values ('00000000-0000-0000-0000-000000000001', 'Coach Demo', 'demo@blox.local', 'coach_solo', 'fundador')
on conflict (id) do nothing;

-- RLS: deshabilitado por ahora (modo demo, sin Auth).
-- Cuando se active Supabase Auth:
--   alter table public.trainers enable row level security;
--   create policy "trainers_select_self" on public.trainers
--     for select to authenticated using (id = auth.uid());
--   create policy "trainers_update_self" on public.trainers
--     for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
alter table public.trainers disable row level security;
