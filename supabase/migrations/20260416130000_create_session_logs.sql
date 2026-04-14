-- Registro de sesiones de entrenamiento del alumno.
-- Cada vez que un alumno termina de entrenar, se guarda una fila acá.

create table if not exists public.session_logs (
  id            uuid        primary key default gen_random_uuid(),
  client_id     uuid        not null references public.clients(id) on delete cascade,
  routine_id    uuid        references public.routines(id) on delete set null,
  routine_day_id uuid       references public.routine_days(id) on delete set null,
  logged_at     timestamptz not null default now(),
  rpe           int         check (rpe between 1 and 10),
  duration_minutes int,
  comments      text,
  -- JSON con detalle por ejercicio: [{exercise_name, sets_done, reps_done, weight_used}]
  exercises_completed jsonb  not null default '[]'::jsonb
);

create index if not exists session_logs_client_id_idx  on public.session_logs (client_id);
create index if not exists session_logs_routine_id_idx on public.session_logs (routine_id);
create index if not exists session_logs_logged_at_idx  on public.session_logs (logged_at desc);

-- RLS deshabilitado (modo demo sin Auth real).
alter table public.session_logs disable row level security;

comment on table public.session_logs is
  'Registro de sesiones de entrenamiento. Una fila por sesión completada por el alumno.';
