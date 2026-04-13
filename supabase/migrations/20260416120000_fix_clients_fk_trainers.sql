-- Fix: clients.trainer_id apuntaba a "profiles" (creada por Supabase Auth).
-- Debe apuntar a "trainers" que es nuestra tabla real de entrenadores.

-- 1. Dropeamos la FK incorrecta a profiles (si existe).
alter table public.clients
  drop constraint if exists clients_trainer_id_fkey;

-- 2. Aseguramos que el demo trainer exista en trainers.
insert into public.trainers (id, name, email, role, plan)
values ('00000000-0000-0000-0000-000000000001', 'Coach Demo', 'demo@blox.local', 'coach_solo', 'fundador')
on conflict (id) do nothing;

-- 3. Creamos la FK correcta apuntando a trainers.
alter table public.clients
  add constraint clients_trainer_id_fkey
  foreign key (trainer_id) references public.trainers (id)
  on delete cascade;
