-- ─────────────────────────────────────────────────────────────────────────────
-- Athletes — Personal Records (PRs)
-- Marcas personales del atleta: fuerza, benchmarks, tiempos de carrera
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Ampliar constraint de discipline en athletes (onboarding tiene más opciones)
alter table athletes drop constraint if exists athletes_discipline_check;
alter table athletes add constraint athletes_discipline_check
  check (discipline in ('crossfit', 'hyrox', 'both', 'weightlifting', 'trail', 'triathlon', 'ocr', 'other'));

-- 2. Catálogo de movimientos/ejercicios para PRs
create table athlete_movements (
  id    uuid primary key default gen_random_uuid(),
  slug  text not null unique,
  name  text not null,
  category text not null check (category in ('strength', 'benchmark', 'hyrox', 'endurance')),
  measurement text not null check (measurement in ('weight_kg', 'time_seconds', 'reps')),
  sort_order int not null default 0
);

-- Seed movimientos
insert into athlete_movements (slug, name, category, measurement, sort_order) values
  -- Fuerza olímpica y básica
  ('back-squat',      'Back Squat',         'strength',  'weight_kg',    1),
  ('front-squat',     'Front Squat',         'strength',  'weight_kg',    2),
  ('overhead-squat',  'Overhead Squat',      'strength',  'weight_kg',    3),
  ('deadlift',        'Deadlift',            'strength',  'weight_kg',    4),
  ('clean',           'Clean',               'strength',  'weight_kg',    5),
  ('clean-and-jerk',  'Clean & Jerk',        'strength',  'weight_kg',    6),
  ('snatch',          'Snatch',              'strength',  'weight_kg',    7),
  ('power-clean',     'Power Clean',         'strength',  'weight_kg',    8),
  ('power-snatch',    'Power Snatch',        'strength',  'weight_kg',    9),
  ('bench-press',     'Bench Press',         'strength',  'weight_kg',   10),
  ('overhead-press',  'Overhead Press',      'strength',  'weight_kg',   11),
  ('push-press',      'Push Press',          'strength',  'weight_kg',   12),
  ('push-jerk',       'Push Jerk',           'strength',  'weight_kg',   13),
  ('thruster',        'Thruster',            'strength',  'weight_kg',   14),
  -- CrossFit benchmarks (Girls & Heroes)
  ('fran',            'Fran',                'benchmark', 'time_seconds', 20),
  ('grace',           'Grace',               'benchmark', 'time_seconds', 21),
  ('helen',           'Helen',               'benchmark', 'time_seconds', 22),
  ('diane',           'Diane',               'benchmark', 'time_seconds', 23),
  ('elizabeth',       'Elizabeth',           'benchmark', 'time_seconds', 24),
  ('isabel',          'Isabel',              'benchmark', 'time_seconds', 25),
  ('jackie',          'Jackie',              'benchmark', 'time_seconds', 26),
  ('karen',           'Karen',               'benchmark', 'time_seconds', 27),
  ('annie',           'Annie',               'benchmark', 'time_seconds', 28),
  ('barbara',         'Barbara',             'benchmark', 'time_seconds', 29),
  ('cindy',           'Cindy',               'benchmark', 'reps',         30),
  ('murph',           'Murph',               'benchmark', 'time_seconds', 31),
  ('dt',              'DT',                  'benchmark', 'time_seconds', 32),
  -- HYROX race & estaciones
  ('hyrox-total',     'HYROX — Total',       'hyrox',     'time_seconds', 40),
  ('hyrox-skiing',    'SkiErg (1 km)',        'hyrox',     'time_seconds', 41),
  ('hyrox-sled-push', 'Sled Push (50 m)',     'hyrox',     'time_seconds', 42),
  ('hyrox-sled-pull', 'Sled Pull (50 m)',     'hyrox',     'time_seconds', 43),
  ('hyrox-burpee-bj', 'Burpee Broad Jump (80 m)', 'hyrox', 'time_seconds', 44),
  ('hyrox-rowing',    'RowErg (1 km)',        'hyrox',     'time_seconds', 45),
  ('hyrox-farmers',   'Farmer\'s Carry (200 m)', 'hyrox', 'time_seconds', 46),
  ('hyrox-lunges',    'Sandbag Lunges (100 m)', 'hyrox',  'time_seconds', 47),
  ('hyrox-wallballs', 'Wall Balls (100 reps)', 'hyrox',   'time_seconds', 48),
  -- Resistencia
  ('5k',              '5K',                  'endurance', 'time_seconds', 50),
  ('10k',             '10K',                 'endurance', 'time_seconds', 51),
  ('21k',             'Media Maratón',       'endurance', 'time_seconds', 52),
  ('42k',             'Maratón',             'endurance', 'time_seconds', 53);

-- Lectura pública del catálogo
alter table athlete_movements enable row level security;
create policy "Movements are publicly readable"
  on athlete_movements for select using (true);

-- 3. Tabla de PRs del atleta
create table personal_records (
  id           uuid primary key default gen_random_uuid(),
  athlete_id   uuid not null references athletes(id) on delete cascade,
  movement_id  uuid not null references athlete_movements(id),
  value        numeric not null,
  achieved_at  date not null default current_date,
  notes        text,
  created_at   timestamptz not null default now(),

  unique(athlete_id, movement_id, achieved_at)
);

create index personal_records_athlete_idx on personal_records (athlete_id);
create index personal_records_movement_idx on personal_records (movement_id);

alter table personal_records enable row level security;

-- El atleta puede CRUD sus propios PRs
create policy "Athletes can view their own PRs"
  on personal_records for select
  using (athlete_id in (select id from athletes where user_id = auth.uid()));

create policy "Athletes can insert their own PRs"
  on personal_records for insert
  with check (athlete_id in (select id from athletes where user_id = auth.uid()));

create policy "Athletes can update their own PRs"
  on personal_records for update
  using (athlete_id in (select id from athletes where user_id = auth.uid()));

create policy "Athletes can delete their own PRs"
  on personal_records for delete
  using (athlete_id in (select id from athletes where user_id = auth.uid()));

-- PRs públicos: cualquiera puede ver los PRs de perfiles con username
create policy "Public PRs are viewable by everyone"
  on personal_records for select
  using (athlete_id in (select id from athletes where username is not null));

notify pgrst, 'reload schema';
