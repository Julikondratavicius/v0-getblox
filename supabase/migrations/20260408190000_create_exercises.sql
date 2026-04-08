-- Tabla de ejercicios (catálogo global + custom del entrenador).
-- Tras crear/migrar: podés vaciar con DELETE antes del seed (ver script).

create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  muscle_group text not null,
  video_url text,
  measurement_type text not null
    check (measurement_type in ('time', 'distance', 'reps_weight')),
  is_custom boolean not null default false,
  description text,
  created_by uuid null
);

comment on table public.exercises is 'Catálogo de ejercicios. name/muscle_group en español para UI alumno y entrenador.';

create index if not exists exercises_muscle_group_idx on public.exercises (muscle_group);
create index if not exists exercises_name_idx on public.exercises (name);

-- RLS: habilitá políticas en Supabase cuando integres auth; el seed con service_role ignora RLS.
