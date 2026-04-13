-- Estructura anidada de una rutina: días → secciones → ejercicios.
-- Modelo espejo del wizard (nueva-rutina-wizard.tsx) para no romper la UI actual.

-- ──────────────────────────────────────────────────────────────
-- routine_days: cada día de entrenamiento dentro de una rutina
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routine_days (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null,
  name text not null,
  order_index int not null default 0,
  created_at timestamptz not null default now()
);

comment on table public.routine_days is 'Días dentro de una rutina (ej: "Día 1 - Tren superior").';

create index if not exists routine_days_routine_id_idx on public.routine_days (routine_id, order_index);

alter table public.routine_days
  drop constraint if exists routine_days_routine_id_fkey;
alter table public.routine_days
  add constraint routine_days_routine_id_fkey
  foreign key (routine_id) references public.routines(id) on delete cascade;

-- ──────────────────────────────────────────────────────────────
-- routine_sections: secciones dentro de un día (ej: "Calentamiento", "Bloque A")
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

-- ──────────────────────────────────────────────────────────────
-- routine_exercises: ejercicios dentro de una sección
-- Esta es la tabla central del modelo. Soporta ejercicios del catálogo
-- (exercise_id no null) y ejercicios custom inline (exercise_id null + name).
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routine_exercises (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null,
  exercise_id uuid,               -- FK al catálogo; null si es custom inline
  name text not null,             -- snapshot del nombre al momento de agregar
  order_index int not null default 0,

  -- Prescripción del ejercicio (todos opcionales para soportar distintos tipos)
  sets int,
  reps text,                      -- "10" o "10-12" o "AMRAP" → texto flexible
  weight_kg numeric(6,2),
  time_seconds int,
  distance_m int,
  rest_seconds int,

  -- Campos legacy del wizard (strings): los mantenemos para compatibilidad.
  -- El día que migremos el wizard a campos estructurados, quedan redundantes.
  sets_reps_text text,            -- ej: "4x10"
  rest_text text,                 -- ej: "90s"

  notes text default '',
  created_at timestamptz not null default now()
);

comment on table public.routine_exercises is 'Tabla central: ejercicios prescritos dentro de una rutina. Soporta tanto el catálogo como ejercicios custom.';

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

-- ──────────────────────────────────────────────────────────────
-- routine_assignments: asignación rutina ↔ cliente (N:M)
-- Una rutina puede ir a muchos clientes; un cliente puede tener muchas rutinas.
-- ──────────────────────────────────────────────────────────────
create table if not exists public.routine_assignments (
  id uuid primary key default gen_random_uuid(),
  routine_id uuid not null,
  client_id uuid not null,
  assigned_at timestamptz not null default now(),
  unassigned_at timestamptz,      -- null = asignación activa
  unique (routine_id, client_id, assigned_at)
);

comment on table public.routine_assignments is 'Asignación N:M entre rutinas y clientes. unassigned_at null = activa.';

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

-- RLS: deshabilitado por ahora (modo demo).
alter table public.routine_days disable row level security;
alter table public.routine_sections disable row level security;
alter table public.routine_exercises disable row level security;
alter table public.routine_assignments disable row level security;
