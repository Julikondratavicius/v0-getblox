-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Testeos (Fase 1: fundación de datos)
--
-- Un "testeo" es una jornada de evaluación: una fecha, una lista de ejercicios
-- a medir y un plantel. Se para ENCIMA del motor de Marcas ya existente
-- (test_results + athlete_movements + athlete_prs, migración 20260713120000).
-- NO se rebuildea el motor: cada resultado sigue cayendo en test_results y el
-- PR se deriva solo por athlete_prs.
--
-- Granularidad: mejor intento (peso + reps) por ejercicio → calza con
-- test_results tal cual (value + reps). No hay detalle serie-por-serie.
--
-- Aditivo y no destructivo: solo crea 2 tablas y agrega 1 columna nullable a
-- test_results. Idempotente. Correr a mano en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1) test_sessions — la jornada de testeo ──────────────────────────────────
-- trainer_id = coach creador (identidad de RLS). club_id opcional: si está, el
-- testeo es del plantel de un club; si es null, es de los clientes del coach.
create table if not exists public.test_sessions (
  id             uuid primary key default gen_random_uuid(),
  trainer_id     uuid not null references public.trainers(id) on delete cascade,
  club_id        uuid references public.clubs(id) on delete set null,
  name           text not null,
  scheduled_date date not null default current_date,
  status         text not null default 'draft'
                   check (status in ('draft', 'active', 'closed')),
  note           text,
  created_by     uuid,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists idx_test_sessions_trainer
  on public.test_sessions (trainer_id, scheduled_date desc);
create index if not exists idx_test_sessions_club
  on public.test_sessions (club_id, scheduled_date desc);


-- ── 2) test_session_movements — qué ejercicios entran en la jornada ──────────
create table if not exists public.test_session_movements (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.test_sessions(id) on delete cascade,
  movement_id uuid not null references public.athlete_movements(id),
  sort_order  int  not null default 0,
  unique (session_id, movement_id)
);

create index if not exists idx_test_session_movements_session
  on public.test_session_movements (session_id, sort_order);


-- ── 3) Colgar cada resultado de su jornada (nullable → no rompe marcas sueltas)
alter table public.test_results
  add column if not exists test_session_id uuid
    references public.test_sessions(id) on delete set null;

create index if not exists idx_test_results_session
  on public.test_results (test_session_id);


-- ── 4) RLS: test_sessions ────────────────────────────────────────────────────
-- Coach: sus propios testeos (trainer_id = uid).
-- Staff de club: testeos de los clubes donde es miembro.
-- Superadmin: todo.
alter table public.test_sessions enable row level security;

drop policy if exists "coach_manage_own_sessions" on public.test_sessions;
create policy "coach_manage_own_sessions" on public.test_sessions
  for all using (trainer_id = auth.uid())
  with check (trainer_id = auth.uid());

drop policy if exists "club_staff_manage_sessions" on public.test_sessions;
create policy "club_staff_manage_sessions" on public.test_sessions
  for all using (
    club_id is not null and exists (
      select 1 from public.workspace_memberships wm
      where wm.user_id = auth.uid()
        and wm.workspace_type = 'club'
        and wm.workspace_id = test_sessions.club_id
    )
  ) with check (
    club_id is not null and exists (
      select 1 from public.workspace_memberships wm
      where wm.user_id = auth.uid()
        and wm.workspace_type = 'club'
        and wm.workspace_id = test_sessions.club_id
    )
  );

drop policy if exists "superadmin_manage_sessions" on public.test_sessions;
create policy "superadmin_manage_sessions" on public.test_sessions
  for all using (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  ) with check (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  );


-- ── 5) RLS: test_session_movements (scope heredado de la jornada) ────────────
alter table public.test_session_movements enable row level security;

drop policy if exists "coach_manage_own_session_movements" on public.test_session_movements;
create policy "coach_manage_own_session_movements" on public.test_session_movements
  for all using (
    session_id in (select id from public.test_sessions where trainer_id = auth.uid())
  ) with check (
    session_id in (select id from public.test_sessions where trainer_id = auth.uid())
  );

drop policy if exists "club_staff_manage_session_movements" on public.test_session_movements;
create policy "club_staff_manage_session_movements" on public.test_session_movements
  for all using (
    session_id in (
      select ts.id from public.test_sessions ts
      join public.workspace_memberships wm on wm.workspace_id = ts.club_id
      where wm.user_id = auth.uid() and wm.workspace_type = 'club'
    )
  ) with check (
    session_id in (
      select ts.id from public.test_sessions ts
      join public.workspace_memberships wm on wm.workspace_id = ts.club_id
      where wm.user_id = auth.uid() and wm.workspace_type = 'club'
    )
  );

drop policy if exists "superadmin_manage_session_movements" on public.test_session_movements;
create policy "superadmin_manage_session_movements" on public.test_session_movements
  for all using (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  ) with check (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  );


-- ── 6) GOTCHA CLUB: staff del club sobre test_results ────────────────────────
-- La RLS de test_results (migración 20260713120000) es SOLO coach
-- (trainer_id = auth.uid()). Sin esto, el dashboard del lado club ve vacío.
-- El staff gestiona las marcas de su plantel vía club_id (ya existe en la tabla).
drop policy if exists "club_staff_manage_client_results" on public.test_results;
create policy "club_staff_manage_client_results" on public.test_results
  for all using (
    club_id is not null and exists (
      select 1 from public.workspace_memberships wm
      where wm.user_id = auth.uid()
        and wm.workspace_type = 'club'
        and wm.workspace_id = test_results.club_id
    )
  ) with check (
    club_id is not null and exists (
      select 1 from public.workspace_memberships wm
      where wm.user_id = auth.uid()
        and wm.workspace_type = 'club'
        and wm.workspace_id = test_results.club_id
    )
  );


notify pgrst, 'reload schema';
