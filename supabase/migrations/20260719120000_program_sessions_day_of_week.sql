-- ============================================================================
-- BLOX · Programas — agenda semana × día
-- Agrega day_of_week (1..7, relativo a la semana del programa) a
-- program_sessions para poder ubicar cada sesión en un día de la grilla.
-- Es relativo (no fecha absoluta): sobrevive a cambios de start_date y sirve
-- para programas "por bloques". scheduled_date queda para asignación concreta.
--
-- Idempotente: se puede correr más de una vez sin error.
-- ============================================================================

alter table public.program_sessions
  add column if not exists day_of_week smallint;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'program_sessions_day_of_week_check'
      and conrelid = 'public.program_sessions'::regclass
  ) then
    alter table public.program_sessions
      add constraint program_sessions_day_of_week_check
      check (day_of_week is null or day_of_week between 1 and 7);
  end if;
end $$;

create index if not exists program_sessions_week_day_idx
  on public.program_sessions (week_id, day_of_week, order_index);

-- Backfill: las sesiones existentes se reparten por su orden (tope día 7).
update public.program_sessions
  set day_of_week = least(order_index + 1, 7)
  where day_of_week is null;

notify pgrst, 'reload schema';
