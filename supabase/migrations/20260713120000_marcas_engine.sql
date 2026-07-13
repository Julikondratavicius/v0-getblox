-- ═══════════════════════════════════════════════════════════════════════════
-- BLOX — Motor de Marcas (Fase A.1: fundación de datos)
--
-- Un solo motor de resultados, keyed a client_id (identidad universal del
-- atleta: coach→clients y club→players.client_id resuelven al mismo client).
-- Del mismo motor caen: el PR de cada atleta (según direction), su historial,
-- y —más adelante— el ranking de plantel y el cruce con Estado (bienestar).
--
-- NO crea un catálogo nuevo: GENERALIZA athlete_movements (ya tiene slug/name/
-- category/measurement) agregándole direction + scope multi-tenant. El Passport
-- (personal_records) sigue funcionando: solo agregamos columnas (aditivo).
--
-- NO destructivo: no toca strength_data / player_marks / personal_records.
-- El backfill de esos 3 sistemas va como script aparte.
--
-- Idempotente. Correr a mano en el SQL Editor de Supabase.
-- ═══════════════════════════════════════════════════════════════════════════


-- ── 1) Generalizar el catálogo (athlete_movements → catálogo de tests) ───────
-- direction: explícita por fila (NO derivada de la unidad — un "for time" baja
--   mejor, un AMRAP sube mejor). Es la clave del cómputo de PR sin hardcodear.
-- owner_scope/owner_id: multi-tenant (mismo patrón que exercises.is_custom).
--   'global' = sembrado por Blox (owner_id null). 'trainer'/'club' = custom.
-- sport_tags: para sugerir sets por disciplina (rugby, hyrox, crossfit, …).

alter table public.athlete_movements
  add column if not exists direction   text,
  add column if not exists owner_scope text not null default 'global',
  add column if not exists owner_id    uuid,
  add column if not exists sport_tags  text[] not null default '{}',
  add column if not exists active      boolean not null default true;

-- Vocabulario abierto (validado en la app, no con enums, para no frenar la
-- evolución — mismo criterio que routine_sections.type). Solo direction lleva
-- check porque es binario y estable.
alter table public.athlete_movements drop constraint if exists athlete_movements_measurement_check;
alter table public.athlete_movements drop constraint if exists athlete_movements_category_check;

alter table public.athlete_movements drop constraint if exists athlete_movements_direction_check;
alter table public.athlete_movements
  add constraint athlete_movements_direction_check
  check (direction is null or direction in ('lower_better', 'higher_better'));

alter table public.athlete_movements drop constraint if exists athlete_movements_owner_scope_check;
alter table public.athlete_movements
  add constraint athlete_movements_owner_scope_check
  check (owner_scope in ('global', 'trainer', 'club'));

comment on column public.athlete_movements.direction is
  'lower_better (Bronco, sprints, WOD for-time) | higher_better (1RM, CMJ, AMRAP reps). Explícita por fila.';
comment on column public.athlete_movements.owner_scope is
  'global = catálogo Blox (owner_id null). trainer/club = test custom (owner_id = trainer/club).';


-- ── 2) Sembrar direction en las filas que ya existen ─────────────────────────
-- Regla base por measurement, con la excepción de reps (Cindy sube mejor).
update public.athlete_movements
set direction = case
  when measurement = 'weight_kg'    then 'higher_better'
  when measurement = 'reps'         then 'higher_better'
  when measurement = 'time_seconds' then 'lower_better'
  else 'higher_better'
end
where direction is null;


-- ── 3) Sembrar la batería de club (rugby/hockey — cuña Caranchos) ────────────
-- Unidades nuevas respecto del seed original: 'cm' (saltos), 'level' (Yo-Yo).
-- Van como 'global' → disponibles para adoptar, NO forzadas a ningún plantel.
insert into public.athlete_movements
  (slug, name, category, measurement, direction, sport_tags, sort_order)
