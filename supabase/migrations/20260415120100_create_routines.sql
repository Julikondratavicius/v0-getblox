-- Rutinas creadas por el entrenador.
-- Una rutina puede estar asignada a múltiples clientes (ver tabla routine_assignments).
-- Una rutina tiene N días → N secciones → N ejercicios.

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

comment on table public.routines is 'Rutinas (planes de entrenamiento) creadas por el coach. Un coach dueño, potencialmente N clientes asignados.';

create index if not exists routines_trainer_id_idx on public.routines (trainer_id);
create index if not exists routines_status_idx on public.routines (status);
create index if not exists routines_share_token_idx on public.routines (share_token);

-- FK a trainers (blanda: no usar ON DELETE CASCADE hasta tener backups).
alter table public.routines
  drop constraint if exists routines_trainer_id_fkey;
alter table public.routines
  add constraint routines_trainer_id_fkey
  foreign key (trainer_id) references public.trainers(id) on delete restrict;

-- Trigger para updated_at automático.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists routines_set_updated_at on public.routines;
create trigger routines_set_updated_at
  before update on public.routines
  for each row execute function public.set_updated_at();

-- RLS: deshabilitado por ahora (modo demo).
alter table public.routines disable row level security;
