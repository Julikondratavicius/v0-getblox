-- ═══════════════════════════════════════════════════════════════
-- BLOX — Sprint 1 (v2, reset): modelo completo de rutinas
-- ═══════════════════════════════════════════════════════════════
-- ⚠️ ESTA VERSIÓN BORRA las 6 tablas del Sprint 1 si existen y
--    las vuelve a crear desde cero. Usala SOLO si la v1 falló.
--    Es segura porque estas tablas aún no tienen datos productivos.
-- NO toca `clients` ni `exercises` — esas quedan intactas.
-- ═══════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────
-- 0) RESET: borrar tablas del Sprint 1 en orden inverso de FK
-- ──────────────────────────────────────────────────────────────
drop table if exists public.routine_assignments cascade;
drop table if exists public.routine_exercises cascade;
drop table if exists public.routine_sections cascade;
drop table if exists public.routine_days cascade;
drop table if exists public.routines cascade;
drop table if exists public.trainers cascade;

-- ──────────────────────────────────────────────────────────────
-- 1) TRAINERS
-- ──────────────────────────────────────────────────────────────
create table public.trainers (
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

create index trainers_email_idx on public.trainers (email);

insert into public.trainers (id, name, email, role, plan)
values ('00000000-0000-0000-0000-000000000001', 'Coach Demo', 'demo@blox.local', 'coach_solo', 'fundador');

alter table public.trainers disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 2) ROUTINES
-- ──────────────────────────────────────────────────────────────
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.trainers(id) on delete restrict,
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

create index routines_trainer_id_idx on public.routines (trainer_id);
create index routines_status_idx on public.routines (status);
create index routines_share_token_idx on public.routines (share_token);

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
create table public.routine_days (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines(id) on delete cascade,
  name text not null,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.routine_days is 'Días dentro de una rutina.';

create index routine_days_routine_id_idx on public.routine_days (routine_id, order_index);

alter table public.routine_days disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 4) ROUTINE_SECTIONS
-- ──────────────────────────────────────────────────────────────
create table public.routine_sections (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references public.routine_days(id) on delete cascade,
  name text not null,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.routine_sections is 'Secciones dentro de un día (warmup, bloque A, accesorio, etc).';

create index routine_sections_day_id_idx on public.routine_sections (day_id, order_index);

alter table public.routine_sections disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 5) ROUTINE_EXERCISES (tabla central)
-- ──────────────────────────────────────────────────────────────
create table public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.routine_sections(id) on delete cascade,
  exercise_id uuid references public.exercises(id) on delete set null,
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

create index routine_exercises_section_id_idx on public.routine_exercises (section_id, order_index);
create index routine_exercises_exercise_id_idx on public.routine_exercises (exercise_id);

alter table public.routine_exercises disable row level security;

-- ──────────────────────────────────────────────────────────────
-- 6) ROUTINE_ASSIGNMENTS (pivote N:M rutina ↔ cliente)
-- ──────────────────────────────────────────────────────────────
create table public.routine_assignments (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null references public.routines(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  assigned_at timestamptz not null default now(),
  unassigned_at timestamptz,
  unique (routine_id, client_id, assigned_at)
);

comment on table public.routine_assignments is 'Asignación N:M rutinas ↔ clientes. unassigned_at null = activa.';

create index routine_assignments_client_id_idx on public.routine_assignments (client_id) where unassigned_at is null;
create index routine_assignments_routine_id_idx on public.routine_assignments (routine_id);

alter table public.routine_assignments disable row level security;

-- ═══════════════════════════════════════════════════════════════
-- ✅ LISTO. Verificá en el Table Editor que aparezcan las 6 tablas.
-- ═══════════════════════════════════════════════════════════════
