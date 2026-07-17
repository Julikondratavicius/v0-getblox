-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Testeos: tipo (disciplina) + plantel asignado
--
-- Dos cosas que faltaban para que un testeo tenga sentido:
--  1) discipline: qué TIPO de testeo es (fuerza / crossfit / hyrox / resistencia
--     / físico). Scopea los ejercicios elegibles → no se mezcla media maratón
--     con Fran en la misma jornada.
--  2) plantel asignado: un testeo NO es para todo el plantel, es para un grupo
--     de atletas (el de HYROX, el de rugby, etc). Se guarda como snapshot en
--     test_session_athletes para no depender de cambios de membresía del grupo.
--
-- Aditivo e idempotente. Correr a mano en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1) Tipo de testeo ────────────────────────────────────────────────────────
-- Vocabulario abierto (validado en la app), mismo criterio que el resto del
-- catálogo. Mapea a athlete_movements.category para filtrar ejercicios.
alter table public.test_sessions
  add column if not exists discipline text;

comment on column public.test_sessions.discipline is
  'Tipo de testeo: strength | benchmark | hyrox | endurance | campo. Scopea los ejercicios.';


-- ── 2) Plantel asignado (snapshot) ───────────────────────────────────────────
create table if not exists public.test_session_athletes (
  session_id uuid not null references public.test_sessions(id) on delete cascade,
  client_id  uuid not null references public.clients(id)       on delete cascade,
  added_at   timestamptz not null default now(),
  primary key (session_id, client_id)
);

create index if not exists idx_test_session_athletes_session
  on public.test_session_athletes (session_id);
create index if not exists idx_test_session_athletes_client
  on public.test_session_athletes (client_id);


-- ── 3) RLS (scope heredado de la jornada, igual que test_session_movements) ───
alter table public.test_session_athletes enable row level security;

drop policy if exists "coach_manage_own_session_athletes" on public.test_session_athletes;
create policy "coach_manage_own_session_athletes" on public.test_session_athletes
  for all using (
    session_id in (select id from public.test_sessions where trainer_id = auth.uid())
  ) with check (
    session_id in (select id from public.test_sessions where trainer_id = auth.uid())
  );

drop policy if exists "club_staff_manage_session_athletes" on public.test_session_athletes;
create policy "club_staff_manage_session_athletes" on public.test_session_athletes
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

drop policy if exists "superadmin_manage_session_athletes" on public.test_session_athletes;
create policy "superadmin_manage_session_athletes" on public.test_session_athletes
  for all using (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  ) with check (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  );


notify pgrst, 'reload schema';
