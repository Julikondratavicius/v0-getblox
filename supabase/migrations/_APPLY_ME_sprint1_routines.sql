-- ═══════════════════════════════════════════════════════════════
-- BLOX — Sprint 1: modelo completo de rutinas
-- Copiá TODO este archivo al SQL Editor de Supabase y dale "Run".
-- Es idempotente: podés correrlo varias veces sin romper nada.
-- ═══════════════════════════════════════════════════════════════
-- Qué crea:
--   · trainers           (perfil del coach + insert DEMO_TRAINER_ID)
--   · routines           (rutinas del coach, con status y share_token)
--   · routine_days       (días dentro de la rutina)
--   · routine_sections   (secciones dentro del día)
--   · routine_exercises  (ejercicios prescritos — tabla central)
--   · routine_assignments (pivote rutina ↔ cliente, N:M)
--
-- Dependencias: necesita la tabla `clients` y `exercises` ya creadas.
-- RLS: todas las tablas quedan con RLS deshabilitado (modo demo).
--      Se activa en Sprint 2 cuando integremos Supabase Auth.
-- ═══════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────
-- 1) TRAINERS
-- ──────────────────────────────────────────────────────────────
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

insert into public.trainers (id, name, email, role, plan)
values ('00000000-0000-0000-0000-000000000001', 'Coach Demo', 'demo@blox.local', 'coach_solo', 'fundador')
on conflict (id) do nothing;

alter table public.trainers disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 2) ROUTINES
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null,
  name text not null,
  description text,
  duration_weeks int not null default 4 check (duration_weeks > 0 and duration_weeks <= 52),
  start_date date,
  share_token text unique,
  status text not null default 'draft'
    check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.routines is 'Rutinas (planes de entrenamiento) creadas por el coach.';

create index if not exists routines_trainer_id_idx on public.routines (trainer_id);
create index if not exists routines_status_idx on public.routines (status);
create index if not exists routines_share_token_idx on public.routines (share_token);

alter table public.routines
  drop constraint if exists routines_trainer_id_fkey;
alter table public.routines
  add constraint routines_trainer_id_fkey
  foreign key (trainer_id) references public.trainers(id) on delete restrict;

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

drop trigger if exists routines_set_updated_at on public.routines;
create trigger routines_set_updated_at
  before update on public.routines
  for each row execute function public.set_updated_at();

alter table public.routines disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 3) ROUTINE_DAYS
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routine_days (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null,
  name text not null,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.routine_days is 'Días dentro de una rutina.';

create index if not exists routine_days_routine_id_idx on public.routine_days (routine_id, order_index);

alter table public.routine_days
  drop constraint if exists routine_days_routine_id_fkey;
alter table public.routine_days
  add constraint routine_days_routine_id_fkey
  foreign key (routine_id) references public.routines(id) on delete cascade;

alter table public.routine_days disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 4) ROUTINE_SECTIONS
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routine_sections (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null,
  name text not null,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.routine_sections is 'Secciones dentro de un día (warmup, bloque A, accesorio, etc).';

create index if not exists routine_sections_day_id_idx on public.routine_sections (day_id, order_index);

alter table public.routine_sections
  drop constraint if exists routine_sections_day_id_fkey;
alter table public.routine_sections
  add constraint routine_sections_day_id_fkey
  foreign key (day_id) references public.routine_days(id) on delete cascade;

alter table public.routine_sections disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 5) ROUTINE_EXERCISES  (tabla central)
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null,
  exercise_id uuid,
  name text not null,
  order_index int not null default 0,
  sets int,
  reps text,
  weight_kg numeric(6,2),
  time_seconds int,
  distance_m int,
  rest_seconds int,
  sets_reps_text text,
  rest_text text,
  notes text default '',
  created_at timestamptz not null default now()
);

comment on table public.routine_exercises is 'Tabla central: ejercicios prescritos dentro de una rutina.';

create index if not exists routine_exercises_section_id_idx on public.routine_exercises (section_id, order_index);
create index if not exists routine_exercises_exercise_id_idx on public.routine_exercises (exercise_id);

alter table public.routine_exercises
  drop constraint if exists routine_exercises_section_id_fkey;
alter table public.routine_exercises
  add constraint routine_exercises_section_id_fkey
  foreign key (section_id) references public.routine_sections(id) on delete cascade;

alter table public.routine_exercises
  drop constraint if exists routine_exercises_exercise_id_fkey;
alter table public.routine_exercises
  add constraint routine_exercises_exercise_id_fkey
  foreign key (exercise_id) references public.exercises(id) on delete set null;

alter table public.routine_exercises disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 6) ROUTINE_ASSIGNMENTS (pivote N:M rutina ↔ cliente)
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routine_assignments (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null,
  client_id uuid not null,
  assigned_at timestamptz not null default now(),
  unassigned_at timestamptz,
  unique (routine_id, client_id, assigned_at)
);

comment on table public.routine_assignments is 'Asignación N:M rutinas ↔ clientes. unassigned_at null = activa.';

create index if not exists routine_assignments_client_id_idx on public.routine_assignments (client_id) where unassigned_at is null;
create index if not exists routine_assignments_routine_id_idx on public.routine_assignments (routine_id);

alter table public.routine_assignments
  drop constraint if exists routine_assignments_routine_id_fkey;
alter table public.routine_assignments
  add constraint routine_assignments_routine_id_fkey
  foreign key (routine_id) references public.routines(id) on delete cascade;

alter table public.routine_assignments
  drop constraint if exists routine_assignments_client_id_fkey;
alter table public.routine_assignments
  add constraint routine_assignments_client_id_fkey
  foreign key (client_id) references public.clients(id) on delete cascade;

alter table public.routine_assignments disable row level security;

-- ═══════════════════════════════════════════════════════════════
-- ✅ LISTO. Verificá en el Table Editor que aparezcan las 6 tablas.
-- ═══════════════════════════════════════════════════════════════
