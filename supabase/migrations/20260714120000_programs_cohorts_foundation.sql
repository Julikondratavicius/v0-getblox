-- BLOX - Programas / cohortes
--
-- Capa nueva para preparar atletas alrededor de un objetivo con fecha:
-- HYROX, hybrid performance, CrossFit, running, fuerza, vuelta de lesion
-- y desafios de gimnasio.
--
-- Decisiones:
-- - routines sigue siendo core y reusable.
-- - programs orquesta atletas, evento, semanas, sesiones, check-ins,
--   alertas y reportes.
-- - events es un catalogo curado/propio; no depende de integraciones externas.
-- - RLS queda lista para coach duenio y superadmin.

create or replace function public.is_superadmin()
returns boolean
language sql security definer stable set search_path = public as $$
  select exists (
    select 1
    from public.trainers
    where id = auth.uid()
      and is_superadmin = true
  );
$$;

grant execute on function public.is_superadmin() to authenticated, anon;

create table if not exists public.program_events (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  vertical text not null
    check (vertical in (
      'hybrid_performance',
      'hyrox',
      'crossfit',
      'running',
      'strength',
      'return_to_play',
      'gym_challenge'
    )),
  event_date date not null,
  city text,
  country text,
  modality text,
  category text,
  organizer text,
  registration_url text,
  source text not null default 'blox'
    check (source in ('blox', 'coach', 'club')),
  status text not null default 'draft'
    check (status in ('draft', 'published', 'archived')),
  created_by uuid references public.trainers(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.programs (
  id uuid primary key default gen_random_uuid(),
  trainer_id uuid not null references public.trainers(id) on delete restrict,
  club_id uuid references public.clubs(id) on delete set null,
  event_id uuid references public.program_events(id) on delete set null,
  name text not null,
  vertical text not null
    check (vertical in (
      'hybrid_performance',
      'hyrox',
      'crossfit',
      'running',
      'strength',
      'return_to_play',
      'gym_challenge'
    )),
  objective text,
  duration_weeks int not null default 8
    check (duration_weeks between 1 and 52),
  start_date date,
  target_date date,
  status text not null default 'draft'
    check (status in ('draft', 'active', 'completed', 'archived')),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.program_members (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  status text not null default 'active'
    check (status in ('active', 'paused', 'completed', 'removed')),
  target_category text,
  target_time_seconds int,
  baseline_summary jsonb not null default '{}'::jsonb,
  joined_at timestamptz not null default now(),
  removed_at timestamptz,
  unique (program_id, client_id)
);

create table if not exists public.program_weeks (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  week_index int not null check (week_index > 0),
  starts_on date,
  focus text,
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, week_index)
);

create table if not exists public.program_sessions (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  week_id uuid references public.program_weeks(id) on delete cascade,
  routine_id uuid references public.routines(id) on delete set null,
  title text not null,
  session_type text not null default 'strength'
    check (session_type in (
      'strength',
      'running',
      'hybrid',
      'skill',
      'recovery',
      'test',
      'competition',
      'rest'
    )),
  scheduled_date date,
  order_index int not null default 0,
  intensity text
    check (intensity is null or intensity in ('low', 'medium', 'high', 'taper')),
  notes text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.program_checkins (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  session_id uuid references public.program_sessions(id) on delete set null,
  checkin_date date not null default current_date,
  sleep_score int check (sleep_score is null or sleep_score between 1 and 5),
  fatigue int check (fatigue is null or fatigue between 1 and 5),
  soreness int check (soreness is null or soreness between 1 and 5),
  stress int check (stress is null or stress between 1 and 5),
  motivation int check (motivation is null or motivation between 1 and 5),
  localized_pain text,
  recent_load text,
  rpe int check (rpe is null or rpe between 1 and 10),
  readiness_status text
    check (readiness_status is null or readiness_status in ('green', 'yellow', 'red')),
  readiness_note text,
  created_at timestamptz not null default now(),
  unique (program_id, client_id, checkin_date)
);

create table if not exists public.program_alerts (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  alert_type text not null
    check (alert_type in (
      'missed_checkin',
      'low_adherence',
      'high_fatigue',
      'pain',
      'taper',
      'payment',
      'coach_note'
    )),
  severity text not null default 'medium'
    check (severity in ('low', 'medium', 'high')),
  status text not null default 'open'
    check (status in ('open', 'acknowledged', 'resolved')),
  title text not null,
  body text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists public.program_reports (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  report_type text not null default 'program_summary'
    check (report_type in ('program_summary', 'race_report', 'athlete_report')),
  data jsonb not null default '{}'::jsonb,
  coach_notes text,
  created_at timestamptz not null default now()
);

create index if not exists program_events_date_idx
  on public.program_events (event_date, vertical);
create index if not exists programs_trainer_status_idx
  on public.programs (trainer_id, status, target_date);
create index if not exists programs_club_idx
  on public.programs (club_id)
  where club_id is not null;
create index if not exists program_members_client_idx
  on public.program_members (client_id, status);
create index if not exists program_weeks_program_idx
  on public.program_weeks (program_id, week_index);
create index if not exists program_sessions_program_idx
  on public.program_sessions (program_id, scheduled_date, order_index);
create index if not exists program_checkins_program_date_idx
  on public.program_checkins (program_id, checkin_date desc);
create index if not exists program_alerts_open_idx
  on public.program_alerts (program_id, severity, created_at desc)
  where status <> 'resolved';

drop trigger if exists program_events_set_updated_at on public.program_events;
create trigger program_events_set_updated_at
  before update on public.program_events
  for each row execute function public.set_updated_at();

drop trigger if exists programs_set_updated_at on public.programs;
create trigger programs_set_updated_at
  before update on public.programs
  for each row execute function public.set_updated_at();

drop trigger if exists program_weeks_set_updated_at on public.program_weeks;
create trigger program_weeks_set_updated_at
  before update on public.program_weeks
  for each row execute function public.set_updated_at();

drop trigger if exists program_sessions_set_updated_at on public.program_sessions;
create trigger program_sessions_set_updated_at
  before update on public.program_sessions
  for each row execute function public.set_updated_at();

alter table public.program_events enable row level security;
alter table public.programs enable row level security;
alter table public.program_members enable row level security;
alter table public.program_weeks enable row level security;
alter table public.program_sessions enable row level security;
alter table public.program_checkins enable row level security;
alter table public.program_alerts enable row level security;
alter table public.program_reports enable row level security;

drop policy if exists "program_events_read" on public.program_events;
create policy "program_events_read" on public.program_events
  for select using (
    status = 'published'
    or created_by = auth.uid()
    or public.is_superadmin()
  );

drop policy if exists "program_events_superadmin_all" on public.program_events;
create policy "program_events_superadmin_all" on public.program_events
  for all using (public.is_superadmin())
  with check (public.is_superadmin());

drop policy if exists "programs_owner_all" on public.programs;
create policy "programs_owner_all" on public.programs
  for all using (trainer_id = auth.uid() or public.is_superadmin())
  with check (trainer_id = auth.uid() or public.is_superadmin());

drop policy if exists "program_members_owner_all" on public.program_members;
create policy "program_members_owner_all" on public.program_members
  for all using (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  )
  with check (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  );

drop policy if exists "program_weeks_owner_all" on public.program_weeks;
create policy "program_weeks_owner_all" on public.program_weeks
  for all using (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  )
  with check (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  );

drop policy if exists "program_sessions_owner_all" on public.program_sessions;
create policy "program_sessions_owner_all" on public.program_sessions
  for all using (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  )
  with check (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  );

drop policy if exists "program_checkins_owner_all" on public.program_checkins;
create policy "program_checkins_owner_all" on public.program_checkins
  for all using (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  )
  with check (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  );

drop policy if exists "program_alerts_owner_all" on public.program_alerts;
create policy "program_alerts_owner_all" on public.program_alerts
  for all using (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  )
  with check (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  );

drop policy if exists "program_reports_owner_all" on public.program_reports;
create policy "program_reports_owner_all" on public.program_reports
  for all using (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  )
  with check (
    exists (
      select 1 from public.programs p
      where p.id = program_id
        and (p.trainer_id = auth.uid() or public.is_superadmin())
    )
  );

notify pgrst, 'reload schema';