values
  ('bronco',       'Bronco',                'campo', 'time_seconds', 'lower_better',  array['rugby','hockey','field'], 60),
  ('yoyo-irt1',    'Yo-Yo IR1',             'campo', 'level',        'higher_better', array['rugby','hockey','field'], 61),
  ('sprint-10m',   'Sprint 10 m',           'campo', 'time_seconds', 'lower_better',  array['rugby','hockey','field'], 62),
  ('sprint-20m',   'Sprint 20 m',           'campo', 'time_seconds', 'lower_better',  array['rugby','hockey','field'], 63),
  ('sprint-40m',   'Sprint 40 m',           'campo', 'time_seconds', 'lower_better',  array['rugby','hockey','field'], 64),
  ('agility-505',  'Test 505 (agilidad)',   'campo', 'time_seconds', 'lower_better',  array['rugby','hockey','field'], 65),
  ('cmj',          'CMJ (salto)',           'campo', 'cm',           'higher_better', array['rugby','hockey','field'], 66),
  ('squat-jump',   'Squat Jump',            'campo', 'cm',           'higher_better', array['rugby','hockey','field'], 67),
  ('broad-jump',   'Salto largo',           'campo', 'cm',           'higher_better', array['rugby','hockey','field'], 68),
  ('pull-up-max',  'Dominadas máximas',     'campo', 'reps',         'higher_better', array['rugby','hockey','field'], 69)
on conflict (slug) do update set
  name        = excluded.name,
  category    = excluded.category,
  measurement = excluded.measurement,
  direction   = excluded.direction,
  sport_tags  = excluded.sport_tags,
  sort_order  = excluded.sort_order;


-- ── 4) test_results — la fuente de verdad de cada marca ──────────────────────
-- client_id = punto de unión universal. club_id opcional (ranking de plantel).
-- entered_by_role + verification distinguen las 3 formas de cargar que conviven.
create table if not exists public.test_results (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references public.clients(id) on delete cascade,
  club_id         uuid references public.clubs(id) on delete set null,
  movement_id     uuid not null references public.athlete_movements(id),
  value           numeric not null,
  recorded_at     date not null default current_date,
  entered_by      uuid,                                     -- auth.uid() del coach; null si self via token
  entered_by_role text not null default 'coach'
                    check (entered_by_role in ('coach', 'athlete', 'import')),
  verification    text not null default 'coach_verified'
                    check (verification in ('self_reported', 'coach_verified', 'official')),
  note            text,
  created_at      timestamptz not null default now()
);

create index if not exists idx_test_results_client
  on public.test_results (client_id, movement_id, recorded_at desc);
create index if not exists idx_test_results_club
  on public.test_results (club_id, movement_id);


-- ── 5) PR derivado (direction-aware), sin flag persistente ───────────────────
-- Mejor marca por (client, movement) según direction del catálogo.
create or replace view public.athlete_prs as
select distinct on (r.client_id, r.movement_id)
  r.client_id,
  r.movement_id,
  r.value,
  r.recorded_at,
  r.verification
from public.test_results r
join public.athlete_movements m on m.id = r.movement_id
order by
  r.client_id,
  r.movement_id,
  case when m.direction = 'lower_better' then r.value end asc  nulls last,
  case when m.direction = 'higher_better' then r.value end desc nulls last,
  r.recorded_at desc;


-- ── 6) RLS ───────────────────────────────────────────────────────────────────
-- Coach autenticado: acceso total a marcas de SUS clientes (trainer_id = uid).
-- Superadmin: todo. El acceso del atleta por token (self_reported) va por RPCs
-- SECURITY DEFINER en la tajada A.3 (mismo patrón que el resto de la app cliente).
alter table public.test_results enable row level security;

drop policy if exists "coach_manage_own_client_results" on public.test_results;
create policy "coach_manage_own_client_results" on public.test_results
  for all using (
    client_id in (select id from public.clients where trainer_id = auth.uid())
  ) with check (
    client_id in (select id from public.clients where trainer_id = auth.uid())
  );

drop policy if exists "superadmin_manage_test_results" on public.test_results;
create policy "superadmin_manage_test_results" on public.test_results
  for all using (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  ) with check (
    exists (select 1 from public.trainers where id = auth.uid() and is_superadmin = true)
  );


notify pgrst, 'reload schema';
