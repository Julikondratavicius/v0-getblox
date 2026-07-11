-- ════════════════════════════════════════════════════════════════════════════
-- Motor de rutinas — Fase 1: tipos de bloque (CrossFit / HYROX)
--
-- Estrategia EXPAND/CONTRACT (aditiva, no rompe nada):
--   · Solo columnas nuevas NULLABLE. Sección con type = null → se renderiza
--     exactamente como hoy (fuerza clásica). Cero regresión en rutinas viejas.
--   · La config específica de cada tipo de bloque va en un jsonb flexible
--     (mismo patrón que routine_exercises.progression), así no explotamos
--     columnas por cada formato de metcon/intervalo.
--   · hyrox_station_standards es tabla NUEVA → riesgo cero, nada la lee aún.
--
-- Idempotente: correr a mano en Supabase (ver convención del proyecto).
-- ════════════════════════════════════════════════════════════════════════════

-- ── 1) Semántica de bloque sobre routine_sections ───────────────────────────
-- type: 'warmup' | 'strength' | 'metcon' | 'running' | 'erg'
--       | 'hyrox_station' | 'hyrox_sim' | 'accessory' | 'cooldown'
--   (se valida en la app, no con un enum, para no bloquear la evolución)
-- config (jsonb): forma según el tipo. Todos los campos opcionales:
--   metcon:  { format:'for_time'|'amrap'|'emom'|'rft'|'chipper'|'tabata'|'death_by',
--             timeCapSec:int, rounds:int, intervalWorkSec:int, intervalRestSec:int,
--             scoreType:'time'|'reps'|'rounds_reps'|'load' }
--   running/erg: { intervalWorkSec, intervalRestSec, rounds }
--   hyrox_station/hyrox_sim: { station:int(1..8), division:text }
alter table public.routine_sections
  add column if not exists type text,
  add column if not exists config jsonb;

comment on column public.routine_sections.type is
  'Tipo de bloque (strength/metcon/running/erg/hyrox_station/...). null = fuerza clásica (render legacy).';
comment on column public.routine_sections.config is
  'Config específica del tipo de bloque (jsonb flexible). Ver migración 20260712120000.';

-- ── 2) Agrupación de ejercicios (couplets / complexes / supersets) ──────────
-- Items con el mismo superset_group dentro de una sección se ejecutan juntos
-- (ej: 21-15-9 thruster + pull-up, o el couplet run→station de un sim HYROX).
alter table public.routine_exercises
  add column if not exists superset_group int;

comment on column public.routine_exercises.superset_group is
  'Ejercicios con el mismo grupo dentro de una sección = superset/complex/couplet.';

-- ── 3) Estándares oficiales de HYROX por estación + división ─────────────────
-- El builder autocompleta peso/distancia/altura al elegir estación + división.
-- ⚠️ Los números cambian por temporada. Estos son representativos; el coach los
-- puede overridear por rutina. Confirmar contra el reglamento oficial vigente.
create table if not exists public.hyrox_station_standards (
  id               uuid primary key default gen_random_uuid(),
  station_order    int  not null,           -- 1..8
  division         text not null,           -- open_male|open_female|pro_male|pro_female|doubles|relay
  load_kg          numeric,                 -- carga (o carga por mano si load_per_hand)
  load_per_hand    boolean default false,
  target_height_cm int,                     -- wall balls
  distance_m       int,
  reps             int,
  season           text not null,
  unique (station_order, division, season)
);

comment on table public.hyrox_station_standards is
  'Estándares HYROX por estación+división+temporada. Alimenta el autocompletado del builder.';

create index if not exists hyrox_station_standards_lookup_idx
  on public.hyrox_station_standards (division, season, station_order);

alter table public.hyrox_station_standards disable row level security;

-- Seed representativo (temporada marcada como "confirmar"). Idempotente: borra
-- esa temporada y reinserta. Las 8 estaciones × 4 divisiones singles.
do $$
declare
  v_season text := 'HYROX 24/25 (confirmar)';
begin
  delete from public.hyrox_station_standards where season = v_season;

  insert into public.hyrox_station_standards
    (station_order, division, distance_m, reps, load_kg, load_per_hand, target_height_cm, season)
  values
    -- 1) SkiErg 1000m (sin carga)
    (1,'open_male',   1000, null, null, false, null, v_season),
    (1,'open_female', 1000, null, null, false, null, v_season),
    (1,'pro_male',    1000, null, null, false, null, v_season),
    (1,'pro_female',  1000, null, null, false, null, v_season),
    -- 2) Sled Push 50m (carga incluye el trineo)
    (2,'open_male',     50, null, 152,  false, null, v_season),
    (2,'open_female',   50, null, 102,  false, null, v_season),
    (2,'pro_male',      50, null, 202,  false, null, v_season),
    (2,'pro_female',    50, null, 152,  false, null, v_season),
    -- 3) Sled Pull 50m
    (3,'open_male',     50, null, 103,  false, null, v_season),
    (3,'open_female',   50, null, 78,   false, null, v_season),
    (3,'pro_male',      50, null, 153,  false, null, v_season),
    (3,'pro_female',    50, null, 103,  false, null, v_season),
    -- 4) Burpee Broad Jumps 80m (sin carga)
    (4,'open_male',     80, null, null, false, null, v_season),
    (4,'open_female',   80, null, null, false, null, v_season),
    (4,'pro_male',      80, null, null, false, null, v_season),
    (4,'pro_female',    80, null, null, false, null, v_season),
    -- 5) Row 1000m (sin carga)
    (5,'open_male',   1000, null, null, false, null, v_season),
    (5,'open_female', 1000, null, null, false, null, v_season),
    (5,'pro_male',    1000, null, null, false, null, v_season),
    (5,'pro_female',  1000, null, null, false, null, v_season),
    -- 6) Farmers Carry 200m (carga por mano)
    (6,'open_male',    200, null, 24,   true,  null, v_season),
    (6,'open_female',  200, null, 16,   true,  null, v_season),
    (6,'pro_male',     200, null, 32,   true,  null, v_season),
    (6,'pro_female',   200, null, 24,   true,  null, v_season),
    -- 7) Sandbag Lunges 100m
    (7,'open_male',    100, null, 20,   false, null, v_season),
    (7,'open_female',  100, null, 10,   false, null, v_season),
    (7,'pro_male',     100, null, 30,   false, null, v_season),
    (7,'pro_female',   100, null, 20,   false, null, v_season),
    -- 8) Wall Balls 100 reps
    (8,'open_male',   null, 100, 6,     false, 300,  v_season),
    (8,'open_female', null, 100, 4,     false, 270,  v_season),
    (8,'pro_male',    null, 100, 9,     false, 300,  v_season),
    (8,'pro_female',  null, 100, 6,     false, 270,  v_season);
end $$;

-- Recargar el schema cache de PostgREST para que las columnas/tabla sean
-- visibles vía API inmediatamente.
notify pgrst, 'reload schema';
